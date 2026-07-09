export type DeactivateOperation = "REVOKE" | "DELETE";

export type RevokeReason =
  | "unspecified"
  | "keycompromise"
  | "cacompromise"
  | "affiliationchanged"
  | "superseded"
  | "cessationofoperation"
  | "certificatehold"
  | "removefromcrl";

export interface DeactivateUserParams {
  projectId: string;
  userId: string;
}

export interface DeactivateUserBody {
  operation: DeactivateOperation;
  reason?: RevokeReason;
  generateCrl?: boolean;
}

export interface DeactivateResult {
  operation: DeactivateOperation;
  projectId: string;
  userId: string;
  walletRemoved: boolean;
  message: string;
  caResponse?: unknown;
}

export interface ReissueIdentityParams {
  projectId: string;
  userId: string;
  userName?: string;
  role?: string;
  permissions?: string[];
}

export interface ReissueIdentityResult {
  projectId: string;
  userId: string;
  reissued: true;
}
