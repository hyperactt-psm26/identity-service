export interface IdentityEvent {
  action: "REGISTER" | "UPDATE" | "REVOKE" | "DELETE";
  projectId: string;
  userId: string;
  userName?: string;
  role?: string;
  permissions?: string[];
}
