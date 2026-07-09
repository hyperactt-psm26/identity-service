import fs from "fs-extra";
import NodeVault from "node-vault";
import { X509Identity } from "fabric-network";
import { AppConfig } from "../../types/shared";

/**
 * Stores Fabric wallet identities (certificate + private key) in HashiCorp Vault's
 * KV v2 engine instead of local disk — the single authoritative, access-controlled,
 * audit-logged copy of each identity. Reuses the same agent token and CA cert already
 * provisioned for this service's Vault Agent sidecar (vault/agent/identity.hcl) rather
 * than introducing a separate auth path.
 */
export class VaultWalletStore {
  private client: NodeVault.client;

  constructor(private config: AppConfig) {
    const token = fs.readFileSync(config.vaultTokenPath, "utf-8").trim();

    // node-vault's request wrapper doesn't forward a custom CA (via requestOptions.httpsAgent)
    // into its underlying axios call — it only ever builds an httpsAgent when strictSSL is
    // false (see node_modules/node-vault/src/index.js), so a per-client trusted CA can't be
    // wired through that constructor option. Instead, Vault's self-signed dev CA
    // (vault/tls/vault.crt) is trusted process-wide via NODE_EXTRA_CA_CERTS, set on the
    // service's launch command (see package.json's dev/start/migrate:wallets scripts) —
    // this env var must be set before the process starts, not from application code.
    this.client = NodeVault({
      apiVersion: "v1",
      endpoint: config.vaultAddr,
      token,
    });
  }

  private dataPath(projectId: string | undefined, userId: string): string {
    const scope = projectId ?? "_root";
    return `${this.config.vaultKvMount}/data/hactt-identity/wallets/${scope}/${userId}`;
  }

  private metadataPath(projectId: string | undefined, userId: string): string {
    const scope = projectId ?? "_root";
    return `${this.config.vaultKvMount}/metadata/hactt-identity/wallets/${scope}/${userId}`;
  }

  public async getIdentity(
    projectId: string | undefined,
    userId: string
  ): Promise<X509Identity | undefined> {
    try {
      const res = await this.client.read(this.dataPath(projectId, userId));
      const data = res?.data?.data;
      if (!data) return undefined;

      return {
        credentials: {
          certificate: data.certificate,
          privateKey: data.privateKey,
        },
        mspId: data.mspId,
        type: "X.509",
      } as X509Identity;
    } catch (err: any) {
      if (err?.response?.statusCode === 404) return undefined;
      throw err;
    }
  }

  public async putIdentity(
    projectId: string | undefined,
    userId: string,
    identity: X509Identity
  ): Promise<void> {
    await this.client.write(this.dataPath(projectId, userId), {
      data: {
        certificate: identity.credentials.certificate,
        privateKey: identity.credentials.privateKey,
        mspId: identity.mspId,
      },
    });
  }

  public async removeIdentity(
    projectId: string | undefined,
    userId: string
  ): Promise<void> {
    // KV v2's plain "delete" only soft-deletes the latest version; deleting the
    // metadata path removes all versions, matching the old FileSystemWallet's
    // hard-delete behavior.
    await this.client.delete(this.metadataPath(projectId, userId));
  }

  public async identityExists(
    projectId: string | undefined,
    userId: string
  ): Promise<boolean> {
    const identity = await this.getIdentity(projectId, userId);
    return identity !== undefined;
  }
}
