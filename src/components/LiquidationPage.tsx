import { useEffect, useMemo, useState, type SubmitEvent } from "react";
import { BalancePercentageButtons } from "./BalancePercentageButtons";
import { useTimedMessage } from "../hooks/useTimedMessage";
import { TETH_ASSET, TUSDC_ASSET } from "../models/Asset";
import type { BorrowerPosition } from "../models/BorrowerPosition";
import type { User } from "../models/User";
import {
    protocolService,
    type LiquidationPreview,
} from "../services/ProtocolService";
import {
    formatAddress,
    formatUsdFromCents,
} from "../utils/formatters";
import { minBigInt } from "./lending/lendingCalculations";

type LiquidationPageProps = {
    user: User | undefined;
    borrowerPositions: BorrowerPosition[];
    isSyncingSession: boolean;
    onSyncSession: () => Promise<void>;
};

type CurrentPreview = LiquidationPreview & {
    quotedBorrower: string;
    quotedAmount: bigint | null;
};

export function LiquidationPage({
    user,
    borrowerPositions,
    isSyncingSession,
    onSyncSession,
}: LiquidationPageProps) {
    const [selectedAddress, setSelectedAddress] = useState("");
    const [repayAmount, setRepayAmount] = useState("");
    const [preview, setPreview] = useState<CurrentPreview | null>(null);
    const [positionPreviews, setPositionPreviews] = useState<
        Record<string, LiquidationPreview | null>
    >({});
    const [positionPreviewErrors, setPositionPreviewErrors] = useState<
        Set<string>
    >(new Set());
    const [isSending, setIsSending] = useState(false);
    const [message, setMessage] = useTimedMessage();
    const liquidatablePositions = useMemo(
        () => borrowerPositions.filter(({ position }) => position.liquidatable),
        [borrowerPositions],
    );
    const selectedAddressIsValid = liquidatablePositions.some(
        ({ address }) => address === selectedAddress,
    );
    const effectiveSelectedAddress = selectedAddressIsValid
        ? selectedAddress
        : (liquidatablePositions[0]?.address ?? "");
    const selectedPosition = liquidatablePositions.find(
        ({ address }) => address === effectiveSelectedAddress,
    );
    const repaymentAsset = user?.portfolio.findAssetBySymbol("tUSDC") ?? null;
    const repayAmountUnits = TUSDC_ASSET.parseAmount(repayAmount);
    const maximumRepayUnits = selectedPosition?.position.maxLiquidationRepay ?? 0n;
    const maximumRepay = TUSDC_ASSET.withBalance(maximumRepayUnits);
    const selectableRepayUnits = repaymentAsset
        ? minBigInt(maximumRepayUnits, repaymentAsset.balance)
        : 0n;
    const selectableRepayAsset = TUSDC_ASSET.withBalance(selectableRepayUnits);
    const exceedsMaximum = repayAmountUnits !== null
        && repayAmountUnits > maximumRepayUnits;
    const exceedsBalance = repayAmountUnits !== null
        && repaymentAsset !== null
        && repayAmountUnits > repaymentAsset.balance;
    const previewIsCurrent = preview?.quotedBorrower === effectiveSelectedAddress
        && preview.quotedAmount === repayAmountUnits;
    const currentPreview = previewIsCurrent ? preview : null;
    const exceedsCollateral = currentPreview !== null
        && selectedPosition !== undefined
        && currentPreview.collateralSeized > selectedPosition.position.collateral;
    const isFormDisabled = !user
        || !repaymentAsset
        || !selectedPosition
        || isSyncingSession
        || isSending;

    useEffect(() => {
        let isCurrent = true;
        void Promise.all(
            liquidatablePositions.map(async ({ address, position }) => {
                try {
                    const liquidationPreview =
                        await protocolService.previewLiquidation(
                            position.maxLiquidationRepay,
                        );
                    return [address, liquidationPreview] as const;
                } catch {
                    return [address, null] as const;
                }
            }),
        ).then((entries) => {
            if (isCurrent) {
                setPositionPreviews(Object.fromEntries(entries));
                setPositionPreviewErrors(
                    new Set(
                        entries
                            .filter(([, liquidationPreview]) => liquidationPreview === null)
                            .map(([address]) => address),
                    ),
                );
            }
        });

        return () => {
            isCurrent = false;
        };
    }, [liquidatablePositions]);

    useEffect(() => {
        if (!selectedPosition || repayAmountUnits === null) {
            return;
        }

        let isCurrent = true;
        void protocolService.previewLiquidation(repayAmountUnits)
            .then((liquidationPreview) => {
                if (!isCurrent) return;
                setPreview({
                    ...liquidationPreview,
                    quotedBorrower: effectiveSelectedAddress,
                    quotedAmount: repayAmountUnits,
                });
            })
            .catch(() => {
                if (!isCurrent) return;
                setPreview(null);
                setMessage("Impossible de calculer le gain de liquidation.");
            });

        return () => {
            isCurrent = false;
        };
    }, [repayAmountUnits, effectiveSelectedAddress, selectedPosition, setMessage]);

    const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!user || !selectedPosition || !repaymentAsset || isSyncingSession) return;

        if (repayAmountUnits === null) {
            setMessage("Veuillez saisir un montant valide.");
            return;
        }
        if (exceedsMaximum) {
            setMessage("La liquidation ne peut pas dépasser 50 % de la dette.");
            return;
        }
        if (exceedsBalance) {
            setMessage("Votre solde en tUSDC est insuffisant.");
            return;
        }
        if (!currentPreview) {
            setMessage("Veuillez attendre le calcul du gain.");
            return;
        }
        if (exceedsCollateral) {
            setMessage("La garantie à remettre dépasse la garantie disponible.");
            return;
        }

        setIsSending(true);
        setMessage("");
        try {
            await protocolService.liquidate(
                selectedPosition.address,
                repayAmountUnits,
                user.address,
            );
            setRepayAmount("");
            setMessage("Liquidation confirmée.");
            await onSyncSession();
        } catch (error) {
            const reason = error instanceof Error ? error.message : "Erreur inconnue.";
            setMessage(`La liquidation a échoué : ${reason}`);
        } finally {
            setIsSending(false);
        }
    };

    return (
        <section className="card shadow-sm">
            <div className="card-body p-4">
                <h2 className="h5 card-title">Positions liquidables</h2>

                {liquidatablePositions.length === 0 ? (
                    <p className="mb-0">Aucune position liquidable.</p>
                ) : (
                    <div className="table-responsive mb-4">
                        <table className="table table-sm align-middle mb-0">
                            <thead>
                                <tr>
                                    <th scope="col">Emprunteur</th>
                                    <th scope="col">Dette</th>
                                    <th scope="col">Garantie</th>
                                    <th scope="col">Santé</th>
                                    <th scope="col">Gain estimé</th>
                                </tr>
                            </thead>
                            <tbody>
                                {liquidatablePositions.map(({ address, position }) => {
                                    const positionPreview = positionPreviews[address];
                                    return (
                                        <tr key={address}>
                                            <td>{formatAddress(address)}</td>
                                            <td>{TUSDC_ASSET.withBalance(position.debt).toString()}</td>
                                            <td>{TETH_ASSET.withBalance(position.collateral).toString()}</td>
                                            <td>{TETH_ASSET.withBalance(position.healthFactor).formatBalance()}</td>
                                            <td>
                                                {positionPreview
                                                    ? `${TETH_ASSET.withBalance(positionPreview.collateralSeized).toString()} (${formatUsdFromCents(positionPreview.bonusValue / 10n ** 16n)} bonus)`
                                                    : positionPreviewErrors.has(address)
                                                        ? "Gain indisponible"
                                                        : "Calcul en cours..."}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {liquidatablePositions.length > 0 && (
                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label" htmlFor="liquidation-borrower">
                                Position
                            </label>
                            <select
                                className="form-select"
                                id="liquidation-borrower"
                                value={effectiveSelectedAddress}
                                disabled={isFormDisabled}
                                onChange={(event) => {
                                    setSelectedAddress(event.target.value);
                                    setRepayAmount("");
                                    setPreview(null);
                                    setMessage("");
                                }}
                            >
                                {liquidatablePositions.map(({ address }) => (
                                    <option key={address} value={address}>
                                        {formatAddress(address)}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="mb-3">
                            <label className="form-label" htmlFor="liquidation-repay">
                                Montant à rembourser
                            </label>
                            <div className="input-group">
                                <input
                                    className="form-control"
                                    id="liquidation-repay"
                                    type="number"
                                    min="0.000001"
                                    step="any"
                                    value={repayAmount}
                                    disabled={isFormDisabled}
                                    onChange={(event) => {
                                        setRepayAmount(event.target.value);
                                        setPreview(null);
                                        setMessage("");
                                    }}
                                    required
                                />
                                <span className="input-group-text">tUSDC</span>
                            </div>
                            <div className="form-text">
                                Maximum : {maximumRepay.toString()} (50 % de la dette).
                            </div>
                            <BalancePercentageButtons
                                asset={selectableRepayAsset}
                                disabled={isFormDisabled || selectableRepayUnits === 0n}
                                onSelect={(percentage) => {
                                    setRepayAmount(
                                        selectableRepayAsset.atPercentage(percentage).formatBalance(),
                                    );
                                    setPreview(null);
                                    setMessage("");
                                }}
                            />
                        </div>

                        {currentPreview && (
                            <div className="alert alert-secondary" role="status">
                                Garantie estimée :{" "}
                                {TETH_ASSET.withBalance(currentPreview.collateralSeized).toString()}
                                {" "}- Bonus estimé :{" "}
                                {formatUsdFromCents(currentPreview.bonusValue / 10n ** 16n)}
                            </div>
                        )}

                        {exceedsMaximum && (
                            <p className="alert alert-warning" role="alert">
                                Le montant dépasse 50 % de la dette.
                            </p>
                        )}
                        {exceedsBalance && (
                            <p className="alert alert-warning" role="alert">
                                Votre solde en tUSDC est insuffisant.
                            </p>
                        )}
                        {exceedsCollateral && (
                            <p className="alert alert-warning" role="alert">
                                La garantie à remettre dépasse la garantie disponible.
                            </p>
                        )}

                        <button
                            className="btn btn-primary w-100"
                            type="submit"
                            disabled={
                                isFormDisabled
                                || !currentPreview
                                || exceedsMaximum
                                || exceedsBalance
                                || exceedsCollateral
                            }
                        >
                            {isSending
                                ? "Transaction en cours..."
                                : isSyncingSession
                                    ? "Synchronisation..."
                                    : "Liquider"}
                        </button>

                        {message && (
                            <p className="alert alert-info mt-3 mb-0" role="status">
                                {message}
                            </p>
                        )}
                    </form>
                )}
            </div>
        </section>
    );
}
