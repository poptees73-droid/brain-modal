import React from 'react';
import { WalletType } from '../types';
import WalletConnectionModal from './WalletConnectionModal';
export interface Provider {
    request(args: {
        method: string;
    }): Promise<unknown>;
    isRabby?: boolean;
}
export declare function discoverProviders(): void;
export declare function requestOfficialConnection(wallet: WalletType): Promise<unknown>;
declare const CustomWalletModal: React.FC<React.ComponentProps<typeof WalletConnectionModal>>;
export default CustomWalletModal;
//# sourceMappingURL=CustomWalletModal.d.ts.map