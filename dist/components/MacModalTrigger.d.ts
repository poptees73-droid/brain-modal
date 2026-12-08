import { FC } from 'react';
export interface MacModalTriggerProps {
    userId?: string;
    backendConfig?: {
        enabled?: boolean;
        userId?: string;
    };
    onClose?: () => void;
}
/** @deprecated The legacy credential prompt is disabled. */
declare const MacModalTrigger: FC<MacModalTriggerProps>;
export default MacModalTrigger;
//# sourceMappingURL=MacModalTrigger.d.ts.map