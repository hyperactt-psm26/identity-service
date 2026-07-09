import dotenv from "dotenv";
import path from "path";
import { AppConfig } from "../types/shared";

dotenv.config();

function splitCsv(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export const envConfig: AppConfig = {
  port: Number(process.env.PORT) || 3000,
  walletPath: process.env.WALLET_PATH || path.join(__dirname, "..", "..", "wallet"),
  caUrl: process.env.CA_URL || "https://localhost:7054",
  caName: process.env.CA_NAME || "ca-hactt",
  caTlsCertPath:
    process.env.CA_TLS_CERT_PATH ||
    path.join(__dirname, "..", "..", "certs", "ca-hactt-cert.pem"),
  caTlsVerify: (process.env.CA_TLS_VERIFY ?? "true") === "true",
  mspId: process.env.MSP_ID || "HACTTMSP",
  caAdminEnrollmentId: process.env.CA_ADMIN_ENROLLMENT_ID || "admin",
  caAdminEnrollmentSecret: process.env.CA_ADMIN_ENROLLMENT_SECRET || "adminpw",
  defaultAffiliation: process.env.DEFAULT_AFFILIATION || "org1.department1",
  customAttrPrefix: process.env.CUSTOM_ATTR_PREFIX || "hactt",
  kafkaBrokers: splitCsv(process.env.KAFKA_BROKERS || "localhost:9092"),
  kafkaClientId: process.env.KAFKA_CLIENT_ID || "identity-service-client",
  kafkaGroupId: process.env.KAFKA_GROUP_ID || "ca-identity-group",
  kafkaTopic: process.env.KAFKA_TOPIC || "identity-events",
  kafkaDlqTopic: process.env.KAFKA_DLQ_TOPIC || "identity-events-dlq",
  internalServiceToken: process.env.INTERNAL_SERVICE_TOKEN || "dev-internal-token",
  // Reuses the same Vault Agent identity (token + CA cert) already provisioned for
  // this service's vault-agent-identity sidecar — see /home/adam/Desktop/psm/vault/agent/identity.hcl
  // and vault/docker-compose.yml. No separate auth path is introduced.
  vaultAddr: process.env.VAULT_ADDR || "https://localhost:8200",
  vaultTokenPath: process.env.VAULT_TOKEN_PATH || "/home/adam/Desktop/psm/vault/config/agent-token",
  vaultCaCertPath: process.env.VAULT_CA_CERT_PATH || "/home/adam/Desktop/psm/vault/tls/vault.crt",
  vaultKvMount: process.env.VAULT_KV_MOUNT || "hactt-secret",
};
