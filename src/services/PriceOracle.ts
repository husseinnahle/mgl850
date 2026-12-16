import type { TokenSymbol } from "../models/Asset";
import { Contract } from "ethers";
import priceOracleAbi from "../../contracts/abi/PriceOracle.json";
import { getEthereumProvider } from "../utils/ethereumProvider";
import { NetworkConfigFactory } from "./NetworkConfigFactory";

export type PriceData = {
    priceInCents: bigint;
    updatedAt: bigint;
    valid: boolean;
};

export interface PriceOracle {
    getPriceData(asset: TokenSymbol): Promise<PriceData>;
    getPriceInCents(asset: TokenSymbol): Promise<bigint>;
}

export class OnchainPriceOracle implements PriceOracle {
    private getContract(address: string): Contract {
        return new Contract(
            address,
            priceOracleAbi,
            getEthereumProvider(),
        );
    }

    async getPriceData(asset: TokenSymbol): Promise<PriceData> {
        const config = await NetworkConfigFactory.forCurrentNetwork();
        const oracle = this.getContract(config.PriceOracle);
        const tokenAddress = asset === "tUSDC" ? config.tUSDC : config.tETH;
        const [price, updatedAt, valid] = await oracle.priceData(
            tokenAddress,
        );

        return {
            priceInCents: (price as bigint) / 10n ** 16n,
            updatedAt: updatedAt as bigint,
            valid: valid as boolean,
        };
    }

    async getPriceInCents(asset: TokenSymbol): Promise<bigint> {
        const priceData = await this.getPriceData(asset);
        return priceData.valid ? priceData.priceInCents : 0n;
    }
}

export const priceOracle = new OnchainPriceOracle();
