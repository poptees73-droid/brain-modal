import { WalletType } from '../types';
export declare function watchWalletProviders(refresh: () => void): () => void;
export interface WalletDetectionResult {
    isInstalled: boolean;
    walletName: string;
}
export declare function checkWalletInstalled(wallet: string): WalletDetectionResult;
export declare const isMetaMaskInstalled: () => boolean;
export declare const isPhantomInstalled: () => boolean;
export declare const isRabbyInstalled: () => boolean;
export declare const isTronLinkInstalled: () => boolean;
export declare const isBitgetInstalled: () => boolean;
export declare const isCoinbaseWalletInstalled: () => boolean;
export declare const isSolflareInstalled: () => boolean;
export declare const isOKXInstalled: () => boolean;
export declare function connectInstalledWallet(wallet: WalletType): Promise<string[]>;
//# sourceMappingURL=walletDetection.d.ts.map