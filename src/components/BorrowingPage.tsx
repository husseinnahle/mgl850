import { formatUnits } from "ethers";
import { useEffect, useState, type SubmitEvent } from "react";
import { BalancePercentageButtons } from "./BalancePercentageButtons";
import { PortfolioAssetField } from "./PortfolioAssetField";
import { useTimedMessage } from "../hooks/useTimedMessage";
import type { AccountPosition } from "../models/AccountPosition";
import { TUSDC_ASSET } from "../models/Asset";
import type { User } from "../models/User";
import {
    BorrowingCalculator,
    type BorrowingQuote,
} from "../services/BorrowingCalculator";
import { priceOracle } from "../services/PriceOracle";
import { protocolService } from "../services/ProtocolService";
import { formatPercentage, formatUsdFromCents } from "../utils/formatters";

type BorrowingProps = {
    user: User | undefined;
    availableLiquidity: bigint;
    borrowRate: bigint;
    isSyncingSession: boolean;
    onSyncSession: () => Promise<void>;
};

type BorrowingPreview = BorrowingQuote & {
    collateralPriceInCents: bigint | null;
    quotedBorrowAmountUnits: bigint | null;
};

const borrowingCalculator = new BorrowingCalculator(priceOracle);
const WAD = 10n ** 18n;

export function BorrowingPage({
    user,
    availableLiquidity,
    borrowRate,
    isSyncingSession,
    onSyncSession,
}: BorrowingProps) {
    const [borrowedAmount, setBorrowedAmount] = useState("");
    const [message, setMessage] = useTimedMessage();
    const accountPosition: AccountPosition | null = user?.portfolio.accountPosition ?? null;
    const [isSending, setIsSending] = useState(false);
    const [preview, setPreview] = useState<BorrowingPreview | null>(null);
    const collateralAsset = user?.portfolio.findAssetBySymbol("tETH") ?? null;
    const isFormDisabled = !user || !collateralAsset || isSyncingSession || isSending;
    const borrowedAmountUnits = TUSDC_ASSET.parseAmount(borrowedAmount);
    const estimatedAnnualInterest = borrowedAmountUnits === null
        ? 0n
        : borrowedAmountUnits * borrowRate / WAD;
    const previewIsCurrent = preview?.quotedBorrowAmountUnits === borrowedAmountUnits;
    const currentPreview = previewIsCurrent ? preview : null;
    const requiredCollateralUnits = currentPreview?.requiredCollateralUnits ?? null;
    const requiredCollateral = requiredCollateralUnits !== null && collateralAsset
        ? formatUnits(requiredCollateralUnits, collateralAsset.decimals)
        : "";
    const maximumBorrowUnits = currentPreview
        ? minBigInt(currentPreview.maximumBorrowUnits, availableLiquidity)
        : 0n;
    const maximumBorrowAsset = TUSDC_ASSET.withBalance(maximumBorrowUnits);
    const exceedsMaximumBorrow = currentPreview?.exceedsMaximumBorrow ?? false;
    const exceedsPoolLiquidity = borrowedAmountUnits !== null
        && borrowedAmountUnits > availableLiquidity;
    const exceedsCollateralBalance = requiredCollateralUnits !== null
        && collateralAsset !== null
        && requiredCollateralUnits > collateralAsset.balance;

    useEffect(() => {
        if (!collateralAsset) return;

        let isCurrent = true;
        void Promise.all([
            borrowingCalculator.quote(
                borrowedAmountUnits,
                collateralAsset,
                TUSDC_ASSET,
            ),
            priceOracle.getPriceData(collateralAsset.symbol),
        ]).then(([quote, collateralPrice]) => {
            const maximumBorrowUnits =
                quote.maximumBorrowUnits + (accountPosition?.availableToBorrow ?? 0n);
            if (!isCurrent) return;
            setPreview({
                ...quote,
                maximumBorrowUnits,
                quotedBorrowAmountUnits: borrowedAmountUnits,
                exceedsMaximumBorrow:
                    borrowedAmountUnits !== null
                    && borrowedAmountUnits > maximumBorrowUnits,
                collateralPriceInCents: collateralPrice.valid
                    ? collateralPrice.priceInCents
                    : null,
            });
        }).catch(() => {
            if (isCurrent) {
                setPreview(null);
                setMessage("Impossible de récupérer les informations de prêt.");
            }
        });

        return () => {
            isCurrent = false;
        };
    }, [accountPosition?.availableToBorrow, borrowedAmountUnits, collateralAsset, setMessage]);

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user || !collateralAsset || isSyncingSession) return;

        if (borrowedAmountUnits === null) {
            setMessage("Veuillez saisir un montant valide.");
            return;
        }

        if (!currentPreview) {
            setMessage("Veuillez attendre la mise à jour du calcul avant de soumettre.");
            return;
        }

        if (exceedsPoolLiquidity) {
            setMessage("Le montant dépasse la liquidité disponible dans le pool.");
            return;
        }

        if (exceedsMaximumBorrow || requiredCollateralUnits === null) {
            setMessage("Le montant dépasse la limite de 75 % de la garantie.");
            return;
        }

        if (exceedsCollateralBalance) {
            setMessage("Votre solde en tETH est insuffisant pour déposer la garantie requise.");
            return;
        }

        setIsSending(true);
        setMessage("");
        let collateralDeposited = false;
        try {
            await protocolService.depositCollateral(
                requiredCollateralUnits,
                user.address,
            );
            collateralDeposited = true;
            await protocolService.borrow(borrowedAmountUnits, user.address);
            setBorrowedAmount("");
            setMessage("Emprunt confirmé.");
        } catch (error) {
            const reason = error instanceof Error ? error.message : "Erreur inconnue.";
            if (!collateralDeposited) {
                setMessage(`Le dépôt de garantie a échoué : ${reason}`);
            } else {
                try {
                    await protocolService.withdrawCollateral(
                        requiredCollateralUnits,
                        user.address,
                    );
                    setMessage(`L'emprunt a échoué : ${reason}. La garantie déposée a été retirée.`);
                } catch (withdrawError) {
                    const withdrawReason = withdrawError instanceof Error
                        ? withdrawError.message
                        : "Erreur inconnue.";
                    setMessage(
                        `L'emprunt a échoué : ${reason}. Le retrait automatique de la garantie a aussi échoué : ${withdrawReason}.`,
                    );
                }
            }
        } finally {
            await onSyncSession();
            setIsSending(false);
        }
    };

    return (
        <section className="card shadow-sm">
            <div className="card-body p-4">
                <h2 className="h5 card-title">Emprunter avec une garantie</h2>

                <form onSubmit={handleSubmit}>
                    <PortfolioAssetField
                        label="Actif de garantie"
                        asset={collateralAsset}
                        emptyMessage="Aucun actif disponible"
                        disabled={isFormDisabled}
                    />

                    <div className="mb-3">
                        <label className="form-label" htmlFor="borrowing-amount">
                            Montant à emprunter
                        </label>
                        <div className="input-group">
                            <input
                                className="form-control"
                                id="borrowing-amount"
                                type="number"
                                min="0.000001"
                                step="any"
                                placeholder="0,00"
                                value={borrowedAmount}
                                disabled={isFormDisabled}
                                onChange={(event) => {
                                    setBorrowedAmount(event.target.value);
                                    setMessage("");
                                }}
                                required
                            />
                            <span className="input-group-text">{TUSDC_ASSET.symbol}</span>
                        </div>
                        <BalancePercentageButtons
                            asset={maximumBorrowAsset}
                            disabled={isFormDisabled || !currentPreview}
                            onSelect={(percentage) => {
                                setBorrowedAmount(
                                    maximumBorrowAsset.atPercentage(percentage).formatBalance(),
                                );
                                setMessage("");
                            }}
                        />
                        <div className="form-text">
                            Emprunt maximal :{" "}
                            {TUSDC_ASSET.withBalance(maximumBorrowUnits).toString()}
                        </div>
                        <div className="form-text mt-2">
                            Taux d'emprunt annuel actuel : {formatPercentage(borrowRate)}.
                            {borrowedAmountUnits !== null && (
                                <>
                                    {" "}Coût annuel estimé : environ{" "}
                                    {TUSDC_ASSET.withBalance(estimatedAnnualInterest).toString()}.
                                </>
                            )}
                        </div>
                    </div>

                    <div className="mb-4">
                        <label className="form-label" htmlFor="borrowing-collateral-amount">
                            Garantie nécessaire
                        </label>
                        <div className="input-group">
                            <input
                                className="form-control"
                                id="borrowing-collateral-amount"
                                type="text"
                                value={requiredCollateral}
                                readOnly
                                disabled={isFormDisabled}
                            />
                            <span className="input-group-text">
                                {collateralAsset?.symbol ?? "ETH"}
                            </span>
                        </div>
                        <div className="form-text">
                            1 {collateralAsset?.symbol ?? "tETH"} = {currentPreview?.collateralPriceInCents == null
                                ? "Prix indisponible"
                                : formatUsdFromCents(currentPreview.collateralPriceInCents)}
                        </div>
                    </div>

                    {exceedsMaximumBorrow && (
                        <p className="alert alert-warning" role="alert">
                            Le montant demandé dépasse la limite de 75 % de votre solde en garantie.
                        </p>
                    )}
                    {exceedsPoolLiquidity && (
                        <p className="alert alert-warning" role="alert">
                            Le montant demandé dépasse la liquidité disponible dans le pool.
                        </p>
                    )}
                    {exceedsCollateralBalance && (
                        <p className="alert alert-warning" role="alert">
                            Le solde en tETH est insuffisant pour déposer la garantie requise.
                        </p>
                    )}

                    <button
                        className="btn btn-primary w-100"
                        type="submit"
                        disabled={
                            isFormDisabled
                            || !currentPreview
                            || exceedsMaximumBorrow
                            || exceedsPoolLiquidity
                            || exceedsCollateralBalance
                        }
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

function minBigInt(first: bigint, second: bigint): bigint {
    return first < second ? first : second;
}
