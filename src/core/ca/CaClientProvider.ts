import FabricCAServices from "fabric-ca-client";
import fs from "fs-extra";
import { AppConfig } from "../../types/shared";

export class CaClientProvider {
  private client?: FabricCAServices;

  constructor(private config: AppConfig) {}

  public getClient(): FabricCAServices {
    if (!this.client) {
      const tlsRootCert = fs.readFileSync(this.config.caTlsCertPath);

      this.client = new FabricCAServices(
        this.config.caUrl,
        {
          trustedRoots: tlsRootCert,
          verify: this.config.caTlsVerify,
        },
        this.config.caName
      );
    }

    return this.client;
  }
}
