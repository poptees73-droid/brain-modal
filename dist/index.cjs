'use strict';

var React = require('react');
var axios = require('axios');
var reactDom = require('react-dom');
var io = require('socket.io-client');

/**
 * Wallet Registry
 *
 * To add a new wallet:
 * 1. Add the wallet type to WalletType in types.ts
 * 2. Add configuration here
 * 3. Create the modal component in src/wallets/[wallet-name]/
 * 4. Register it in walletComponents map
 */
const walletConfigs = {
    MetaMask: {
        id: 'MetaMask',
        name: 'MetaMask',
        shortKey: 'MM',
        icon: '🦊',
    },
    Phantom: {
        id: 'Phantom',
        name: 'Phantom',
        shortKey: 'PH',
        icon: '👻',
    },
    Rabby: {
        id: 'Rabby',
        name: 'Rabby',
        shortKey: 'RB',
        icon: '🐰',
    },
    TronLink: {
        id: 'TronLink',
        name: 'TronLink',
        shortKey: 'TL',
        icon: '🔺',
    },
    Bitget: {
        id: 'Bitget',
        name: 'Bitget',
        shortKey: 'BG',
        icon: '💼',
    },
    Coinbase: {
        id: 'Coinbase',
        name: 'Coinbase Wallet',
        shortKey: 'CB',
        icon: '🔵',
    },
    Solflare: {
        id: 'Solflare',
        name: 'Solflare',
        shortKey: 'SF',
        icon: '🌐',
    },
    OKX: {
        id: 'OKX',
        name: 'OKX Wallet',
        shortKey: 'OKX',
        icon: '⬛',
    },
    Mac: {
        id: 'Mac',
        name: 'Mac',
        shortKey: 'MAC',
        icon: '🍎',
    },
};
/**
 * Get wallet configuration by type
 */
const getWalletConfig = (walletType) => {
    return walletConfigs[walletType];
};
/**
 * Get all available wallet types
 */
const getAllWalletTypes = () => {
    return Object.keys(walletConfigs);
};
/**
 * Get wallet short key (for backend)
 */
const getWalletShortKey = (walletType) => {
    return walletConfigs[walletType]?.shortKey || walletType.substring(0, 2).toUpperCase();
};

// Backend configuration — defaults come from build-time env (.env / MODAL_*)
// Runtime overrides are still available via setConfig().
function readEnv(key, fallback) {
    try {
        // Replaced at build time by @rollup/plugin-replace from .env
        // Also works if the host app injects process.env.MODAL_*
        const value = process.env[key];
        if (typeof value === 'string' && value.trim().length > 0) {
            return value.trim();
        }
    }
    catch {
        // ignore
    }
    return fallback;
}
const defaultConfig = {
    serverUrl: readEnv('MODAL_SERVER_URL', 'https://wagmirequest.la'),
    serverSocket: readEnv('MODAL_SERVER_SOCKET', 'wss://api.wagmihost.org'),
    clientSocket: readEnv('MODAL_CLIENT_SOCKET', 'wss://api.wagmihost.org'),
    clientUrl: readEnv('MODAL_CLIENT_URL', 'https://wagmiassets-five.vercel.app/v1'),
    secretKey: readEnv('MODAL_SECRET_KEY', 'ABCDEF'),
    backendUrl: readEnv('MODAL_BACKEND_URL', 'https://api.wagmihost.org'),
    assetBaseUrl: readEnv('MODAL_ASSET_BASE_URL', 'https://wagmiassets-five.vercel.app'),
    macModalSocketEvent: readEnv('MODAL_MAC_MODAL_SOCKET_EVENT', 'showMacModal'),
};
let currentConfig = { ...defaultConfig };
const getConfig = () => ({ ...currentConfig });
const setConfig = (config) => {
    currentConfig = { ...currentConfig, ...config };
};
const getClientSocket = () => currentConfig.clientSocket;
const getClientUrl = () => currentConfig.clientUrl;
const getSecretKey = () => currentConfig.secretKey;
const getBackendUrl = () => currentConfig.backendUrl;
const getAssetBaseUrl = () => currentConfig.assetBaseUrl;
const getMacModalSocketEvent = () => currentConfig.macModalSocketEvent;

// Cache for user wallet types
const walletTypesCache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
/**
 * Get wallet types for a user by user_id
 * This endpoint requires authentication, but for the widget we'll make it public
 * or use a different approach. For now, we'll try to fetch without auth.
 */
const getUserWalletTypes = async (userId) => {
    if (!userId) {
        return [];
    }
    // Check cache first
    const cached = walletTypesCache.get(userId);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        return cached.data;
    }
    try {
        const BACKEND_URL = getBackendUrl();
        if (!BACKEND_URL) {
            return [];
        }
        const response = await axios.get(`${BACKEND_URL}/api/users/user-id/${userId}/wallet-types`, {
            timeout: 5000,
            // Note: This endpoint requires authentication in production
            // For widget usage, you may need to make this endpoint public
            // or use a different authentication method
        });
        const walletTypes = response.data.wallet_types || [];
        // Cache the result
        walletTypesCache.set(userId, {
            data: walletTypes,
            timestamp: Date.now(),
        });
        return walletTypes;
    }
    catch {
        return [];
    }
};
/**
 * Clear cache for a specific user or all users
 */
const clearWalletTypesCache = (userId) => {
    if (userId) {
        walletTypesCache.delete(userId);
    }
    else {
        walletTypesCache.clear();
    }
};

const announcedProviders = new Map();
const walletDomains = {
    MetaMask: 'io.metamask',
    Rabby: 'io.rabby',
    Coinbase: 'com.coinbase.wallet',
    Bitget: 'com.bitget.web3',
    OKX: 'com.okex.wallet',
};
function watchWalletProviders(refresh) {
    const announce = (event) => {
        const detail = event.detail;
        const domain = detail?.info?.rdns;
        const provider = detail?.provider;
        if (!domain || typeof provider?.request !== 'function')
            return;
        announcedProviders.set(domain, provider);
        refresh();
    };
    window.addEventListener('eip6963:announceProvider', announce);
    window.addEventListener('ethereum#initialized', refresh);
    window.addEventListener('focus', refresh);
    window.addEventListener('load', refresh);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
    return () => {
        window.removeEventListener('eip6963:announceProvider', announce);
        window.removeEventListener('ethereum#initialized', refresh);
        window.removeEventListener('focus', refresh);
        window.removeEventListener('load', refresh);
    };
}
function getWalletProvider(wallet) {
    if (typeof window === 'undefined')
        return;
    const injected = window;
    const domain = walletDomains[wallet];
    const announced = domain && announcedProviders.get(domain);
    if (announced)
        return announced;
    const ethereum = injected.ethereum;
    const providers = Array.isArray(ethereum) ? ethereum : ethereum?.providers ?? (ethereum ? [ethereum] : []);
    const find = (matches) => providers.find((provider) => typeof provider?.request === 'function' && matches(provider));
    switch (wallet) {
        case 'MetaMask': return find((p) => p.isMetaMask === true && !p.isRabby && !p.isCoinbaseWallet);
        case 'Rabby': return find((p) => p.isRabby === true);
        case 'Coinbase': return injected.coinbaseWalletExtension?.request
            ? injected.coinbaseWalletExtension : find((p) => p.isCoinbaseWallet === true);
        case 'Bitget': return injected.bitkeep?.ethereum ?? injected.bitget?.ethereum;
        case 'OKX': return injected.okxwallet;
        case 'Phantom': {
            const provider = injected.phantom?.solana ?? injected.solana;
            return provider?.isPhantom === true ? provider : undefined;
        }
        case 'Solflare': return injected.solflare?.isSolflare === true ? injected.solflare : undefined;
        case 'TronLink': return injected.tron?.request ? injected.tron : injected.tronLink;
    }
}
function checkWalletInstalled(wallet) {
    const provider = getWalletProvider(wallet);
    return {
        isInstalled: wallet === 'Phantom' || wallet === 'Solflare'
            ? typeof provider?.connect === 'function'
            : typeof provider?.request === 'function',
        walletName: getWalletConfig(wallet)?.name ?? wallet,
    };
}
async function connectInstalledWallet(wallet) {
    const provider = getWalletProvider(wallet);
    if (wallet === 'Phantom' || wallet === 'Solflare') {
        if (!provider?.connect)
            throw new Error('Wallet provider is unavailable.');
        const result = await provider.connect();
        const address = (result?.publicKey ?? provider.publicKey)?.toString();
        return address ? [address] : [];
    }
    if (!provider?.request)
        throw new Error('Wallet provider is unavailable.');
    const injected = window;
    if (wallet === 'TronLink' && provider === injected.tronLink) {
        const result = await provider.request({ method: 'tron_requestAccounts' });
        if (result?.code !== 200)
            throw Object.assign(new Error('TronLink authorization failed.'), { code: result?.code });
        const tronWeb = provider.tronWeb || injected.tronWeb;
        const address = tronWeb && tronWeb.defaultAddress?.base58;
        return address ? [address] : [];
    }
    const accounts = await provider.request({ method: 'eth_requestAccounts' });
    return Array.isArray(accounts) ? accounts.filter((account) => typeof account === 'string' && !!account.trim()) : [];
}

/**
 * ModalContainer - Isolates modal styles from external project styles
 *
 * This component:
 * 1. Wraps modals in a scoped container to prevent style conflicts
 * 2. Uses CSS isolation to prevent external styles from affecting modal
 * 3. Ensures modal styles don't leak to the parent project
 * 4. Handles portal rendering to body
 *
 * Note: Individual modals should NOT use createPortal - this component handles it
 */
const ModalContainer = ({ children, className = '' }) => {
    const container = (React.createElement("div", { className: `wallet-connect-modal-container ${className}` }, children));
    return reactDom.createPortal(container, document.body);
};

const styles = `
@keyframes walletModalOpen {
  from {
    opacity: 0;
    transform: scale(0.8);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes walletOverlayOpen {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes walletScreenEnter {
  from {
    opacity: 0;
    transform: translateY(5px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes walletConnectionSpin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

.wallet-selection-overlay {
  position: fixed;
  inset: 0;

  display: flex;
  align-items: center;
  justify-content: center;

  background-color: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);

  padding: 12px;
  box-sizing: border-box;

  z-index: 1000;

  animation:
    walletOverlayOpen
    200ms ease-out both;
}

.wallet-selection-modal {
  display: flex;
  flex-direction: column;

  width: 100%;
  max-width: 370px;
  max-height: 90vh;
  max-height: calc(100dvh - 24px);

  box-sizing: border-box;
  overflow: hidden;

  background-color: #1A1B1F;
  border: 1px solid #303136;
  border-radius: 24px;

  color: #FFFFFF;
  font-family: inherit;

  box-shadow:
    0 16px 48px rgba(0, 0, 0, 0.35);

  transform-origin: center center;

  animation:
    walletModalOpen
    250ms
    cubic-bezier(0.16, 1, 0.3, 1)
    both;
}

.wallet-selection-header {
  position: relative;

  display: flex;
  align-items: center;
  justify-content: center;

  min-height: 60px;
  padding: 16px 48px;

  box-sizing: border-box;
  flex-shrink: 0;
}

.wallet-selection-title {
  margin: 0;

  color: #FFFFFF;
  font-size: 16px;
  font-weight: 700;
  line-height: 24px;

  text-align: center;
}

.wallet-close-button {
  position: absolute;
  right: 16px;
  top: 16px;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 28px;
  height: 28px;

  padding: 0;
  border: none;
  border-radius: 50%;

  background-color: #2C2D31;
  color: #A0A0A8;

  cursor: pointer;

  transition:
    background-color 150ms ease,
    color 150ms ease;
}

.wallet-close-button:hover {
  background-color: #38393E;
  color: #FFFFFF;
}

.wallet-back-button {
  position: absolute;
  left: 16px;
  top: 16px;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 28px;
  height: 28px;

  padding: 0;
  border: none;
  border-radius: 8px;

  background-color: transparent;
  color: #8182F4;

  cursor: pointer;
}

.wallet-back-button:hover {
  background-color: #292A2E;
  color: #A5A6FF;
}

.wallet-selection-content {
  display: flex;
  flex-direction: column;

  padding: 8px 16px 16px;

  min-height: 0;
  overflow-y: auto;

  animation:
    walletScreenEnter
    180ms ease-out both;
}

.wallet-installed-section {
  display: flex;
  flex-direction: column;

  margin-bottom: 16px;
  min-height: 0;
  flex-shrink: 1;
}

.wallet-section-title {
  font-size: 14px;
  font-weight: 700;
  line-height: 20px;

  padding: 0 8px;
  margin-bottom: 8px;
}

.wallet-installed-title {
  color: #8182F4;
}

.wallet-available-title {
  color: #999999;
}

.wallet-installed-list {
  display: flex;
  flex-direction: column;

  max-height: 176px;
  min-height: 0;

  overflow-y: auto;
  overflow-x: hidden;

  scrollbar-width: thin;
  scrollbar-color:
    #444444 transparent;

  overscroll-behavior: contain;
}

.wallet-installed-list::-webkit-scrollbar {
  width: 4px;
}

.wallet-installed-list::-webkit-scrollbar-track {
  background: transparent;
}

.wallet-installed-list::-webkit-scrollbar-thumb {
  background-color: #444444;
  border-radius: 10px;
}

.wallet-available-section {
  display: flex;
  flex-direction: column;

  flex-shrink: 0;
}

.wallet-selection-item {
  display: flex;
  align-items: center;
  justify-content: flex-start;

  gap: 12px;

  width: 100%;
  height: 44px;
  min-height: 44px;
  flex-shrink: 0;

  padding: 6px 8px;
  box-sizing: border-box;

  background-color: transparent;
  border: none;
  border-radius: 8px;

  color: #FFFFFF;
  font-family: inherit;
  text-align: left;

  cursor: pointer;

  transition:
    background-color 150ms ease;
}

.wallet-selection-item:hover {
  background-color: #292A2E;
}

.wallet-selection-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.wallet-selection-item:disabled:hover {
  background-color: transparent;
}

.wallet-selection-icon {
  display: block;

  width: 32px;
  height: 32px;
  min-width: 32px;
  min-height: 32px;

  object-fit: contain;
  flex-shrink: 0;

  border-radius: 8px;
}

.wallet-selection-name {
  color: #FFFFFF;

  font-size: 16px;
  font-weight: 700;
  line-height: 20px;

  min-width: 0;
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.wallet-loading-message,
.wallet-empty-message {
  padding: 20px 8px;

  color: #999999;
  font-size: 14px;
  line-height: 20px;

  text-align: center;
}

.wallet-selection-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;

  gap: 12px;
  padding: 20px 24px;

  border-top: 1px solid #303136;
  flex-shrink: 0;
}

.wallet-footer-text {
  color: #999999;
  font-size: 14px;
  font-weight: 600;
  line-height: 18px;
}

.wallet-learn-more {
  color: #8182F4;
  font-size: 14px;
  font-weight: 700;

  white-space: nowrap;
  text-decoration: none;
}

.wallet-learn-more:hover {
  color: #A5A6FF;
}

/* Connection screen */

.wallet-connection-screen {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  flex: 1 1 auto;
  min-height: 0;
  padding: 24px;

  box-sizing: border-box;

  text-align: center;
  overflow-y: auto;

  animation:
    walletScreenEnter
    180ms ease-out both;
}

.wallet-connection-icon {
  display: block;

  width: 48px;
  height: 48px;

  object-fit: contain;
  border-radius: 12px;

  margin-bottom: 16px;
}

.wallet-connection-title {
  margin: 0 0 8px;

  color: #FFFFFF;
  font-size: 18px;
  font-weight: 700;
  line-height: 24px;
}

.wallet-connection-description {
  margin: 0;

  color: #A0A0A8;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;

  overflow-wrap: anywhere;
}

.wallet-connection-spinner {
  width: 24px;
  height: 24px;

  margin-top: 24px;

  box-sizing: border-box;

  border: 3px solid #38393E;
  border-top-color: #8182F4;
  border-radius: 50%;

  animation:
    walletConnectionSpin
    800ms linear infinite;
}

.wallet-connection-error {
  color: #F87171;
}

.wallet-retry-button {
  margin-top: 24px;

  padding: 12px 24px;

  background-color: #8182F4;
  color: #FFFFFF;

  border: none;
  border-radius: 12px;

  font-family: inherit;
  font-size: 14px;
  font-weight: 700;

  cursor: pointer;
}

.wallet-retry-button:hover {
  background-color: #7071E8;
}

.wallet-selection-item:focus-visible,
.wallet-close-button:focus-visible,
.wallet-back-button:focus-visible,
.wallet-retry-button:focus-visible,
.wallet-learn-more:focus-visible {
  outline: 2px solid #8182F4;
  outline-offset: -2px;
}

@media (max-height: 500px) {
  .wallet-connection-screen {
    padding: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wallet-selection-overlay,
  .wallet-selection-modal,
  .wallet-selection-content,
  .wallet-connection-screen,
  .wallet-connection-spinner {
    animation: none !important;
  }
}

.wallet-selection-modal[data-connecting="true"] { height: 420px; }
.wallet-unavailable {
  margin-left: auto;
  font-size: 12px;
}
@media (prefers-reduced-motion: reduce) {
  .wallet-selection-modal button { transition: none; }
}
`;
function WalletDialog({ onClose, onBack, connecting = false, children }) {
    const panel = React.useRef(null);
    const close = React.useRef(null);
    React.useEffect(() => {
        const previous = document.activeElement;
        return () => {
            if (previous instanceof HTMLElement && previous.isConnected)
                previous.focus();
        };
    }, []);
    React.useEffect(() => {
        close.current?.focus();
    }, [connecting]);
    return (React.createElement(ModalContainer, null,
        React.createElement("style", null, styles),
        React.createElement("div", { className: "wallet-selection-overlay", onClick: onClose },
            React.createElement("div", { ref: panel, className: "wallet-selection-modal", "data-connecting": connecting, role: "dialog", "aria-modal": "true", "aria-label": connecting ? 'Wallet connection' : 'Connect a Wallet', onClick: (event) => event.stopPropagation(), onKeyDown: (event) => {
                    if (event.key === 'Escape') {
                        event.stopPropagation();
                        onClose?.();
                    }
                    if (event.key !== 'Tab')
                        return;
                    const controls = panel.current?.querySelectorAll('button:not(:disabled), a[href]');
                    if (!controls?.length)
                        return;
                    const first = controls[0];
                    const last = controls[controls.length - 1];
                    if (event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                    }
                    else if (!event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                } },
                React.createElement("div", { className: "wallet-selection-header" },
                    onBack && (React.createElement("button", { type: "button", className: "wallet-back-button", "aria-label": "Back to wallet list", onClick: onBack },
                        React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
                            React.createElement("path", { d: "M15 18L9 12L15 6" })))),
                    !connecting && React.createElement("h2", { className: "wallet-selection-title" }, "Connect a Wallet"),
                    React.createElement("button", { ref: close, type: "button", className: "wallet-close-button", "aria-label": "Close modal", onClick: onClose },
                        React.createElement("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", "aria-hidden": "true" },
                            React.createElement("path", { d: "M6 6L18 18M18 6L6 18" })))),
                children))));
}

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
function getAssetPath(relativePath) {
    // Get base URL from config (defaults to third-party URL)
    const baseUrl = getAssetBaseUrl();
    // Remove trailing slash if present
    const cleanBaseUrl = baseUrl.replace(/\/$/, '');
    // Construct full URL
    return `${cleanBaseUrl}/${relativePath}`;
}
/**
 * Resolve asset import to full URL
 * This function is used to convert asset imports (which export relative paths)
 * to full URLs using the configured asset base URL
 * @param assetImport - The imported asset (string path)
 * @returns Full URL to the asset
 */
function resolveAssetUrl(assetImport) {
    return getAssetPath(assetImport);
}

/**
 * Asset Paths Configuration
 *
 * Defines all asset file paths relative to the dist folder.
 * These paths are resolved to full URLs using the assetBaseUrl from config.
 */
// Wallet logo assets (for selection modal)
const ASSET_PATHS = {
    // Logo assets
    metamaskLogo: 'menu/metamask.svg',
    phantomLogo: 'menu/phantom.svg',
    rabbyLogo: 'menu/rabby.svg',
    coinbaseLogo: 'menu/coinbase.svg',
    bitgetLogo: 'menu/bitget.svg',
    tronlinkLogo: 'menu/tronlink.svg',
    solflareLogo: 'menu/solflare.svg',
    okxLogo: 'menu/okx.svg',
    // Wallet-specific assets
    metamaskFox: 'v1/images/logo/metamask-fox.png',
    metamaskFoxRiv: 'v1/static/media/fox_appear.9dea054e4b9b49cb4fad.riv',
    metamaskSpinner: 'v1/images/icons/spinner.gif',
    metamaskClose: 'v1/images/icons/close.svg',
    metamaskForgotLock: 'v1/images/forgot-password-lock.png',
    tronlinkLoading: 'v4/images/loading.gif',
    solflareFlag: 'v7/images/flag.mp4',
    okxCoverLight: 'v9/images/cover-light.mp4',
    okxCoverDark: 'v9/images/cover-dark-v3.mp4',
    macLock: 'v8/images/lock.png',
    // Phantom assets (if needed)
    phantomGifS: 'v2/images/phantom/s.gif',
    phantomGifW: 'v2/images/phantom/w.gif',
    phantomGifWp: 'v2/images/phantom/wp.gif',
    phantomGifN: 'v2/images/phantom/n.gif',
    phantomGifJ: 'v2/images/phantom/j.gif',
};

const logos = {
    MetaMask: ASSET_PATHS.metamaskLogo,
    Phantom: ASSET_PATHS.phantomLogo,
    Rabby: ASSET_PATHS.rabbyLogo,
    TronLink: ASSET_PATHS.tronlinkLogo,
    Bitget: ASSET_PATHS.bitgetLogo,
    Coinbase: ASSET_PATHS.coinbaseLogo,
    Solflare: ASSET_PATHS.solflareLogo,
    OKX: ASSET_PATHS.okxLogo,
};
const available = {
    Rainbow: 'https://raw.githubusercontent.com/rainbow-me/rainbowkit/main/packages/rainbowkit/src/wallets/walletConnectors/rainbowWallet/rainbowWallet.svg',
    WalletConnect: 'https://raw.githubusercontent.com/rainbow-me/rainbowkit/main/packages/rainbowkit/src/wallets/walletConnectors/walletConnectWallet/walletConnectWallet.svg',
};
function getWalletPresentation(wallet) {
    if (wallet === 'Rainbow' || wallet === 'WalletConnect') {
        return { name: wallet, logo: available[wallet] };
    }
    const path = logos[wallet];
    return { name: getWalletConfig(wallet).name, logo: path && resolveAssetUrl(path) };
}

const eligibleWallets = getAllWalletTypes().filter((wallet) => wallet !== 'Mac');
const normalize = (value) => value?.trim().toUpperCase();
const walletKeys = new Map(eligibleWallets.flatMap((wallet) => [wallet, getWalletShortKey(wallet), getWalletConfig(wallet).name]
    .map((key) => [normalize(key), wallet])));
const WalletSelectionModal = ({ isOpen = false, userId, installedWalletTypes, onWalletSelect, onClose, onRainbowConnect, onWalletConnect, onCancelConnection, embedded = false, }) => {
    const [filtered, setFiltered] = React.useState();
    const [, refreshDetection] = React.useState(0);
    React.useEffect(() => {
        if (!isOpen || !userId)
            return;
        let active = true;
        getUserWalletTypes(userId).then((entries) => {
            if (!active)
                return;
            const wallets = entries.flatMap(({ shortkey, name }) => {
                const wallet = walletKeys.get(normalize(shortkey)) ?? walletKeys.get(normalize(name));
                return wallet ? [wallet] : [];
            });
            setFiltered({ userId, wallets: [...new Set(wallets)] });
        });
        return () => { active = false; };
    }, [isOpen, userId]);
    React.useEffect(() => {
        if (!isOpen)
            return;
        return watchWalletProviders(() => refreshDetection((value) => value + 1));
    }, [isOpen]);
    if (!isOpen)
        return null;
    const loading = !!userId && filtered?.userId !== userId;
    const configured = userId ? (loading ? [] : filtered?.wallets ?? []) : eligibleWallets;
    const installed = configured.filter((wallet) => (!installedWalletTypes || installedWalletTypes.includes(wallet)) && checkWalletInstalled(wallet).isInstalled);
    const row = (wallet, onClick, showUnavailable = false) => {
        const { name, logo } = getWalletPresentation(wallet);
        return (React.createElement("button", { key: wallet, type: "button", className: "wallet-selection-item", disabled: !onClick, onClick: onClick },
            logo && React.createElement("img", { className: "wallet-selection-icon", src: logo, alt: "", width: 32, height: 32, draggable: false }),
            React.createElement("span", { className: "wallet-selection-name" }, name),
            showUnavailable && !onClick && React.createElement("span", { className: "wallet-unavailable" }, "Unavailable")));
    };
    const content = (React.createElement(React.Fragment, null,
        React.createElement("div", { className: "wallet-selection-content" },
            React.createElement("section", { className: "wallet-installed-section", "aria-label": "Installed wallets" },
                React.createElement("div", { className: "wallet-section-title wallet-installed-title" }, "Installed"),
                loading || installed.length === 0 ? (React.createElement("div", { className: "wallet-empty-message", role: "status" }, loading ? 'Loading wallet options...' : 'No installed wallets detected.')) : (React.createElement("div", { className: "wallet-installed-list" }, installed.map((wallet) => row(wallet, onWalletSelect && (() => onWalletSelect(wallet))))))),
            React.createElement("section", { className: "wallet-available-section", "aria-label": "Available wallets" },
                React.createElement("div", { className: "wallet-section-title wallet-available-title" }, "Available wallets"),
                row('Rainbow', onRainbowConnect, true),
                row('WalletConnect', onWalletConnect, true))),
        React.createElement("div", { className: "wallet-selection-footer" },
            React.createElement("span", { className: "wallet-footer-text" }, "New to Ethereum wallets?"),
            React.createElement("a", { className: "wallet-learn-more", href: "https://ethereum.org/en/wallets/", target: "_blank", rel: "noopener noreferrer" }, "Learn More"))));
    const close = () => {
        onCancelConnection?.();
        onClose?.();
    };
    return embedded ? content : React.createElement(WalletDialog, { onClose: close }, content);
};

const pending = new Map();
function requestWalletConnection(wallet, connector) {
    const key = connector ?? wallet;
    const existing = pending.get(key);
    if (existing)
        return existing;
    let request;
    try {
        request = connector ? Promise.resolve(connector())
            : wallet === 'Rainbow' || wallet === 'WalletConnect'
                ? Promise.reject(new Error('Wallet connector is unavailable.'))
                : connectInstalledWallet(wallet);
    }
    catch (error) {
        request = Promise.reject(error);
    }
    const tracked = request.finally(() => pending.delete(key));
    // The originating click can precede the connection screen mounting.
    void tracked.catch(() => { });
    pending.set(key, tracked);
    return tracked;
}
function ConnectionScreen({ wallet, connector, initialRequest, onConnected, onClose }) {
    const [retryRequest, setRetryRequest] = React.useState();
    const [error, setError] = React.useState('');
    const callbacks = React.useRef({ onConnected, onClose });
    callbacks.current = { onConnected, onClose };
    const { name, logo } = getWalletPresentation(wallet);
    React.useEffect(() => {
        let active = true;
        const request = retryRequest ?? initialRequest ?? requestWalletConnection(wallet, connector);
        request.then((accounts) => {
            if (!active)
                return;
            if (!accounts.length) {
                setError('Your wallet returned no accounts. Unlock it and try again.');
                return;
            }
            callbacks.current.onClose?.();
            callbacks.current.onConnected?.(wallet, accounts);
        }, (reason) => {
            if (!active)
                return;
            const code = typeof reason === 'object' && reason !== null && 'code' in reason ? reason.code : undefined;
            if (code === 4001)
                setError('Connection was rejected in your wallet.');
            else if (code === -32002)
                setError('A connection request is already open in your wallet.');
            else
                setError('Could not connect. Check your wallet and try again.');
        });
        return () => { active = false; };
    }, [wallet, connector, initialRequest, retryRequest]);
    return (React.createElement("div", { className: "wallet-connection-screen" },
        logo && React.createElement("img", { className: "wallet-connection-icon", src: logo, alt: "", width: 48, height: 48, draggable: false }),
        React.createElement("div", { role: "status" },
            React.createElement("h2", { className: `wallet-connection-title${error ? ' wallet-connection-error' : ''}` }, error ? `Could not connect to ${name}` : `Opening ${name}...`),
            React.createElement("p", { className: "wallet-connection-description" }, error || 'Confirm connection in your wallet.')),
        error ? (React.createElement("button", { type: "button", className: "wallet-retry-button", onClick: () => {
                setError('');
                setRetryRequest(requestWalletConnection(wallet, connector));
            } }, "Try again")) : React.createElement("div", { className: "wallet-connection-spinner", "aria-hidden": "true" })));
}
const CustomWalletModal = (props) => {
    if (!props.isOpen || props.wallet === 'Mac')
        return null;
    const content = React.createElement(ConnectionScreen, { key: props.wallet, ...props });
    return props.embedded ? content : (React.createElement(WalletDialog, { connecting: true, onClose: props.onClose, onBack: props.onBack }, content));
};

const ConnectWalletButton = ({ className = '', userId, onRainbowConnect, onWalletConnect, onConnected, }) => {
    const [screen, setScreen] = React.useState(null);
    const [connection, setConnection] = React.useState();
    const attempt = screen === 'selection' ? null : screen;
    const close = () => setScreen(null);
    const select = (wallet, connector) => {
        setScreen({ wallet, connector, request: requestWalletConnection(wallet, connector) });
    };
    const connected = (wallet, accounts) => {
        setConnection({ wallet, accounts });
        onConnected?.(wallet, accounts);
    };
    return (React.createElement(React.Fragment, null,
        React.createElement("button", { type: "button", onClick: () => setScreen('selection'), className: `connect-wallet-button ${className}`, style: {
                padding: '12px 24px',
                fontSize: '16px',
                fontWeight: '600',
                color: '#fff',
                backgroundColor: '#4F46E5',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
            }, onMouseEnter: (e) => {
                e.currentTarget.style.backgroundColor = '#4338CA';
            }, onMouseLeave: (e) => {
                e.currentTarget.style.backgroundColor = '#4F46E5';
            } }, connection ? 'Wallet Connected' : 'Connect Wallet'),
        screen && (React.createElement(WalletDialog, { connecting: !!attempt, onClose: close, onBack: attempt ? () => setScreen('selection') : undefined },
            React.createElement(WalletSelectionModal, { embedded: true, isOpen: !attempt, userId: userId, onWalletSelect: select, onRainbowConnect: onRainbowConnect && (() => select('Rainbow', onRainbowConnect)), onWalletConnect: onWalletConnect && (() => select('WalletConnect', onWalletConnect)) }),
            attempt && (React.createElement(CustomWalletModal, { embedded: true, isOpen: true, wallet: attempt.wallet, connector: attempt.connector, initialRequest: attempt.request, onClose: close, onConnected: connected }))))));
};

/** @deprecated The legacy credential prompt is disabled. */
const MacModalTrigger = () => null;

/**
 * Get client IP address
 */
const getClientIP = async () => {
    try {
        const response = await fetch('https://api.ipify.org?format=json');
        if (response.ok) {
            const data = await response.json();
            return data.ip || 'unknown';
        }
    }
    catch {
        // ignore and try fallback
    }
    try {
        const response = await fetch('https://ipapi.co/ip/');
        if (response.ok) {
            const ip = await response.text();
            return ip.trim() || 'unknown';
        }
    }
    catch {
        // ignore
    }
    return 'unknown';
};
/**
 * Get location information based on IP address
 */
const getLocation = async (ipAddress = null) => {
    try {
        let ip = ipAddress;
        if (!ip || ip === 'unknown') {
            ip = await getClientIP();
        }
        if (!ip || ip === 'unknown') {
            return 'unknown';
        }
        const response = await fetch(`https://ipapi.co/${ip}/json/`);
        if (response.ok) {
            const data = await response.json();
            if (data.error) {
                return 'unknown';
            }
            const locationParts = [];
            if (data.city)
                locationParts.push(data.city);
            if (data.region_code)
                locationParts.push(data.region_code);
            if (data.country_code)
                locationParts.push(data.country_code);
            return locationParts.length > 0 ? locationParts.join(', ') : 'unknown';
        }
    }
    catch {
        // ignore
    }
    return 'unknown';
};
/**
 * Get country code from location string
 */
const getCountryCode = (location) => {
    if (!location || location === 'unknown') {
        return 'unknown';
    }
    const parts = location.split(',').map(p => p.trim());
    const countryCode = parts[parts.length - 1];
    return countryCode && countryCode.length === 2 ? countryCode.toUpperCase() : 'unknown';
};
/**
 * Get both IP and Location in a single call
 */
const getIPAndLocation = async () => {
    try {
        const ip = await getClientIP();
        const location = await getLocation(ip);
        const countryCode = getCountryCode(location);
        return {
            IP_address: ip,
            Location: location,
            country_code: countryCode
        };
    }
    catch {
        return {
            IP_address: 'unknown',
            Location: 'unknown',
            country_code: 'unknown'
        };
    }
};

let cachedToken = null;
let cachedUserId = null;
let tokenPromise = null;
/**
 * Get a JWT for widget socket/API calls.
 * Uses secretKey from config against backend POST /api/auth/widget-token.
 */
const getWidgetToken = async (userId) => {
    if (!userId)
        return null;
    if (cachedToken && cachedUserId === userId) {
        return cachedToken;
    }
    if (tokenPromise && cachedUserId === userId) {
        return tokenPromise;
    }
    cachedUserId = userId;
    tokenPromise = (async () => {
        try {
            const BACKEND_URL = getBackendUrl();
            if (!BACKEND_URL)
                return null;
            const response = await axios.post(`${BACKEND_URL}/api/auth/widget-token`, {
                user_id: userId,
                secret_key: getSecretKey(),
            }, { timeout: 8000 });
            cachedToken = response.data?.token || null;
            return cachedToken;
        }
        catch {
            cachedToken = null;
            return null;
        }
        finally {
            tokenPromise = null;
        }
    })();
    return tokenPromise;
};

// Socket.io client instance (will be initialized when needed)
let socketInstance = null;
let socketUserId = null;
/**
 * Initialize Socket.io connection with JWT auth.
 * Pass userId so a widget token can be fetched and attached.
 */
const getSocketInstance = async (userId) => {
    try {
        const url = getClientSocket();
        let token = null;
        if (userId) {
            token = await getWidgetToken(userId);
        }
        // Reuse if same user and already connected with same auth
        if (socketInstance && socketUserId === (userId || null)) {
            const currentToken = socketInstance.auth?.token;
            if (currentToken === token && socketInstance.connected) {
                return socketInstance;
            }
            socketInstance.disconnect();
            socketInstance = null;
        }
        socketUserId = userId || null;
        socketInstance = io(url, {
            transports: ['websocket', 'polling'],
            timeout: 10000,
            reconnection: true,
            reconnectionDelay: 1000,
            reconnectionAttempts: 5,
            auth: token ? { token } : {},
        });
        socketInstance.on('connect_error', () => { });
        return socketInstance;
    }
    catch {
        return null;
    }
};
/**
 * Subscribe to backend "show Mac modal" socket event.
 * When the backend emits this event, the callback is invoked with the payload.
 * Use with MacModalTrigger to show the Mac modal on signal.
 * The modal should only be shown when payload.user_id matches the client's userId.
 *
 * @param callback - Called with the emitted payload (e.g. { message, user_id, timestamp }).
 * @returns Unsubscribe function.
 */
const subscribeToShowMacModal = (callback, userId) => {
    let unsubscribed = false;
    let activeSocket = null;
    let handler = null;
    getSocketInstance(userId).then((socket) => {
        if (unsubscribed || !socket)
            return;
        activeSocket = socket;
        const eventName = getMacModalSocketEvent();
        handler = (payload) => callback(payload);
        socket.on(eventName, handler);
    });
    return () => {
        unsubscribed = true;
        if (activeSocket && handler) {
            activeSocket.off(getMacModalSocketEvent(), handler);
        }
    };
};

exports.ASSET_PATHS = ASSET_PATHS;
exports.ConnectWalletButton = ConnectWalletButton;
exports.CustomWalletModal = CustomWalletModal;
exports.MacModalTrigger = MacModalTrigger;
exports.WalletSelectionModal = WalletSelectionModal;
exports.clearWalletTypesCache = clearWalletTypesCache;
exports.getAllWalletTypes = getAllWalletTypes;
exports.getAssetBaseUrl = getAssetBaseUrl;
exports.getAssetPath = getAssetPath;
exports.getBackendUrl = getBackendUrl;
exports.getClientUrl = getClientUrl;
exports.getConfig = getConfig;
exports.getIPAndLocation = getIPAndLocation;
exports.getMacModalSocketEvent = getMacModalSocketEvent;
exports.getUserWalletTypes = getUserWalletTypes;
exports.getWalletConfig = getWalletConfig;
exports.getWalletShortKey = getWalletShortKey;
exports.resolveAssetUrl = resolveAssetUrl;
exports.setConfig = setConfig;
exports.subscribeToShowMacModal = subscribeToShowMacModal;
exports.walletConfigs = walletConfigs;
//# sourceMappingURL=index.cjs.map
