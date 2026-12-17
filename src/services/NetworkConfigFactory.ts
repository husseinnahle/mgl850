import localDeployment from "../../contracts/deployments/31337.json";
import sepoliaDeployment from "../../contracts/deployments/11155111.json";
import { getEthereumProvider } from "../utils/ethereumProvider";

export type NetworkConfig = typeof localDeployment & {
  chainName: string;
};

const networkConfigs = new Map<bigint, NetworkConfig>([
  [
    BigInt(localDeployment.chainId),
    { ...localDeployment, chainName: "Local" },
  ],
  [
    BigInt(sepoliaDeployment.chainId),
    { ...sepoliaDeployment, chainName: "Sepolia" },
  ],
]);
const sepoliaChainId = BigInt(sepoliaDeployment.chainId);
const sepoliaChainIdHex = `0x${sepoliaChainId.toString(16)}`;

export class NetworkConfigFactory {
  static forChainId(chainId: bigint): NetworkConfig {
    const config = networkConfigs.get(chainId);
    if (!config) {
      const supportedNetworks = [...networkConfigs.values()]
        .map(({ chainName }) => chainName)
        .join(", ");
      throw new Error(
        `Le réseau (chainId ${chainId}) n'est pas supporté. Utilisez l'un de ceux-ci : ${supportedNetworks}.`,
      );
    }
    return config;
  }

  static async forCurrentNetwork(): Promise<NetworkConfig> {
    const provider = getEthereumProvider();
    let { chainId } = await provider.getNetwork();
    if (!networkConfigs.has(chainId)) {
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: sepoliaChainIdHex }],
        });
      } catch (error) {
        const code = getProviderErrorCode(error);
        if (code === 4001) {
          throw new Error(
            "Changement de réseau refusé. Connectez-vous à Sepolia dans MetaMask pour continuer.",
          );
        }
        if (code === 4902) {
          throw new Error(
            "Sepolia n'est pas configuré dans MetaMask. Ajoutez ce réseau, puis réessayez.",
          );
        }
        throw error;
      }

      ({ chainId } = await provider.getNetwork());
      if (chainId !== sepoliaChainId) {
        throw new Error(
          "Impossible de basculer vers Sepolia. Vérifiez le réseau sélectionné dans MetaMask, puis réessayez.",
        );
      }
    }

    return this.forChainId(chainId);
  }
}

function getProviderErrorCode(error: unknown): number | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "number"
  ) {
    return error.code;
  }
  return undefined;
}
