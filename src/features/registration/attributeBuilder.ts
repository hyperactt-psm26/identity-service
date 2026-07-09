import { IKeyValueAttribute } from "fabric-ca-client";

export interface RoleAttributesInput {
  userId?: string;
  userName?: string;
  role?: string;
  permissions?: string[];
  extra?: IKeyValueAttribute[];
}

/**
 * Builds namespaced, ecert-flagged custom attributes for Fabric CA registration.
 * `ecert: true` makes these attributes auto-appear in the issued certificate
 * without the enroll call needing to pass attr_reqs.
 *
 * userId/userName are stored here (not just implied by the enrollment ID) so a
 * cert can be attributed to a human-readable identity for audit purposes
 * without having to reverse-engineer buildEnrollmentId's concatenation.
 */
export function buildIdentityAttributes(
  prefix: string,
  input: RoleAttributesInput
): IKeyValueAttribute[] {
  const permissions = input.permissions?.length
    ? input.permissions.join(",")
    : "none";

  return [
    ...(input.userId
      ? [{ name: `${prefix}.userId`, value: input.userId, ecert: true }]
      : []),
    ...(input.userName
      ? [{ name: `${prefix}.userName`, value: input.userName, ecert: true }]
      : []),
    { name: `${prefix}.role`, value: input.role ?? "member", ecert: true },
    { name: `${prefix}.permissions`, value: permissions, ecert: true },
    ...(input.extra ?? []),
  ];
}
