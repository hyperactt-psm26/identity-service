import Fastify, { FastifyInstance } from "fastify";
import { AdminContextProvider } from "./core/ca/AdminContextProvider";
import { CaClientProvider } from "./core/ca/CaClientProvider";
import { toX509Identity } from "./core/ca/x509Identity";
import { AppError } from "./core/errors/AppError";
import { WalletService } from "./core/wallet/WalletService";
import { registerCaAdminRoutes } from "./features/ca-admin/caAdmin.routes";
import { CaAdminService } from "./features/ca-admin/caAdmin.service";
import { registerCertificateRoutes } from "./features/certificates/certificates.routes";
import { CertificatesService } from "./features/certificates/certificates.service";
import { registerIdentityLifecycleRoutes } from "./features/identity-lifecycle/identityLifecycle.routes";
import { IdentityLifecycleService } from "./features/identity-lifecycle/identityLifecycle.service";
import { registerIdentityLookupRoutes } from "./features/identity-lookup/identityLookup.routes";
import { IdentityLookupService } from "./features/identity-lookup/identityLookup.service";
import { registerRegistrationRoutes } from "./features/registration/registration.routes";
import { RegistrationService } from "./features/registration/registration.service";
import { KafkaConsumerService } from "./kafka/KafkaConsumerService";
import { AppConfig } from "./types/shared";

export class Application {
  public fastify: FastifyInstance;

  constructor(private config: AppConfig) {
    this.fastify = Fastify({
      logger: {
        level: "info",
        transport: {
          target: "pino-pretty",
          options: { colorize: true },
        },
      },
    });
    this.setupErrorHandling();
  }

  private setupErrorHandling(): void {
    this.fastify.setErrorHandler((error, request, reply) => {
      if (error instanceof AppError) {
        reply
          .status(error.statusCode)
          .send({ error: error.name, message: error.message });
      } else if ((error as { validation?: unknown }).validation) {
        reply.status(400).send({ error: "ValidationError", message: error });
      } else {
        this.fastify.log.error(error);
        reply.status(500).send({
          error: "InternalServerError",
          message: "An unexpected error occurred",
        });
      }
    });
  }

  // --- NEW: Added the auto-enrollment method ---
  private async bootstrapAdmin(
    walletService: WalletService,
    caClientProvider: CaClientProvider
  ): Promise<void> {
    const adminExists = await walletService.identityExists(
      undefined,
      this.config.caAdminEnrollmentId
    );

    if (!adminExists) {
      this.fastify.log.warn("Admin not found in Vault. Enrolling automatically...");

      const caClient = caClientProvider.getClient();
      const enrollment = await caClient.enroll({
        enrollmentID: this.config.caAdminEnrollmentId,
        enrollmentSecret: this.config.caAdminEnrollmentSecret,
      });

      const x509Identity = toX509Identity(enrollment, this.config.mspId);
      await walletService.putIdentity(undefined, this.config.caAdminEnrollmentId, x509Identity);

      this.fastify.log.info("Admin successfully enrolled and stored in Vault.");
    } else {
      this.fastify.log.info("Admin identity verified in Vault.");
    }
  }
  // ----------------------------------------------

  public async initialize(): Promise<void> {
    const walletService = new WalletService(this.config);
    await walletService.initialize();

    const caClientProvider = new CaClientProvider(this.config);
    
    // ---  Run the check before other services boot up ---
    await this.bootstrapAdmin(walletService, caClientProvider); 
    const adminContextProvider = new AdminContextProvider(
      walletService,
      this.config.caAdminEnrollmentId
    );

    const caAdminService = new CaAdminService(
      caClientProvider,
      walletService,
      adminContextProvider,
      this.config
    );
    const registrationService = new RegistrationService(
      caClientProvider,
      walletService,
      adminContextProvider,
      this.config
    );
    const identityLifecycleService = new IdentityLifecycleService(
      caClientProvider,
      walletService,
      adminContextProvider,
      this.config
    );
    const certificatesService = new CertificatesService(walletService);
    const identityLookupService = new IdentityLookupService(
      walletService,
      this.config
    );

    registerCaAdminRoutes(this.fastify, caAdminService);
    registerRegistrationRoutes(this.fastify, registrationService);
    registerIdentityLifecycleRoutes(this.fastify, identityLifecycleService, this.config);
    registerCertificateRoutes(this.fastify, certificatesService);
    registerIdentityLookupRoutes(this.fastify, identityLookupService, this.config);

    const kafkaConsumer = new KafkaConsumerService(
      registrationService,
      identityLifecycleService,
      this.config
    );
    await kafkaConsumer.start();
  }
}