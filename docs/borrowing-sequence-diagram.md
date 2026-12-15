# Séquence d’emprunt contre une garantie tETH

Ce diagramme décrit le flux complet (happy path) déclenché lorsque l’utilisateur confirme un emprunt depuis la page d’emprunt.

```mermaid
sequenceDiagram
    autonumber
    actor Utilisateur
    participant Page as BorrowingPage
    participant Service as SepoliaProtocolService
    participant Pool as LendingPool
    participant tETH as tETH
    participant tUSDC as tUSDC
    participant Oracle as PriceOracle
    participant Taux as InterestRateModel

    Utilisateur->>Page: Emmprunter
    Page->>Page: Calculer la garantie requise

    Page->>Service: depositCollateral(montant, adresse)
    Service->>Service: assertSepolia()
    Service->>tETH: allowance(adresse, LendingPool)

    alt Autorisé
        Service->>tETH: approve(LendingPool, montant)
        tETH-->>Service: transaction d’approbation
    end

    Service->>Pool: depositCollateral(montant)
    Pool->>tETH: safeTransferFrom(adresse, pool, montant)
    tETH-->>Pool: transfert confirmé
    Pool-->>Service: transaction
    Service-->>Page: hash de la transaction

    Page->>Service: borrow(montant emprunté, adresse)
    Service->>Pool: borrow(montant)
    Pool->>Pool: _accrue()
    Pool->>Taux: utilization(cash, borrows, reserves)
    Taux-->>Pool: utilisation
    Pool->>Taux: borrowRate(utilisation)
    Taux-->>Pool: taux d’emprunt
    Pool->>Oracle: getPrice(collateralToken)
    Oracle-->>Pool: prix tETH
    Pool->>Oracle: getPrice(asset)
    Oracle-->>Pool: prix tUSDC

    alt Limite de garantie respectée
        Pool->>Pool: Mettre à jour la dette
        Pool->>tUSDC: safeTransfer(utilisateur, montant)
        tUSDC-->>Pool: transfert confirmé
        Pool-->>Service: transaction
        Service-->>Page: hash de la transaction
        Page-->>Utilisateur: Emprunt confirmé
    end

    Page->>Service: syncSession()
    Service-->>Page: session synchronisés
```
