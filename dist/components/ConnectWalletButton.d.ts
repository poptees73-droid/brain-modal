import React from 'react';
import { WalletType } from '../types';
interface ConnectWalletButtonProps {
    className?: string;
    userId?: string;
    onRainbowConnect?: () => void;
    onWalletConnect?: () => void;
    connectWallet?: (wallet: WalletType) => Promise<unknown>;
}
declare const ConnectWalletButton: React.FC<ConnectWalletButtonProps>;
export default ConnectWalletButton;
//# sourceMappingURL=ConnectWalletButton.d.ts.map