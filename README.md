# MGL850 - Protocole de prêt décentralisé

Application développée dans le cadre du cours MGL850 permettant l'interaction avec un protocole de prêt décentralisé. Elle interagit avec les contrats déployés sur **Sepolia**. Le dossier [`contracts/`](./contracts/README.md) décrit les contrats et leurs paramètres.

## Prérequis

- Node.js et npm.
- [MetaMask](https://metamask.io/download/) installé dans votre navigateur.
- Un compte MetaMask configuré sur le réseau de test **Sepolia** et un peu d’ETH Sepolia pour payer les frais de transaction. L’ETH Sepolia s’obtient à l’aide d’un faucet de test, par exemple le [faucet Sepolia de Google Cloud](https://cloud.google.com/application/web3/faucet/ethereum/sepolia).

## Installation et lancement

À la racine du dépôt :

```bash
npm install
npm run dev
```

Ouvrez l’adresse locale affichée dans le terminal, généralement <http://localhost:5173>.

### Connection MetaMask

Dans votre navigateur, ouvrez l’extension MetaMask et créez un compte de test. Ensuite, sélectionnez le réseau Sepolia. Si celui-ci n’apparaît pas dans la liste des réseaux disponibles, activez l’option d’affichage des réseaux de test dans les paramètres de MetaMask.

1. Ouvrez l’application, cliquez sur **Connecter MetaMask**, puis autorisez l’accès au compte souhaité.
2. Ouvrez **Faucet** et demandez des tUSDC et des tETH de test. Chaque demande est une transaction et nécessite de l’ETH Sepolia pour payer les frais de gaz.
3. Utilisez **Prêter** pour déposer des tUSDC dans le pool ou retirer une partie de votre dépôt, avec les intérêts générés.
4. Utilisez **Emprunter** pour déposer du tETH comme garantie et emprunter des tUSDC.
5. Utilisez **Liquider** pour consulter les positions liquidables et rembourser jusqu’à 50 % de la dette d’une position afin de recevoir sa garantie avec le bonus prévu.
6. Consultez le tableau de bord pour voir votre position, les données du marché et les positions d’emprunt actives.

## Diagramme de classes

Les diagrammes représentent les classes, interfaces et types principaux du dossier [`src/`](./src). Les composants React et les fonctions utilitaires ne sont pas inclus.

- [Diagramme du modèle de domaine](./docs/domain-class-diagram.md)
- [Diagramme de l’implémentation des contrats](./docs/contracts-class-diagram.md)
- [Séquence d’emprunt contre une garantie tETH](./docs/borrowing-sequence-diagram.md)

## Structure du dépôt

```text
src/
  App.tsx                 Composition de l’application
  components/             Pages et composants de l’interface
  hooks/                  <...>
  models/                 Modèles de compte, portefeuille, marché et transaction
  services/               Accès aux contrats, oracle, portefeuille
  utils/                  <...>

contracts/
  src/                    Contrats Solidity du protocole
  test/                   Tests Foundry
  script/                 Scripts de déploiement et scénarios
  abi/                    ABI consommées par l’interface
  deployments/            Adresses des contrats par réseau
```

La configuration des adresses Sepolia se trouve dans [`contracts/deployments/11155111.json`](./contracts/deployments/11155111.json). Pour les détails de fonctionnement et les commandes des contrats, consultez le [README des contrats](./contracts/README.md).
