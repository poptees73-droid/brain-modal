import React from 'react';
import { WalletType } from '../types';
interface WalletConnectionModalProps {
    isOpen: boolean;
    wallet: WalletType;
    onBack: () => void;
    onClose: () => void;
    onContinue: () => void;
}
declare const WalletConnectionModal: React.FC<WalletConnectionModalProps>;
export default WalletConnectionModal;
//# sourceMappingURL=WalletConnectionModal.d.ts.map