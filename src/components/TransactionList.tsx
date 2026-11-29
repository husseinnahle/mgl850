import type { Transaction } from "../models/Transaction";

export function TransactionList({ transactions }: { transactions: Transaction[] }) {
    return (
        <section className="card shadow-sm mt-4">
            <div className="card-body">
                <h2 className="h5 card-title">Transactions récentes</h2>
                {transactions.length === 0 ? (
                    <p className="mb-0">Aucune transaction.</p>
                ) : (
                    <ul className="list-group list-group-flush">
                        {transactions.map((transaction) => (
                            <li
                                key={transaction.id}
                                className="list-group-item d-flex justify-content-between align-items-center gap-3 px-0"
                            >
                                <span>
                                    {transaction.label}
                                    <small className="d-block text-body-secondary">
                                        {transaction.toString()}
                                    </small>
                                    <small className="d-block text-body-secondary">
                                        <span>{transaction.formatHash()}</span>
                                        {transaction.hash && (
                                            <button
                                                className="btn btn-sm p-1 ms-1 mb-1"
                                                type="button"
                                                onClick={() => {
                                                    const hash = transaction.hash;
                                                    if (hash) void navigator.clipboard.writeText(hash);
                                                }}
                                            >
                                                <svg
                                                    aria-hidden="true"
                                                    width="13"
                                                    height="13"
                                                    viewBox="0 0 16 16"
                                                    fill="currentColor"
                                                >
                                                    <path d="M4 2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V2zm2-1a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H6zM2 3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-1h-1v1a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h1V3H2z" />
                                                </svg>
                                            </button>
                                        )}
                                    </small>
                                </span>
                                <span>{transaction.status}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </section>
    );
}
