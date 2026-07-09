export function buildEnrollmentId(projectId: string, userId: string): string {
  // X.509 CN is capped at 64 chars; two UUIDs joined with a separator (73 chars)
  // exceed it, so dashes are stripped instead (32 + 32 = 64).
  return `${projectId.replace(/-/g, "")}${userId.replace(/-/g, "")}`;
}
