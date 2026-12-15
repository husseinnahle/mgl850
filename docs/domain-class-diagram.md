# Diagramme de classes du modèle de domaine

```mermaid
classDiagram
    direction TB

    class Session {
        +accounts: User[]
        +selectedAddress: string
        +marketState: MarketState
        +selectedAccount: User
        +withSelectedAddress(address) Session
        +withSyncedData(address, portfolio, marketState) Session
    }

    class User {
        +address: string
        +portfolio: Portfolio
        +formatAddress() string
    }

    class Portfolio {
        +assets: Asset[]
        +accountPosition: AccountPosition
        +transactions: Transaction[]
        +findAssetBySymbol(symbol) Asset
    }

    class Asset {
        +symbol: TokenSymbol
        +balance: bigint
        +decimals: number
        +withBalance(balance) Asset
        +atPercentage(percentage) Asset
        +formatBalance() string
        +parseAmount(value) bigint
    }

    class Transaction {
        +id: string
        +label: TransactionLabel
        +userAddress: string
        +hash: string
        +status: TransactionStatus
        +formatHash() string
    }

    class ChainTransaction {
        +blockNumber: number
        +logIndex: number
        +details: string
    }

    class AccountPosition {
        <<type>>
        +deposited: bigint
        +principal: bigint
        +interestEarned: bigint
        +collateral: bigint
        +debt: bigint
        +collateralValue: bigint
        +debtValue: bigint
        +availableToBorrow: bigint
        +healthFactor: bigint
        +liquidationPrice: bigint
        +maxLiquidationRepay: bigint
        +liquidatable: boolean
    }

    class LendingPoolState {
        <<type>>
        +totalLiquidity: bigint
        +availableLiquidity: bigint
        +totalBorrows: bigint
        +totalReserves: bigint
        +utilization: bigint
        +borrowRate: bigint
        +supplyRate: bigint
        +assetPrice: bigint
        +collateralPrice: bigint
        +pricesValid: boolean
    }

    class BorrowerPosition {
        <<type>>
        +address: string
        +position: AccountPosition
    }

    class MarketState {
        <<type>>
        +pool: LendingPoolState
        +borrowerPositions: BorrowerPosition[]
    }

    Session "1" *-- "*" User
    Session "1" *-- "1" MarketState
    User "1" *-- "1" Portfolio
    Portfolio "1" *-- "2" Asset
    Portfolio "1" *-- "0..1" AccountPosition
    Portfolio "1" *-- "*" Transaction
    Transaction <|-- ChainTransaction
    MarketState "1" *-- "*" BorrowerPosition
    MarketState "1" *-- "1" LendingPoolState
    BorrowerPosition "1" *-- "1" AccountPosition
```
