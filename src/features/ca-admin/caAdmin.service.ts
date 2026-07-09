import { ICAInfoResponse } from "fabric-ca-client";
import { AdminContextProvider } from "../../core/ca/AdminContextProvider";
import { CaClientProvider } from "../../core/ca/CaClientProvider";
import { toX509Identity } from "../../core/ca/x509Identity";
import { AppError, CaOperationError } from "../../core/errors/AppError";
import { WalletService } from "../../core/wallet/WalletService";
import { AppConfig } from "../../types/shared";

export class CaAdminService {
  constructor(
    private caClientProvider: CaClientProvider,
    private walletService: WalletService,
    private adminContextProvider: AdminContextProvider,
    private config: AppConfig
  ) {}

  public async getCaInfo(): Promise<ICAInfoResponse> {
    try {
      const adminUser = await this.adminContextProvider.getAdminContext();
      return await this.caClientProvider.getClient().getCaInfo(adminUser);
    } catch (error) {
      throw new CaOperationError("getCaInfo", error);
    }
  }

  public async enrollAdmin(): Promise<void> {
    const existingAdmin = await this.walletService.identityExists(
      undefined,
      this.config.caAdminEnrollmentId
    );

    if (existingAdmin) {
      throw new AppError(409, "Admin already enrolled");
    }

    try {
      const enrollment = await this.caClientProvider.getClient().enroll({
        enrollmentID: this.config.caAdminEnrollmentId,
        enrollmentSecret: this.config.caAdminEnrollmentSecret,
      });

      const x509Identity = toX509Identity(enrollment, this.config.mspId);
      await this.walletService.putIdentity(
        undefined,
        this.config.caAdminEnrollmentId,
        x509Identity
      );
    } catch (error) {
      throw new CaOperationError("enrollAdmin", error);
    }
  }
}
