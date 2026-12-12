import { useState } from 'react'
import { BorrowingPage } from './components/BorrowingPage'
import { DashboardPage } from './components/dashboard/DashboardPage'
import { FaucetPage } from './components/FaucetPage'
import { LendingPage } from './components/LendingPage'
import { LiquidationPage } from './components/LiquidationPage'
import { Navigation } from './components/Navigation'
import { pages, type PageId } from './models/pageConfig'
import { WalletControls } from './components/WalletControls'
import { useWallet } from './hooks/useWallet'

function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard')
  const wallet = useWallet()
  const activePage = pages.find((page) => page.id === currentPage)
  const session = wallet.session
  const selectedAccount = session?.selectedAccount
  return (
    <div className="min-vh-100 d-flex flex-column">
      <header className="navbar bg-body-tertiary border-bottom sticky-top py-3">
        <div className="container-fluid flex-wrap justify-content-between gap-3">
          <Navigation
            current={currentPage}
            onChange={setCurrentPage}
            isWalletConnected={Boolean(selectedAccount)}
          />
          <WalletControls
            accounts={session?.accounts ?? []}
            selectedAddress={session?.selectedAddress ?? ""}
            isConnecting={wallet.isConnecting}
            onSelectAccount={wallet.selectAccount}
            onConnect={wallet.connect}
            onDisconnect={wallet.revokeAccess}
          />
        </div>
      </header>

      <main className="container flex-grow-1 py-5">
        <h1 className="h2 mb-4">{activePage?.label}</h1>
        {wallet.error && (
          <p className="alert alert-danger" role="alert">
            {wallet.error}
          </p>
        )}
        {!session || !selectedAccount ? (
          <section className="card shadow-sm">
            <div className="card-body p-4">
              <p className="mb-0" role="note">
                Connectez MetaMask pour plus d'acces.
              </p>
            </div>
          </section>
        ) : (
          <>
            {currentPage === 'dashboard' && (
              <DashboardPage
                user={selectedAccount}
                marketState={session.marketState}
                isSyncingSession={wallet.isSyncingSession}
              />
            )}
            {currentPage === 'lend' && (
              <LendingPage
                key={session.selectedAddress}
                user={selectedAccount}
                poolState={session.marketState.pool}
                isSyncingSession={wallet.isSyncingSession}
                onSyncSession={wallet.syncSession}
              />
            )}
            {currentPage === 'borrow' && (
              <BorrowingPage
                key={session.selectedAddress}
                user={selectedAccount}
                availableLiquidity={session.marketState.pool.availableLiquidity}
                borrowRate={session.marketState.pool.borrowRate}
                isSyncingSession={wallet.isSyncingSession}
                onSyncSession={wallet.syncSession}
              />
            )}
            {currentPage === 'liquidate' && (
              <LiquidationPage
                key={session.selectedAddress}
                user={selectedAccount}
                borrowerPositions={session.marketState.borrowerPositions}
                isSyncingSession={wallet.isSyncingSession}
                onSyncSession={wallet.syncSession}
              />
            )}
            {currentPage === 'faucet' && (
              <FaucetPage
                user={selectedAccount}
                onSyncSession={wallet.syncSession}
              />
            )}
          </>
        )}
      </main>
    </div>
  )
}

export default App
