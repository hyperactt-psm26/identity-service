import { X509Identity } from "fabric-network";

export interface EnrollmentResult {
  certificate: string;
  key: { toBytes(): string };
}

export function toX509Identity(
  enrollment: EnrollmentResult,
  mspId: string
): X509Identity {
  return {
    credentials: {
      certificate: enrollment.certificate,
      privateKey: enrollment.key.toBytes(),
    },
    mspId,
    type: "X.509",
  };
}
