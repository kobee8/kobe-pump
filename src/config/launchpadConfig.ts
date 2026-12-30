export const PROJECT_CONFIG = {
  name: "KOBE PUMP",
  chainId: 91342,
  chainIdHex: "0x164CE",
  chainName: "GIWA Sepolia",
  nativeCurrency: {
    name: "Ether",
    symbol: "ETH",
    decimals: 18,
  },
  rpcUrls: [import.meta.env.VITE_GIWA_RPC_URL || ""],
  blockExplorerUrls: [import.meta.env.VITE_GIWA_EXPLORER_URL || ""],
  preferredOwnerFeePercent: 1.5,
  sdkVersion: "0.4.4",
} as const;

export function resolveOwnerFee(
  preferredPercent: number,
  approvedPresets: number[]
) {
  const isSupported = approvedPresets.includes(preferredPercent);
  return {
    effectiveFeePercent: isSupported
      ? preferredPercent
      : approvedPresets[0] ?? 1.0,
    isPreferredSupported: isSupported,
    approvedPresets,
  };
}
