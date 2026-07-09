/**
 * One-time migration: reads every existing local `wallet/**\/*.id` file (Fabric
 * SDK FileSystemWallet identity JSON) and writes it into Vault via
 * VaultWalletStore, so no already-provisioned identity is lost when the local
 * filesystem wallet is retired in favour of Vault as the sole identity store.
 *
 * Run once, before cutting the running service over to the Vault-backed
 * WalletService: `pnpm exec ts-node src/scripts/migrateWalletsToVault.ts`
 *
 * Safe to re-run — writing the same identity to the same Vault path twice is a
 * harmless overwrite (Vault KV v2 just creates a new version).
 */
import fs from "fs-extra";
import path from "path";
import { X509Identity } from "fabric-network";
import { envConfig } from "../config/env";
import { VaultWalletStore } from "../core/vault/VaultWalletStore";

async function migrate(): Promise<void> {
  const store = new VaultWalletStore(envConfig);
  const walletRoot = envConfig.walletPath;

  if (!(await fs.pathExists(walletRoot))) {
    console.log(`No local wallet directory found at ${walletRoot} — nothing to migrate.`);
    return;
  }

  let migrated = 0;
  let failed = 0;

  const entries = await fs.readdir(walletRoot, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith(".id")) {
      // Root-level identity (e.g. admin.id) — no project scope.
      const userId = path.basename(entry.name, ".id");
      const ok = await migrateOne(store, walletRoot, undefined, userId, entry.name);
      ok ? migrated++ : failed++;
      continue;
    }

    if (entry.isDirectory()) {
      const projectId = entry.name;
      const projectDir = path.join(walletRoot, projectId);
      const projectFiles = await fs.readdir(projectDir);

      for (const fileName of projectFiles) {
        if (!fileName.endsWith(".id")) continue;
        const userId = path.basename(fileName, ".id");
        const ok = await migrateOne(store, projectDir, projectId, userId, fileName);
        ok ? migrated++ : failed++;
      }
    }
  }

  console.log(`Migration complete: ${migrated} identities migrated, ${failed} failed.`);
  if (failed > 0) process.exitCode = 1;
}

async function migrateOne(
  store: VaultWalletStore,
  dir: string,
  projectId: string | undefined,
  userId: string,
  fileName: string
): Promise<boolean> {
  try {
    const identity = (await fs.readJson(path.join(dir, fileName))) as X509Identity;
    await store.putIdentity(projectId, userId, identity);
    console.log(`  migrated ${projectId ?? "_root"}/${userId}`);
    return true;
  } catch (error) {
    console.error(`  FAILED ${projectId ?? "_root"}/${userId}:`, error);
    return false;
  }
}

migrate().catch((error) => {
  console.error("Migration script crashed:", error);
  process.exitCode = 1;
});
