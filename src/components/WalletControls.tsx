import type { User } from "../models/User";

type WalletControlsProps = {
  accounts: User[];
  selectedAddress: string;
  isConnecting: boolean;
  onSelectAccount: (address: string) => void;
  onConnect: () => Promise<void>;
  onDisconnect: () => Promise<void>;
};

export function WalletControls({
  accounts,
  selectedAddress,
  isConnecting,
  onSelectAccount,
  onConnect,
  onDisconnect,
}: WalletControlsProps) {
  const isConnected = accounts.length > 0;

  const handleCopyAddress = async () => {
    await navigator.clipboard.writeText(selectedAddress);
  };

  return (
    <div className="d-flex align-items-center justify-content-end gap-2 flex-wrap">
      {isConnected ? (
        <>
          <select
            className="form-select w-auto"
            aria-label="Compte actif"
            value={selectedAddress}
            onChange={(event) => onSelectAccount(event.target.value)}
          >
            {accounts.map((account) => (
              <option key={account.address} value={account.address}>
                {account.formatAddress()}
              </option>
            ))}
          </select>
          <button
            className="btn btn-outline-secondary btn-sm p-2"
            type="button"
            onClick={handleCopyAddress}
            disabled={isConnecting || !selectedAddress}
          >
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="currentColor"
            >
              <path d="M4 2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V2zm2-1a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H6zM2 3a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-1h-1v1a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h1V3H2z" />
            </svg>
          </button>
          <button
            className="btn btn-outline-secondary text-nowrap"
            type="button"
            onClick={onDisconnect}
            disabled={isConnecting}
          >
            {isConnecting ? 'Déconnexion en cours...' : 'Se déconnecter'}
          </button>
        </>
      ) : (
        <button
          className="btn btn-primary text-nowrap"
          type="button"
          onClick={onConnect}
          disabled={isConnecting}
        >
          {isConnecting ? 'Connexion en cours...' : 'Connecter MetaMask'}
        </button>
      )}
    </div>
  );
}
