import { User } from "fabric-common";
import { WalletService } from "../wallet/WalletService";
import { AdminNotEnrolledError } from "../errors/AppError";

export class AdminContextProvider {
  constructor(
    private walletService: WalletService,
    private adminIdentityLabel = "admin"
  ) {}

  public async getAdminContext(): Promise<User> {
    const userContext = await this.walletService.getUserContext(
      undefined,
      this.adminIdentityLabel
    );

    if (!userContext) {
      throw new AdminNotEnrolledError();
    }

    return userContext;
  }
}
