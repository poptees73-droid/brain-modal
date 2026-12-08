import React from 'react';
import { WalletType, WalletConnectModalProps } from '../types';
interface WalletSelectionModalProps extends WalletConnectModalProps {
    userId?: string;
    installedWalletTypes?: WalletType[];
    onRainbowConnect?: () => void;
    onWalletConnect?: () => void;
    connectionStatus?: 'idle' | 'connecting' | 'connected' | 'error';
    connectionError?: string;
    onCancelConnection?: () => void;
    embedded?: boolean;
}
declare const WalletSelectionModal: React.FC<WalletSelectionModalProps>;
export default WalletSelectionModal;
//# sourceMappingURL=WalletSelectionModal.d.ts.map