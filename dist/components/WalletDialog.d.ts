import React from 'react';
interface WalletDialogProps {
    onClose?: () => void;
    onBack?: () => void;
    connecting?: boolean;
    children: React.ReactNode;
}
export declare function WalletDialog({ onClose, onBack, connecting, children }: WalletDialogProps): React.JSX.Element;
export {};
//# sourceMappingURL=WalletDialog.d.ts.map