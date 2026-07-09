export interface AppConfig {
  port: number;
  walletPath: string;
  caUrl: string;
  caName: string;
  caTlsCertPath: string;
  caTlsVerify: boolean;
  mspId: string;
  caAdminEnrollmentId: string;
  caAdminEnrollmentSecret: string;
  defaultAffiliation: string;
  customAttrPrefix: string;
  kafkaBrokers: string[];
  kafkaClientId: string;
  kafkaGroupId: string;
  kafkaTopic: string;
  kafkaDlqTopic: string;
  internalServiceToken: string;
  vaultAddr: string;
  vaultTokenPath: string;
  vaultCaCertPath: string;
  vaultKvMount: string;
}
