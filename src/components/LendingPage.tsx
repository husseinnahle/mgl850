import { useState, type SubmitEvent } from "react";
import { BalancePercentageButtons } from "./BalancePercentageButtons";
import { PortfolioAssetField } from "./PortfolioAssetField";
import { useTimedMessage } from "../hooks/useTimedMessage";
import { TUSDC_ASSET } from "../models/Asset";
import type { LendingPoolState } from "../models/LendingPoolState";
import type { User } from "../models/User";
import { protocolService } from "../services/ProtocolService";
import { formatPercentage } from "../utils/formatters";

type LendingProps = {
    user: User | undefined;
    poolState: LendingPoolState;
    isSyncingSession: boolean;
    onSyncSession: () => Promise<void>;
};

const WAD = 10n ** 18n;

export function LendingPage({
    user,
    poolState,
    isSyncingSession,
    onSyncSession,
}: LendingProps) {
    const [amount, setAmount] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [message, setMessage] = useTimedMessage();
    const syncedAsset = user?.portfolio.findAssetBySymbol("tUSDC") ?? null;
    const isFormDisabled = !user || !syncedAsset || isSyncingSession;
    const amountUnits = syncedAsset?.parseAmount(amount) ?? null;
    const estimatedAnnualEarnings = amountUnits === null
        ? 0n
        : amountUnits * poolState.supplyRate / WAD;

    const applyBalancePercentage = (percentage: number) => {
        if (!syncedAsset) return;
        setAmount(syncedAsset.atPercentage(percentage).formatBalance());
        setMessage("");
    };

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user || !syncedAsset || isSyncingSession) {
            return;
        }
        const depositAmountUnits = syncedAsset.parseAmount(amount);
        if (depositAmountUnits === null) {
            setMessage("Montant invalide.");
            return;
        }

        setIsSending(true);
        setMessage("");
        try {
            await protocolService.deposit(depositAmountUnits, user.address);
            setMessage("Dépôt confirmé.");
            await onSyncSession();
        } catch (error) {
            setMessage("La transaction a échoué.");
        } finally {
            setIsSending(false);
        }
    };

    return (
        <section className="card shadow-sm">
            <div className="card-body p-4">
                <h2 className="h5 card-title">Déposer des actifs</h2>

                <form onSubmit={handleSubmit}>
                    <PortfolioAssetField
                        label="Actif"
                        asset={syncedAsset}
                        emptyMessage="Aucun actif disponible"
                        disabled={isFormDisabled}
                    />

                    <div className="mb-4">
                        <label className="form-label" htmlFor="lending-amount">
                            Montant à prêter
                        </label>
                        <div className="input-group">
                            <input
                                className="form-control"
                                id="lending-amount"
                                type="number"
                                min="0.000000000000000001"
                                step="any"
                                placeholder="0,00"
                                value={amount}
                                disabled={isFormDisabled}
                                onChange={(event) => {
                                    setAmount(event.target.value);
                                    setMessage("");
                                }}
                                required
                            />
                            <span className="input-group-text">{syncedAsset?.symbol ?? "—"}</span>
                        </div>
                        <BalancePercentageButtons
                            asset={syncedAsset}
                            disabled={isFormDisabled || isSending}
                            onSelect={applyBalancePercentage}
                        />
                        {amountUnits !== null && (
                            <div className="form-text mt-2">
                                Rendement annualisé estimé au taux actuel (
                                {formatPercentage(poolState.supplyRate)}) environ{" "}
                                {TUSDC_ASSET.withBalance(estimatedAnnualEarnings).toString()} par an.
                            </div>
                        )}
                    </div>

                    <button
                        className="btn btn-primary w-100"
                        type="submit"
                        disabled={isFormDisabled || isSending}
                    >
                        {isSending ? "Transaction en cours..." : isSyncingSession ? "Synchronisation..." : "Soumettre"}
                    </button>

                    {message && (
                        <p className="alert alert-info mt-3 mb-0" role="status">
                            {message}
                        </p>
                    )}
                </form>
            </div>
        </section>
    );
}
