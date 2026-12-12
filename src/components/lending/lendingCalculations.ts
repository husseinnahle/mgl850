import type { LendingPoolState } from "../../models/LendingPoolState";

const WAD = 10n ** 18n;

export function calculateProjectedUtilization(
    poolState: LendingPoolState,
    amount: bigint,
    isDeposit: boolean,
): bigint {
    const cash = isDeposit
        ? poolState.availableLiquidity + amount
        : poolState.availableLiquidity - amount;
    if (cash < 0n) return poolState.utilization;
    if (poolState.totalBorrows === 0n) return 0n;

    const total = cash + poolState.totalBorrows;
    if (total <= poolState.totalReserves) return WAD;
    const utilization =
        poolState.totalBorrows * WAD / (total - poolState.totalReserves);
    return utilization > WAD ? WAD : utilization;
}

export function minBigInt(first: bigint, second: bigint): bigint {
    return first < second ? first : second;
}
