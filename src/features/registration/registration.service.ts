import { AdminContextProvider } from "../../core/ca/AdminContextProvider";
import { CaClientProvider } from "../../core/ca/CaClientProvider";
import { buildEnrollmentId } from "../../core/ca/enrollmentId";
import { toX509Identity } from "../../core/ca/x509Identity";
import { CaOperationError } from "../../core/errors/AppError";
import { WalletService } from "../../core/wallet/WalletService";
import { AppConfig } from "../../types/shared";
import { buildIdentityAttributes } from "./attributeBuilder";
import { RegisterAndEnrollParams, RegisterAndEnrollResult } from "./registration.types";

export class RegistrationService {
  constructor(
    private caClientProvider: CaClientProvider,
    private walletService: WalletService,
    private adminContextProvider: AdminContextProvider,
    private config: AppConfig
  ) {}

  public async registerAndEnrollUser(
    params: RegisterAndEnrollParams
  ): Promise<RegisterAndEnrollResult> {
    const { projectId, userId } = params;
    const affiliation = params.affiliation ?? this.config.defaultAffiliation;

    const alreadyExists = await this.walletService.identityExists(
      projectId,
      userId
    );
    if (alreadyExists) {
      return { projectId, userId, alreadyEnrolled: true };
    }

    const adminUser = await this.adminContextProvider.getAdminContext();
    const caClient = this.caClientProvider.getClient();
    const enrollmentId = buildEnrollmentId(projectId, userId);
    const attrs = buildIdentityAttributes(this.config.customAttrPrefix, {
      userId: params.userId,
      userName: params.userName,
      role: params.role,
      permissions: params.permissions,
      extra: params.extraAttributes,
    });

    let secret: string;
    try {
      secret = await caClient.register(
        {
          affiliation,
          enrollmentID: enrollmentId,
          role: "client",
          attrs,
        },
        adminUser
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.includes("is already registered")) {
        throw new CaOperationError("register", message);
      }

      // Recover from an orphaned CA record (registered previously but never enrolled/stored).
      await caClient
        .newIdentityService()
        .delete(enrollmentId, adminUser)
        .catch(() => undefined);

      try {
        secret = await caClient.register(
          {
            affiliation,
            enrollmentID: enrollmentId,
            role: "client",
            attrs,
          },
          adminUser
        );
      } catch (retryError: unknown) {
        const retryMessage =
          retryError instanceof Error ? retryError.message : String(retryError);
        throw new CaOperationError("register", retryMessage);
      }
    }

    let enrollment;
    try {
      enrollment = await caClient.enroll({
        enrollmentID: enrollmentId,
        enrollmentSecret: secret,
      });
    } catch (error) {
      throw new CaOperationError("enroll", error);
    }

    const x509Identity = toX509Identity(enrollment, this.config.mspId);
    await this.walletService.putIdentity(projectId, userId, x509Identity);

    return { projectId, userId, alreadyEnrolled: false, secret };
  }
}
