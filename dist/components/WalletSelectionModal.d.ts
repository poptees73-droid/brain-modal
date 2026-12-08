import React from 'react';
import { WalletType, WalletConnectModalProps } from '../types';
type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error';
interface WalletSelectionModalProps extends WalletConnectModalProps {
    userId?: string;
    installedWalletTypes?: WalletType[];
    onRainbowConnect?: () => void;
    onWalletConnect?: () => void;
    connectionStatus?: ConnectionStatus;
    connectionError?: string;
    onCancelConnection?: () => void;
}
declare const WalletSelectionModal: React.FC<WalletSelectionModalProps>;
export default WalletSelectionModal;
//# sourceMappingURL=WalletSelectionModal.d.ts.map