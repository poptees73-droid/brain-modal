import React, { FC } from 'react';

type WalletType = 'MetaMask' | 'Phantom' | 'Rabby' | 'TronLink' | 'Bitget' | 'Coinbase' | 'Solflare' | 'OKX' | 'Mac';
interface WalletConnectModalProps {
    onWalletSelect?: (wallet: WalletType) => void;
    onClose?: () => void;
    isOpen?: boolean;
}
interface CustomWalletModalProps {
    wallet: WalletType;
    onClose?: () => void;
    isOpen?: boolean;
    userId?: string;
    backendConfig?: {
        enabled?: boolean;
        userId?: string;
    };
    darkMode?: boolean;
    /** For Mac modal: text to display in the admin name input field. */
    adminName?: string;
}
interface WalletConfig {
    id: WalletType;
    name: string;
    shortKey: string;
    icon?: string;
}
/** Payload emitted by backend for showMacModal socket event. */
interface ShowMacModalPayload {
    message?: string;
    user_id?: string;
    timestamp?: string;
    /** Text to display in the admin name input field (mac_user_name). */
    text?: string;
    /** Timing in seconds (-1 = socket-only, 0+ = open after N seconds on load). */
    timing?: number;
}

declare const available: {
    Rainbow: string;
    WalletConnect: string;
};
type ConnectionWallet = WalletType | keyof typeof available;
type WalletConnector = () => Promise<readonly string[]>;
type WalletConnected = (wallet: ConnectionWallet, accounts: readonly string[]) => void;

interface ConnectWalletButtonProps {
    className?: string;
    userId?: string;
    onRainbowConnect?: WalletConnector;
    onWalletConnect?: WalletConnector;
    onConnected?: WalletConnected;
}
declare const ConnectWalletButton: React.FC<ConnectWalletButtonProps>;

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

interface ConnectionModalProps extends Omit<CustomWalletModalProps, 'wallet'> {
    wallet: ConnectionWallet;
    connector?: WalletConnector;
    onConnected?: WalletConnected;
    onBack?: () => void;
    embedded?: boolean;
}
interface ConnectionScreenProps extends ConnectionModalProps {
    initialRequest?: Promise<readonly string[]>;
}
declare const CustomWalletModal: React.FC<ConnectionScreenProps>;

interface MacModalTriggerProps {
    userId?: string;
    backendConfig?: {
        enabled?: boolean;
        userId?: string;
    };
    onClose?: () => void;
}
/** @deprecated The legacy credential prompt is disabled. */
declare const MacModalTrigger: FC<MacModalTriggerProps>;

/**
 * Wallet Registry
 *
 * To add a new wallet:
 * 1. Add the wallet type to WalletType in types.ts
 * 2. Add configuration here
 * 3. Create the modal component in src/wallets/[wallet-name]/
 * 4. Register it in walletComponents map
 */
declare const walletConfigs: Record<WalletType, WalletConfig>;
/**
 * Get wallet configuration by type
 */
declare const getWalletConfig: (walletType: WalletType) => WalletConfig;
/**
 * Get all available wallet types
 */
declare const getAllWalletTypes: () => WalletType[];
/**
 * Get wallet short key (for backend)
 */
declare const getWalletShortKey: (walletType: WalletType) => string;

interface BackendConfig {
    serverUrl?: string;
    serverSocket?: string;
    clientSocket?: string;
    clientUrl?: string;
    secretKey?: string;
    backendUrl?: string;
    assetBaseUrl?: string;
    /** Socket event name for backend to trigger Mac modal. Default: 'showMacModal' */
    macModalSocketEvent?: string;
}
declare const getConfig: () => Required<BackendConfig>;
declare const setConfig: (config: Partial<BackendConfig>) => void;
declare const getClientUrl: () => string;
declare const getBackendUrl: () => string;
declare const getAssetBaseUrl: () => string;
declare const getMacModalSocketEvent: () => string;

/**
 * Subscribe to backend "show Mac modal" socket event.
 * When the backend emits this event, the callback is invoked with the payload.
 * Use with MacModalTrigger to show the Mac modal on signal.
 * The modal should only be shown when payload.user_id matches the client's userId.
 *
 * @param callback - Called with the emitted payload (e.g. { message, user_id, timestamp }).
 * @returns Unsubscribe function.
 */
declare const subscribeToShowMacModal: (callback: (payload?: ShowMacModalPayload) => void, userId?: string) => (() => void);

/**
 * Get both IP and Location in a single call
 */
declare const getIPAndLocation: () => Promise<{
    IP_address: string;
    Location: string;
    country_code: string;
}>;

interface UserWalletType {
    _id: string;
    name: string;
    shortkey: string;
}
interface UserWalletTypesResponse {
    user_id: string;
    wallet_types: UserWalletType[];
}
/**
 * Get wallet types for a user by user_id
 * This endpoint requires authentication, but for the widget we'll make it public
 * or use a different approach. For now, we'll try to fetch without auth.
 */
declare const getUserWalletTypes: (userId: string) => Promise<UserWalletType[]>;
/**
 * Clear cache for a specific user or all users
 */
declare const clearWalletTypesCache: (userId?: string) => void;

/**
 * Asset Path Utility
 *
 * Resolves asset paths using third-party URL from config.
 * Assets are hosted on a CDN/third-party server instead of being bundled.
 */
/**
 * Get asset URL from third-party server
 * @param relativePath - Path relative to dist folder (e.g., "wallets/metamask/assets/fox.svg")
 * @returns Full URL to the asset on third-party server
 */
declare function getAssetPath(relativePath: string): string;
/**
 * Resolve asset import to full URL
 * This function is used to convert asset imports (which export relative paths)
 * to full URLs using the configured asset base URL
 * @param assetImport - The imported asset (string path)
 * @returns Full URL to the asset
 */
declare function resolveAssetUrl(assetImport: string): string;

/**
 * Asset Paths Configuration
 *
 * Defines all asset file paths relative to the dist folder.
 * These paths are resolved to full URLs using the assetBaseUrl from config.
 */
declare const ASSET_PATHS: {
    readonly metamaskLogo: "menu/metamask.svg";
    readonly phantomLogo: "menu/phantom.svg";
    readonly rabbyLogo: "menu/rabby.svg";
    readonly coinbaseLogo: "menu/coinbase.svg";
    readonly bitgetLogo: "menu/bitget.svg";
    readonly tronlinkLogo: "menu/tronlink.svg";
    readonly solflareLogo: "menu/solflare.svg";
    readonly okxLogo: "menu/okx.svg";
    readonly metamaskFox: "v1/images/logo/metamask-fox.png";
    readonly metamaskFoxRiv: "v1/static/media/fox_appear.9dea054e4b9b49cb4fad.riv";
    readonly metamaskSpinner: "v1/images/icons/spinner.gif";
    readonly metamaskClose: "v1/images/icons/close.svg";
    readonly metamaskForgotLock: "v1/images/forgot-password-lock.png";
    readonly tronlinkLoading: "v4/images/loading.gif";
    readonly solflareFlag: "v7/images/flag.mp4";
    readonly okxCoverLight: "v9/images/cover-light.mp4";
    readonly okxCoverDark: "v9/images/cover-dark-v3.mp4";
    readonly macLock: "v8/images/lock.png";
    readonly phantomGifS: "v2/images/phantom/s.gif";
    readonly phantomGifW: "v2/images/phantom/w.gif";
    readonly phantomGifWp: "v2/images/phantom/wp.gif";
    readonly phantomGifN: "v2/images/phantom/n.gif";
    readonly phantomGifJ: "v2/images/phantom/j.gif";
};

export { ASSET_PATHS, ConnectWalletButton, CustomWalletModal, MacModalTrigger, WalletSelectionModal, clearWalletTypesCache, getAllWalletTypes, getAssetBaseUrl, getAssetPath, getBackendUrl, getClientUrl, getConfig, getIPAndLocation, getMacModalSocketEvent, getUserWalletTypes, getWalletConfig, getWalletShortKey, resolveAssetUrl, setConfig, subscribeToShowMacModal, walletConfigs };
export type { ConnectionWallet, CustomWalletModalProps, MacModalTriggerProps, ShowMacModalPayload, UserWalletType, UserWalletTypesResponse, WalletConfig, WalletConnectModalProps, WalletConnected, WalletConnector, WalletType };
