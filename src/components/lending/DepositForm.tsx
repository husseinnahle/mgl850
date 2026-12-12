import { formatUnits } from "ethers";
import {
    useState,
    type Dispatch,
    type SetStateAction,
    type SubmitEvent,
} from "react";
import { BalancePercentageButtons } from "../BalancePercentageButtons";
import { PortfolioAssetField } from "../PortfolioAssetField";
import { useTimedMessage } from "../../hooks/useTimedMessage";
import { TUSDC_ASSET } from "../../models/Asset";
import type { LendingPoolState } from "../../models/LendingPoolState";
import type { User } from "../../models/User";
import { protocolService } from "../../services/ProtocolService";
import { formatPercentage } from "../../utils/formatters";
import { calculateProjectedUtilization } from "./lendingCalculations";

type DepositFormProps = {
    user: User | undefined;
    poolState: LendingPoolState;
    isSyncingSession: boolean;
    onSyncSession: () => Promise<void>;
    isSending: boolean;
    setIsSending: Dispatch<SetStateAction<boolean>>;
};

const WAD = 10n ** 18n;

export function DepositForm({
    user,
    poolState,
    isSyncingSession,
    onSyncSession,
    isSending,
    setIsSending,
}: DepositFormProps) {
    const [amount, setAmount] = useState("");
    const [message, setMessage] = useTimedMessage();
    const syncedAsset = user?.portfolio.findAssetBySymbol("tUSDC") ?? null;
    const isFormDisabled = !user
        || !syncedAsset
        || isSyncingSession
        || isSending;
    const amountUnits = syncedAsset?.parseAmount(amount) ?? null;
    const exceedsBalance = amountUnits !== null
        && syncedAsset !== null
        && amountUnits > syncedAsset.balance;
    const projectedUtilization = amountUnits === null
        ? null
        : calculateProjectedUtilization(poolState, amountUnits, true);
    const estimatedAnnualEarnings = amountUnits === null
        ? 0n
        : amountUnits * poolState.supplyRate / WAD;

    const applyBalancePercentage = (percentage: number) => {
        if (!syncedAsset) return;
        const selectedAmount = syncedAsset.atPercentage(percentage);
        setAmount(formatUnits(selectedAmount.balance, selectedAmount.decimals));
        setMessage("");
    };

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user || !syncedAsset || isSyncingSession) return;
        if (amountUnits === null) {
            setMessage("Montant invalide.");
            return;
        }
        if (exceedsBalance) {
            setMessage("Votre solde en tUSDC est insuffisant.");
            return;
        }

        setIsSending(true);
        setMessage("");
        try {
            await protocolService.deposit(amountUnits, user.address);
            setAmount("");
            setMessage("Dépôt confirmé.");
            await onSyncSession();
        } catch {
            setMessage("La transaction a échoué.");
        } finally {
            setIsSending(false);
        }
    };

    return (
        <form onSubmit={handleSubmit}>
            <PortfolioAssetField
                label="Actif"
                asset={syncedAsset}
                emptyMessage="Aucun actif disponible"
                disabled={isFormDisabled}
            />

            <div className="mb-4">
                <label className="form-label" htmlFor="lending-deposit-amount">
                    Montant à prêter
                </label>
                <div className="input-group">
                    <input
                        className="form-control"
                        id="lending-deposit-amount"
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
                    <span className="input-group-text">tUSDC</span>
                </div>
                <BalancePercentageButtons
                    asset={syncedAsset}
                    disabled={isFormDisabled}
                    onSelect={applyBalancePercentage}
                />
                {amountUnits !== null && (
                    <div className="form-text mt-2">
                        Rendement annualisé estimé au taux actuel (
                        {formatPercentage(poolState.supplyRate)}) environ{" "}
                        {TUSDC_ASSET.withBalance(estimatedAnnualEarnings).toString()} par an.
                    </div>
                )}
                {projectedUtilization !== null && (
                    <div className="form-text mt-2">
                        Taux d’utilisation :{" "}
                        {formatPercentage(poolState.utilization)} →{" "}
                        {formatPercentage(projectedUtilization)}.
                    </div>
                )}
            </div>

            <button
                className="btn btn-primary w-100"
                type="submit"
                disabled={isFormDisabled}
            >
                {isSending
                    ? "Transaction en cours..."
                    : isSyncingSession
                        ? "Synchronisation..."
                        : "Déposer"}
            </button>

            {message && (
                <p className="alert alert-info mt-3 mb-0" role="status">
                    {message}
                </p>
            )}
        </form>
    );
}
