import { TransactionList } from "../TransactionList";
import { TETH_ASSET, TUSDC_ASSET } from "../../models/Asset";
import type { User } from "../../models/User";
import { DashboardMetricCard } from "./DashboardMetricCard";
import { formatUsdFromCents } from "../../utils/formatters";

export function DashboardPositionTab({ user }: { user: User }) {
  const { accountPosition, transactions } = user.portfolio;
  const positionHasDebt = accountPosition !== null && accountPosition.debt > 0n;

  return (
    <>
      <section className="mb-4">
        {!accountPosition ? (
          <p>Aucune position disponible pour cette adresse.</p>
        ) : (
          <>
            <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
              <DashboardMetricCard
                label="Dépôt total"
                value={TUSDC_ASSET.withBalance(accountPosition.deposited).toString()}
              />
              <DashboardMetricCard
                label="Capital déposé"
                value={TUSDC_ASSET.withBalance(accountPosition.principal).toString()}
              />
              <DashboardMetricCard
                label="Intérêts générés"
                value={TUSDC_ASSET.withBalance(accountPosition.interestEarned).toString()}
              />
              <DashboardMetricCard
                label="Garantie"
                value={TETH_ASSET.withBalance(accountPosition.collateral).toString()}
              />
              <DashboardMetricCard
                label="Dette"
                value={TUSDC_ASSET.withBalance(accountPosition.debt).toString()}
              />
              <DashboardMetricCard
                label="Capacité d'emprunt restante"
                value={TUSDC_ASSET.withBalance(accountPosition.availableToBorrow).toString()}
              />
              <DashboardMetricCard
                label="Facteur de santé"
                value={
                  positionHasDebt
                    ? `${TETH_ASSET.withBalance(accountPosition.healthFactor).formatBalance()}x`
                    : "—"
                }
              />
              <DashboardMetricCard
                label="Prix de liquidation tETH"
                value={
                  positionHasDebt && accountPosition.liquidationPrice > 0n
                    ? formatUsdFromCents(accountPosition.liquidationPrice / 10n ** 16n)
                    : "—"
                }
              />
            </div>
          </>
        )}
      </section>
      <TransactionList transactions={transactions} />
    </>
  );
}
