import { TETH_ASSET } from "../models/Asset";

export function formatUsdFromCents(priceInCents: bigint): string {
    return new Intl.NumberFormat("fr-CA", {
        style: "currency",
        currency: "USD",
    }).format(Number(priceInCents) / 100);
}

export function formatAddress(address: string): string {
    const prefix = address.slice(0, 7);
    const suffix = address.slice(-5);
    return `${prefix}...${suffix}`;
}

export function formatPercentage(wad: bigint): string {
    return `${TETH_ASSET.withBalance(wad * 100n).formatBalance()}%`;
}
