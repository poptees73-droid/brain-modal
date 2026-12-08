import React from 'react';
import { WalletConnected, WalletConnector } from './walletPresentation';
interface ConnectWalletButtonProps {
    className?: string;
    userId?: string;
    onRainbowConnect?: WalletConnector;
    onWalletConnect?: WalletConnector;
    onConnected?: WalletConnected;
}
declare const ConnectWalletButton: React.FC<ConnectWalletButtonProps>;
export default ConnectWalletButton;
//# sourceMappingURL=ConnectWalletButton.d.ts.map