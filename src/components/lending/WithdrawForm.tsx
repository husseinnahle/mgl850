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
import {
    calculateProjectedUtilization,
    minBigInt,
} from "./lendingCalculations";

type WithdrawFormProps = {
    user: User | undefined;
    poolState: LendingPoolState;
    isSyncingSession: boolean;
    onSyncSession: () => Promise<void>;
    isSending: boolean;
    setIsSending: Dispatch<SetStateAction<boolean>>;
};

export function WithdrawForm({
    user,
    poolState,
    isSyncingSession,
    onSyncSession,
    isSending,
    setIsSending,
}: WithdrawFormProps) {
    const [amount, setAmount] = useState("");
    const [message, setMessage] = useTimedMessage();
    const accountPosition = user?.portfolio.accountPosition ?? null;
    const isFormDisabled = !user
        || !accountPosition
        || isSyncingSession
        || isSending;
    const amountUnits = TUSDC_ASSET.parseAmount(amount);
    const depositedUnits = accountPosition?.deposited ?? 0n;
    const maxWithdrawUnits = minBigInt(
        depositedUnits,
        poolState.availableLiquidity,
    );
    const maxWithdrawAsset = TUSDC_ASSET.withBalance(maxWithdrawUnits);
    const exceedsWithdrawableAmount = amountUnits !== null
        && amountUnits > maxWithdrawUnits;
    const projectedUtilization = amountUnits === null
        ? null
        : calculateProjectedUtilization(poolState, amountUnits, false);

    const applyBalancePercentage = (percentage: number) => {
        const selectedAmount = maxWithdrawAsset.atPercentage(percentage);
        setAmount(formatUnits(selectedAmount.balance, selectedAmount.decimals));
        setMessage("");
    };

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user || !accountPosition || isSyncingSession) return;
        if (amountUnits === null) {
            setMessage("Montant invalide.");
            return;
        }
        if (exceedsWithdrawableAmount) {
            setMessage("Le montant dépasse les fonds disponibles au retrait.");
            return;
        }

        setIsSending(true);
        setMessage("");
        try {
            await protocolService.withdraw(amountUnits, user.address);
            setAmount("");
            setMessage("Retrait confirmé.");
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
                label="Dépôt actuel"
                asset={accountPosition
                    ? TUSDC_ASSET.withBalance(depositedUnits)
                    : null}
                emptyMessage="Aucun actif disponible"
                disabled={isFormDisabled}
            />

            <div className="mb-4">
                <label className="form-label" htmlFor="lending-withdraw-amount">
                    Montant à retirer
                </label>
                <div className="input-group">
                    <input
                        className="form-control"
                        id="lending-withdraw-amount"
                        type="text"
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
                    asset={maxWithdrawAsset}
                    disabled={isFormDisabled}
                    onSelect={applyBalancePercentage}
                />
                <div className="form-text mt-2">
                    Retirable actuellement : {maxWithdrawAsset.toString()}.
                    {" "}Intérêts générés :{" "}
                    {TUSDC_ASSET.withBalance(accountPosition?.interestEarned ?? 0n).toString()}.
                </div>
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
                        : "Retirer"}
            </button>

            {message && (
                <p className="alert alert-info mt-3 mb-0" role="status">
                    {message}
                </p>
            )}
        </form>
    );
}
