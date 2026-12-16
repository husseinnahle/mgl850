import {
  Contract,
  type ContractTransactionResponse,
} from "ethers";
import lendingPoolAbi from "../../contracts/abi/LendingPool.json";
import testTokenAbi from "../../contracts/abi/TestToken.json";
import type { AccountPosition } from "../models/AccountPosition";
import { TETH_ASSET, TUSDC_ASSET } from "../models/Asset";
import type { BorrowerPosition } from "../models/BorrowerPosition";
import type { LendingPoolState } from "../models/LendingPoolState";
import type { MarketState } from "../models/MarketState";
import { Portfolio } from "../models/Portfolio";
import { getEthereumProvider } from "../utils/ethereumProvider";
import {
  NetworkConfigFactory,
  type NetworkConfig,
} from "./NetworkConfigFactory";
import { transactionHistoryService } from "./TransactionHistoryService";

export type LiquidationPreview = {
  collateralSeized: bigint;
  bonusValue: bigint;
};

export class ProtocolService {
  private static instance: ProtocolService | undefined;

  private constructor() {}

  static getInstance(): ProtocolService {
    if (!ProtocolService.instance) {
      ProtocolService.instance = new ProtocolService();
    }
    return ProtocolService.instance;
  }

  private getTestToken(
    symbol: "tETH" | "tUSDC",
    config: NetworkConfig,
  ): Contract {
    const address = symbol === "tUSDC" ? config.tUSDC : config.tETH;
    return new Contract(address, testTokenAbi, getEthereumProvider());
  }

  private async getLendingPool(
    address: string,
    config: NetworkConfig,
  ): Promise<Contract> {
    const provider = getEthereumProvider();
    const signer = await provider.getSigner(address);
    return new Contract(config.LendingPool, lendingPoolAbi, signer);
  }

  private getNetworkConfig(): Promise<NetworkConfig> {
    return NetworkConfigFactory.forCurrentNetwork();
  }

  async getPortfolio(address: string): Promise<Portfolio> {
    const config = await this.getNetworkConfig();
    const [tEthBalance, usdcBalance, accountPosition, transactions] =
      await Promise.all([
      this.getTestToken("tETH", config).balanceOf(address),
      this.getTestToken("tUSDC", config).balanceOf(address),
      this.readAccountPosition(address, config),
      transactionHistoryService.getTransactionHistory(address, config),
    ]);

    return new Portfolio(
      [
        TETH_ASSET.withBalance(tEthBalance as bigint),
        TUSDC_ASSET.withBalance(usdcBalance as bigint),
      ],
      accountPosition,
      transactions,
    );
  }

  async getMarketState(): Promise<MarketState> {
    const config = await this.getNetworkConfig();
    const [pool, borrowerPositions] = await Promise.all([
      this.getPoolState(config),
      this.getBorrowerPositions(config),
    ]);
    return { pool, borrowerPositions };
  }

  async faucet(symbol: "tETH" | "tUSDC", address: string): Promise<string> {
    const config = await this.getNetworkConfig();
    const provider = getEthereumProvider();
    const signer = await provider.getSigner(address);
    const token = this.getTestToken(symbol, config);
    const tokenWithSigner = token.connect(signer) as Contract;
    const transaction =
      (await tokenWithSigner.faucet()) as ContractTransactionResponse;
    await transaction.wait();
    return transaction.hash;
  }

  async deposit(amount: bigint, address: string): Promise<string> {
    const config = await this.getNetworkConfig();
    await this.approveIfNeeded("tUSDC", amount, address, config);
    const pool = await this.getLendingPool(address, config);
    const transaction = (await pool.deposit(
      amount,
    )) as ContractTransactionResponse;
    await transaction.wait();
    return transaction.hash;
  }

  async withdraw(amount: bigint, address: string): Promise<string> {
    const config = await this.getNetworkConfig();
    const pool = await this.getLendingPool(address, config);
    const transaction = (await pool.withdraw(
      amount,
    )) as ContractTransactionResponse;
    await transaction.wait();
    return transaction.hash;
  }

  async depositCollateral(amount: bigint, address: string): Promise<string> {
    const config = await this.getNetworkConfig();
    await this.approveIfNeeded("tETH", amount, address, config);
    const pool = await this.getLendingPool(address, config);
    const transaction = (await pool.depositCollateral(
      amount,
    )) as ContractTransactionResponse;
    await transaction.wait();
    return transaction.hash;
  }

  async withdrawCollateral(amount: bigint, address: string): Promise<string> {
    const config = await this.getNetworkConfig();
    const pool = await this.getLendingPool(address, config);
    const transaction = (await pool.withdrawCollateral(
      amount,
    )) as ContractTransactionResponse;
    await transaction.wait();
    return transaction.hash;
  }

  async borrow(amount: bigint, address: string): Promise<string> {
    const config = await this.getNetworkConfig();
    const pool = await this.getLendingPool(address, config);
    const transaction = (await pool.borrow(
      amount,
    )) as ContractTransactionResponse;
    await transaction.wait();
    return transaction.hash;
  }

  async previewLiquidation(repayAmount: bigint): Promise<LiquidationPreview> {
    const config = await this.getNetworkConfig();
    const pool = new Contract(
      config.LendingPool,
      lendingPoolAbi,
      getEthereumProvider(),
    );
    const [collateralSeized, bonusValue] =
      await pool.previewLiquidation(repayAmount);
    return {
      collateralSeized: collateralSeized as bigint,
      bonusValue: bonusValue as bigint,
    };
  }

  async liquidate(
    borrower: string,
    repayAmount: bigint,
    address: string,
  ): Promise<string> {
    const config = await this.getNetworkConfig();
    await this.approveIfNeeded("tUSDC", repayAmount, address, config);
    const pool = await this.getLendingPool(address, config);
    const transaction = (await pool.liquidate(
      borrower,
      repayAmount,
    )) as ContractTransactionResponse;
    await transaction.wait();
    return transaction.hash;
  }

  private async approveIfNeeded(
    symbol: "tETH" | "tUSDC",
    amount: bigint,
    address: string,
    config: NetworkConfig,
  ): Promise<void> {
    const signer = await getEthereumProvider().getSigner(address);
    const token = this.getTestToken(symbol, config);
    const allowance = (await token.allowance(
      address,
      config.LendingPool,
    )) as bigint;

    if (allowance >= amount) return;

    const approval = (await (token.connect(signer) as Contract).approve(
      config.LendingPool,
      amount,
    )) as ContractTransactionResponse;
    await approval.wait();
  }

  async getAccountPosition(address: string): Promise<AccountPosition> {
    const config = await this.getNetworkConfig();
    return this.readAccountPosition(address, config);
  }

  private async readAccountPosition(
    address: string,
    config: NetworkConfig,
  ): Promise<AccountPosition> {
    const pool = new Contract(
      config.LendingPool,
      lendingPoolAbi,
      getEthereumProvider(),
    );
    const position = await pool.getAccountPosition(address);
    return {
      deposited: position.deposited,
      principal: position.principal,
      interestEarned: position.interestEarned,
      collateral: position.collateral,
      debt: position.debt,
      collateralValue: position.collateralValue,
      debtValue: position.debtValue,
      availableToBorrow: position.availableToBorrow,
      healthFactor: position.healthFactor,
      liquidationPrice: position.liquidationPrice,
      maxLiquidationRepay: position.maxLiquidationRepay,
      liquidatable: position.liquidatable,
    };
  }

  private async getPoolState(
    config: NetworkConfig,
  ): Promise<LendingPoolState> {
    const pool = new Contract(
      config.LendingPool,
      lendingPoolAbi,
      getEthereumProvider(),
    );
    const state = await pool.getPoolState();
    return {
      totalLiquidity: state.totalLiquidity as bigint,
      availableLiquidity: state.availableLiquidity as bigint,
      totalBorrows: state.totalBorrows as bigint,
      totalReserves: state.totalReserves as bigint,
      utilization: state.utilization as bigint,
      borrowRate: state.borrowRate as bigint,
      supplyRate: state.supplyRate as bigint,
      assetPrice: state.assetPrice as bigint,
      collateralPrice: state.collateralPrice as bigint,
      pricesValid: state.pricesValid as boolean,
    };
  }

  private async getBorrowerPositions(
    config: NetworkConfig,
  ): Promise<BorrowerPosition[]> {
    const pool = new Contract(
      config.LendingPool,
      lendingPoolAbi,
      getEthereumProvider(),
    );
    const addresses = (await pool.getBorrowers()) as string[];
    return Promise.all(
      addresses.map(async (address) => ({
        address,
        position: await this.readAccountPosition(address, config),
      })),
    );
  }

}

export const protocolService = ProtocolService.getInstance();
