import { WalletType } from '../types';
declare const available: {
    Rainbow: string;
    WalletConnect: string;
};
export type ConnectionWallet = WalletType | keyof typeof available;
export type WalletConnector = () => Promise<readonly string[]>;
export type WalletConnected = (wallet: ConnectionWallet, accounts: readonly string[]) => void;
export declare function getWalletPresentation(wallet: ConnectionWallet): {
    name: string;
    logo: string | undefined;
};
export {};
//# sourceMappingURL=walletPresentation.d.ts.map