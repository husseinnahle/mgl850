import { Portfolio } from "./Portfolio";
import { formatAddress } from "../utils/formatters";

export class User {
  public readonly address: string;
  public readonly portfolio: Portfolio;

  constructor(address: string, portfolio: Portfolio) {
    this.address = address;
    this.portfolio = portfolio;
  }

  formatAddress(): string {
    return formatAddress(this.address);
  }
}
