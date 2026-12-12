import { useState } from "react";
import { DepositForm } from "./lending/DepositForm";
import { WithdrawForm } from "./lending/WithdrawForm";
import type { LendingPoolState } from "../models/LendingPoolState";
import type { User } from "../models/User";

type LendingProps = {
    user: User | undefined;
    poolState: LendingPoolState;
    isSyncingSession: boolean;
    onSyncSession: () => Promise<void>;
};

type LendingAction = "deposit" | "withdraw";

export function LendingPage({
    user,
    poolState,
    isSyncingSession,
    onSyncSession,
}: LendingProps) {
    const [action, setAction] = useState<LendingAction>("deposit");
    const [isSending, setIsSending] = useState(false);

    return (
        <section className="card shadow-sm">
            <div className="card-body p-4">
                <h2 className="h5 card-title">Prêter des actifs</h2>

                <div className="btn-group w-100 mb-4" role="group">
                    <button
                        className={`btn ${action === "deposit" ? "btn-primary" : "btn-outline-primary"}`}
                        type="button"
                        disabled={isSyncingSession || isSending}
                        onClick={() => setAction("deposit")}
                    >
                        Déposer
                    </button>
                    <button
                        className={`btn ${action === "withdraw" ? "btn-primary" : "btn-outline-primary"}`}
                        type="button"
                        disabled={isSyncingSession || isSending}
                        onClick={() => setAction("withdraw")}
                    >
                        Retirer
                    </button>
                </div>

                {action === "deposit" ? (
                    <DepositForm
                        user={user}
                        poolState={poolState}
                        isSyncingSession={isSyncingSession}
                        onSyncSession={onSyncSession}
                        isSending={isSending}
                        setIsSending={setIsSending}
                    />
                ) : (
                    <WithdrawForm
                        user={user}
                        poolState={poolState}
                        isSyncingSession={isSyncingSession}
                        onSyncSession={onSyncSession}
                        isSending={isSending}
                        setIsSending={setIsSending}
                    />
                )}
            </div>
        </section>
    );
}
