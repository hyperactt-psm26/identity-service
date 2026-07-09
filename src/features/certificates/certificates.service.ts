import { IdentityNotFoundError } from "../../core/errors/AppError";
import { WalletService } from "../../core/wallet/WalletService";
import { CertificateResult } from "./certificates.types";

export class CertificatesService {
  constructor(private walletService: WalletService) {}

  /**
   * Reads the user's X.509 certificate directly from its on-disk wallet
   * location (walletPath/{projectId}/{userId}.id) — no Fabric CA round-trip.
   */
  public async getCertificate(
    projectId: string,
    userId: string
  ): Promise<CertificateResult> {
    const identity = await this.walletService.getIdentity(projectId, userId);

    if (!identity) {
      throw new IdentityNotFoundError(projectId, userId);
    }

    return {
      projectId,
      userId,
      certificate: identity.credentials.certificate,
    };
  }
}
