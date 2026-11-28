import { TUSDC_ASSET } from "../../models/Asset";
import type { LendingPoolState } from "../../models/LendingPoolState";
import {
  formatPercentage,
  formatUsdFromCents,
} from "../../utils/formatters";
import { DashboardMetricCard } from "./DashboardMetricCard";

type DashboardMarketTabProps = {
  poolState: LendingPoolState;
  isSyncingSession: boolean;
};

export function DashboardMarketTab({
  poolState,
  isSyncingSession,
}: DashboardMarketTabProps) {
  return (
    <section className="mb-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
        {isSyncingSession && (
          <span className="small text-body-secondary" role="status">
            Mise à jour des données...
          </span>
        )}
      </div>
      <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
        <DashboardMetricCard
          label="Liquidité totale"
          value={TUSDC_ASSET.withBalance(poolState.totalLiquidity).toString()}
        />
        <DashboardMetricCard
          label="Liquidité disponible"
          value={TUSDC_ASSET.withBalance(poolState.availableLiquidity).toString()}
        />
        <DashboardMetricCard
          label="Montant emprunté"
          value={TUSDC_ASSET.withBalance(poolState.totalBorrows).toString()}
        />
        <DashboardMetricCard
          label="Taux d'utilisation"
          value={formatPercentage(poolState.utilization)}
        />
        <DashboardMetricCard
          label="Taux de dépôt annuel"
          value={formatPercentage(poolState.supplyRate)}
        />
        <DashboardMetricCard
          label="Taux d'emprunt annuel"
          value={formatPercentage(poolState.borrowRate)}
        />
        <DashboardMetricCard
          label="Prix tUSDC"
          value={
            poolState.pricesValid
              ? formatUsdFromCents(poolState.assetPrice / 10n ** 16n)
              : "Prix indisponible"
          }
        />
        <DashboardMetricCard
          label="Prix tETH (garantie)"
          value={
            poolState.pricesValid
              ? formatUsdFromCents(poolState.collateralPrice / 10n ** 16n)
              : "Prix indisponible"
          }
        />
      </div>
    </section>
  );
}
