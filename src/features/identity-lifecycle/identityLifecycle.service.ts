import { IRevokeRequest } from "fabric-ca-client";
import { AdminContextProvider } from "../../core/ca/AdminContextProvider";
import {
  extractRoleAndPermissions,
  getFabricCertificateAttributes,
} from "../../core/ca/certificateAttributes";
import { CaClientProvider } from "../../core/ca/CaClientProvider";
import { buildEnrollmentId } from "../../core/ca/enrollmentId";
import { toX509Identity } from "../../core/ca/x509Identity";
import { CaOperationError, IdentityNotFoundError } from "../../core/errors/AppError";
import { WalletService } from "../../core/wallet/WalletService";
import { buildIdentityAttributes } from "../registration/attributeBuilder";
import { AppConfig } from "../../types/shared";
import {
  DeactivateResult,
  DeactivateUserParams,
  ReissueIdentityParams,
  ReissueIdentityResult,
  RevokeReason,
} from "./identityLifecycle.types";

// fabric-ca-client's shipped .d.ts omits `gencrl` even though FabricCAServices.js
// reads request.gencrl at runtime to decide whether to also generate an updated CRL.
interface RevokeRequest extends IRevokeRequest {
  gencrl?: boolean;
}

const RECOVERABLE_MISSING_IDENTITY_PATTERNS = [
  "does not exist",
  "no rows in result set",
  "code: 63",
];

function isMissingIdentityError(message: string): boolean {
  return RECOVERABLE_MISSING_IDENTITY_PATTERNS.some((pattern) =>
    message.includes(pattern)
  );
}

export class IdentityLifecycleService {
  constructor(
    private caClientProvider: CaClientProvider,
    private walletService: WalletService,
    private adminContextProvider: AdminContextProvider,
    private config: AppConfig
  ) {}

  /**
   * Reissues a cert for an already-enrolled identity after its role/permissions
   * change (e.g. junior tester -> senior tester). Attributes on Fabric CA are
   * baked into the cert at issuance time and can't be edited in place, so this:
   *   1. Updates the CA-registered attrs for the enrollment (identityService.update)
   *   2. Reenrolls using the identity's existing keypair (no new secret needed) so
   *      the CA mints a fresh cert that picks up the new ecert:true attrs
   *   3. Overwrites the wallet entry with the fresh cert/key
   * The old cert isn't revoked here — it simply carries stale attributes and
   * naturally stops being reissued from once superseded in the wallet.
   */
  public async reissueIdentity(
    params: ReissueIdentityParams
  ): Promise<ReissueIdentityResult> {
    const { projectId, userId } = params;
    const adminUser = await this.adminContextProvider.getAdminContext();
    const caClient = this.caClientProvider.getClient();
    const enrollmentId = buildEnrollmentId(projectId, userId);

    const userContext = await this.walletService.getUserContext(projectId, userId);
    if (!userContext) {
      throw new IdentityNotFoundError(projectId, userId);
    }

    const attrs = buildIdentityAttributes(this.config.customAttrPrefix, {
      userId: params.userId,
      userName: params.userName,
      role: params.role,
      permissions: params.permissions,
    });

    try {
      await caClient.newIdentityService().update(
        enrollmentId,
        { enrollmentID: enrollmentId, affiliation: this.config.defaultAffiliation, attrs },
        adminUser
      );
    } catch (error) {
      throw new CaOperationError("update", error);
    }

    let enrollment;
    try {
      // Unlike enroll, reenroll does NOT fall back to "include all ecert:true
      // attrs" when attr_reqs is an empty array — an explicitly-empty array is
      // read as "embed nothing," producing a cert with `{"attrs":{}}`. So the
      // attrs just written above must be requested by name explicitly here.
      const attrReqs = attrs.map((attr) => ({ name: attr.name, optional: false }));
      enrollment = await caClient.reenroll(userContext, attrReqs);
    } catch (error) {
      throw new CaOperationError("reenroll", error);
    }

    const x509Identity = toX509Identity(enrollment, this.config.mspId);
    await this.walletService.putIdentity(projectId, userId, x509Identity);

    return { projectId, userId, reissued: true };
  }

  /**
   * Read-only view of a member's current wallet-attribute permissions, for the
   * "Edit Permission" checkbox UI (fronted by Kong, called directly by the
   * frontend — no role is involved from the caller's perspective).
   */
  public async getPermissions(
    projectId: string,
    userId: string
  ): Promise<{
    userId: string | undefined;
    userName: string | undefined;
    role: string | undefined;
    permissions: string[];
  }> {
    const identity = await this.walletService.getIdentity(projectId, userId);
    if (!identity) {
      throw new IdentityNotFoundError(projectId, userId);
    }

    const attrs = getFabricCertificateAttributes(identity.credentials.certificate);
    return extractRoleAndPermissions(attrs, this.config.customAttrPrefix);
  }

  /**
   * Overwrites a member's permissions directly on the wallet cert, independent
   * of role. Fabric CA attrs are set as a full pair on reissue, so the existing
   * role/userId/userName are read and carried through unchanged — the caller
   * never supplies them (keeps the cert attributable to a human for audit
   * purposes without every caller having to know/pass identity metadata).
   */
  public async updatePermissions(params: {
    projectId: string;
    userId: string;
    permissions: string[];
  }): Promise<ReissueIdentityResult> {
    const { projectId, userId, permissions } = params;
    const { role, userName } = await this.getPermissions(projectId, userId);
    return this.reissueIdentity({ projectId, userId, userName, role, permissions });
  }

  public async revokeIdentity(
    params: DeactivateUserParams & { reason?: RevokeReason; generateCrl?: boolean }
  ): Promise<unknown> {
    const { projectId, userId } = params;
    const adminUser = await this.adminContextProvider.getAdminContext();
    const enrollmentId = buildEnrollmentId(projectId, userId);

    const revokeRequest: RevokeRequest = {
      enrollmentID: enrollmentId,
      reason: params.reason ?? "unspecified",
      gencrl: params.generateCrl ?? false,
    };

    let caResponse: unknown;
    try {
      caResponse = await this.caClientProvider
        .getClient()
        .revoke(revokeRequest, adminUser);
    } catch (error) {
      throw new CaOperationError("revoke", error);
    }

    // A revoked certificate must not remain silently usable from the local wallet.
    await this.walletService.removeIdentity(projectId, userId).catch(() => undefined);

    return caResponse;
  }

  public async deleteIdentity(params: DeactivateUserParams): Promise<void> {
    const { projectId, userId } = params;
    const adminUser = await this.adminContextProvider.getAdminContext();
    const enrollmentId = buildEnrollmentId(projectId, userId);

    try {
      await this.caClientProvider
        .getClient()
        .newIdentityService()
        .delete(enrollmentId, adminUser);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      if (!isMissingIdentityError(message)) {
        throw new CaOperationError("delete", message);
      }
    }

    await this.walletService.removeIdentity(projectId, userId).catch(() => undefined);
  }

  public async deactivateIdentity(params: {
    projectId: string;
    userId: string;
    operation: "REVOKE" | "DELETE";
    reason?: RevokeReason;
    generateCrl?: boolean;
  }): Promise<DeactivateResult> {
    const { projectId, userId, operation } = params;

    if (operation === "REVOKE") {
      const caResponse = await this.revokeIdentity({
        projectId,
        userId,
        reason: params.reason,
        generateCrl: params.generateCrl,
      });

      return {
        operation,
        projectId,
        userId,
        walletRemoved: true,
        caResponse,
        message: `Identity ${userId} revoked. CA registration retained for audit history.`,
      };
    }

    await this.deleteIdentity({ projectId, userId });

    return {
      operation,
      projectId,
      userId,
      walletRemoved: true,
      message: `Identity ${userId} permanently deleted from CA and local wallet.`,
    };
  }
}
