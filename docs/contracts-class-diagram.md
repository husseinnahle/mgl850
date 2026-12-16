# Diagramme de l’implémentation des contrats

```mermaid
classDiagram
    direction TB

    class LendingPool {
        +IERC20 asset
        +IERC20 collateralToken
        +IERC721 rwaNft
        +PriceOracle oracle
        +InterestRateModel rateModel
        +uint256 totalShares
        +uint256 totalCash
        +uint256 totalScaledDebt
        +uint256 borrowIndex
        +deposit(amount) uint256
        +withdraw(amount) uint256
        +depositCollateral(amount)
        +withdrawCollateral(amount)
        +borrow(amount)
        +repay(amount) uint256
        +liquidate(borrower, repayAmount) uint256
    }

    class RWANFT {
        +address issuer
        +uint256 nextTokenId
        +mint(to, assetType, appraisedValue, documentHash) uint256
        +updateAppraisal(tokenId, newValue, documentHash)
        +getAsset(tokenId) Asset
        +appraisalOf(tokenId) tuple
        +tokensOf(holder) uint256[]
    }

    class Asset {
        +string assetType
        +uint256 appraisedValue
        +uint256 appraisedAt
        +bytes32 documentHash
    }

    class RwaPosition {
        +address owner
        +uint256 scaledDebt
    }

    class AccountPosition {
        +uint256 deposited
        +uint256 principal
        +uint256 collateral
        +uint256 debt
        +uint256 healthFactor
        +bool liquidatable
    }

    class PriceOracle {
        +IRwaAppraisal rwaNft
        +uint256 maxPriceAge
        +uint256 maxAppraisalAge
        +setPrice(token, price)
        +getPrice(token) uint256
        +getRwaValue(tokenId) tuple
    }

    class InterestRateModel {
        +uint256 baseRate
        +uint256 slope1
        +uint256 slope2
        +uint256 kink
        +uint256 reserveFactor
        +utilization(cash, borrows, reserves) uint256
        +borrowRate(u) uint256
        +supplyRate(u) uint256
    }

    class ProtocolService {
        <<TypeScript>>
        +getInstance() ProtocolService
        +getPortfolio(address) Portfolio
        +getMarketState() MarketState
        +deposit(amount, address) string
        +withdraw(amount, address) string
        +borrow(amount, address) string
        +repay(amount, address) string
        +liquidate(borrower, repayAmount, address) string
    }

    class NetworkConfigFactory {
        <<TypeScript>>
        +forChainId(chainId) NetworkConfig
        +forCurrentNetwork() NetworkConfig
    }

    RWANFT "1" *-- "*" Asset
    LendingPool "1" *-- "*" RwaPosition
    LendingPool "1" *-- "*" AccountPosition
    LendingPool --> PriceOracle
    LendingPool --> InterestRateModel
    PriceOracle --> RWANFT
    ProtocolService --> LendingPool
    ProtocolService --> NetworkConfigFactory
```
