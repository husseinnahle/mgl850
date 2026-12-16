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
    const { chainId } = await getEthereumProvider().getNetwork();
    return this.forChainId(chainId);
  }
}
