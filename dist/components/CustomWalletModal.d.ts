import React from 'react';
import { CustomWalletModalProps } from '../types';
import { ConnectionWallet, WalletConnected, WalletConnector } from './walletPresentation';
interface ConnectionModalProps extends Omit<CustomWalletModalProps, 'wallet'> {
    wallet: ConnectionWallet;
    connector?: WalletConnector;
    onConnected?: WalletConnected;
    onBack?: () => void;
    embedded?: boolean;
}
export declare function requestWalletConnection(wallet: ConnectionWallet, connector?: WalletConnector): Promise<readonly string[]>;
interface ConnectionScreenProps extends ConnectionModalProps {
    initialRequest?: Promise<readonly string[]>;
}
declare const CustomWalletModal: React.FC<ConnectionScreenProps>;
export default CustomWalletModal;
//# sourceMappingURL=CustomWalletModal.d.ts.map