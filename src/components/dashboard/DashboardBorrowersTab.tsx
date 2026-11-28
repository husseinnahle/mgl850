import { TETH_ASSET, TUSDC_ASSET } from "../../models/Asset";
import type { BorrowerPosition } from "../../models/BorrowerPosition";
import { formatAddress } from "../../utils/formatters";

export function DashboardBorrowersTab({
  borrowerPositions,
}: {
  borrowerPositions: BorrowerPosition[];
}) {
  return (
    <section className="card shadow-sm mb-4">
      <div className="card-body">
        {borrowerPositions.length === 0 ? (
          <p className="mb-0">Aucune dette active dans le pool.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-0">
              <thead>
                <tr>
                  <th scope="col">Emprunteur</th>
                  <th scope="col">Garantie</th>
                  <th scope="col">Dette</th>
                  <th scope="col">Santé</th>
                  <th scope="col">État</th>
                </tr>
              </thead>
              <tbody>
                {borrowerPositions.map(({ address, position }) => (
                  <tr key={address}>
                    <td>{formatAddress(address)}</td>
                    <td>{TETH_ASSET.withBalance(position.collateral).toString()}</td>
                    <td>{TUSDC_ASSET.withBalance(position.debt).toString()}</td>
                    <td>{TETH_ASSET.withBalance(position.healthFactor).formatBalance()}</td>
                    <td>
                      <span
                        className={`badge ${position.liquidatable ? "text-bg-danger" : "text-bg-success"}`}
                      >
                        {position.liquidatable ? "Liquidable" : "Saine"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
