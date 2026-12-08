import React from 'react';
import { WalletType, WalletConnectModalProps } from '../types';
interface WalletSelectionModalProps extends WalletConnectModalProps {
    userId?: string;
    installedWalletTypes?: WalletType[];
    onRainbowConnect?: () => void;
    onWalletConnect?: () => void;
}
declare const WalletSelectionModal: React.FC<WalletSelectionModalProps>;
export default WalletSelectionModal;
//# sourceMappingURL=WalletSelectionModal.d.ts.map