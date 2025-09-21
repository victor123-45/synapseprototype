import React from 'react';
import ReactDOM from 'react-dom/client';
import { SuiClientProvider, WalletProvider, createNetworkConfig } from '@mysten/dapp-kit';
import { getFullnodeUrl } from '@mysten/sui.js/client';
import App from './App';
import '@mysten/dapp-kit/dist/index.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// Setup DApp Kit network configuration
const { networkConfig } = createNetworkConfig({
	mainnet: { url: getFullnodeUrl('mainnet') },
	devnet: { url: getFullnodeUrl('devnet') },
});


const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <SuiClientProvider networks={networkConfig} defaultNetwork="mainnet">
      <WalletProvider>
        <App />
      </WalletProvider>
    </SuiClientProvider>
  </React.StrictMode>
);