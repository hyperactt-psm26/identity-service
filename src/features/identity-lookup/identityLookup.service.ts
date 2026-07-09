import {
  extractRoleAndPermissions,
  getFabricCertificateAttributes,
} from "../../core/ca/certificateAttributes";
import { IdentityNotFoundError } from "../../core/errors/AppError";
import { WalletService } from "../../core/wallet/WalletService";
import { AppConfig } from "../../types/shared";
import { IdentityAttributesResult, IdentityLookupResult } from "./identityLookup.types";

export class IdentityLookupService {
  constructor(
    private walletService: WalletService,
    private config: AppConfig
  ) {}

  public async getIdentity(
    projectId: string,
    userId: string
  ): Promise<IdentityLookupResult> {
    const identity = await this.walletService.getIdentity(projectId, userId);
    if (!identity) {
      throw new IdentityNotFoundError(projectId, userId);
    }

    const attrs = getFabricCertificateAttributes(identity.credentials.certificate);
    const { role, permissions, userName } = extractRoleAndPermissions(
      attrs,
      this.config.customAttrPrefix
    );

    return {
      exists: true,
      projectId,
      userId,
      mspId: identity.mspId,
      certificate: identity.credentials.certificate,
      privateKey: identity.credentials.privateKey,
      role,
      permissions,
      userName,
    };
  }

  public async getAttributes(
    projectId: string,
    userId: string
  ): Promise<IdentityAttributesResult> {
    const identity = await this.walletService.getIdentity(projectId, userId);
    if (!identity) {
      throw new IdentityNotFoundError(projectId, userId);
    }

    const attrs = getFabricCertificateAttributes(identity.credentials.certificate);
    const { role, permissions, userName } = extractRoleAndPermissions(
      attrs,
      this.config.customAttrPrefix
    );

    return { exists: true, projectId, userId, role, permissions, userName };
  }
}
