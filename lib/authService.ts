import { getFullnodeUrl, SuiClient } from '@mysten/sui.js/client';
import { Ed25519Keypair } from '@mysten/sui.js/keypairs/ed25519';
import { toB64 } from '@mysten/sui.js/utils';
import { jwtDecode } from 'jwt-decode';
import { supabase } from './supabaseClient';
import { WalletAccount } from '@mysten/wallet-standard';

const SUI_CLIENT = new SuiClient({ url: getFullnodeUrl('mainnet') });
const ZK_MAX_EPOCH_LAG = 2;

interface DecodedJwt {
  sub: string;
  aud: string;
  nonce: string;
  name?: string;
}

export const authService = {
  /**
   * Begins the ZK login process by generating state and redirecting to Google.
   */
  beginZkLogin: async () => {
    const { epoch } = await SUI_CLIENT.getLatestSuiSystemState();
    const maxEpoch = parseInt(epoch) + ZK_MAX_EPOCH_LAG;
    const ephemeralKeyPair = new Ed25519Keypair();
    const randomness = '0x' + Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('');
    const nonce = '0x' + Array.from(crypto.getRandomValues(new Uint8Array(16))).map(b => b.toString(16).padStart(2, '0')).join('');

    const state = {
      maxEpoch,
      randomness,
      nonce,
      ephemeralPublicKey: toB64(ephemeralKeyPair.getPublicKey().toSuiBytes()),
    };
    
    localStorage.setItem('zkLoginState', JSON.stringify(state));
    
    const params = new URLSearchParams({
      client_id: (import.meta as any).env.VITE_GOOGLE_CLIENT_ID,
      redirect_uri: (import.meta as any).env.VITE_REDIRECT_URI,
      response_type: 'id_token',
      scope: 'openid email profile',
      nonce,
    });

    window.location.replace(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  },

  /**
   * Handles the callback from Google, sends the id_token to the backend for verification
   * and session creation.
   * @param id_token The JWT from Google's OAuth callback.
   */
  handleZkLoginCallback: async (id_token: string) => {
    const storedState = localStorage.getItem('zkLoginState');
    if (!storedState) {
      throw new Error("ZK login state not found. Please start the login process again.");
    }
    const { nonce } = JSON.parse(storedState);
    const decodedJwt = jwtDecode<DecodedJwt>(id_token);
    if (decodedJwt.nonce !== nonce) {
      throw new Error("Nonce mismatch. Potential replay attack.");
    }
    
    const { error } = await supabase.functions.invoke('auth-zk', {
        body: { id_token }
    });
    
    if (error) throw new Error(`Authentication failed: ${error.message}`);
    
    localStorage.removeItem('zkLoginState');
  },
  
  /**
   * Implements "Sign-In with Sui" for wallet users.
   * @param account The connected wallet account from dapp-kit.
   * @param signMessage The signMessage function from dapp-kit's useWallet hook.
   */
  signInWithWallet: async (account: WalletAccount, signMessage: any) => {
      const message = `Welcome to Synapse! Sign this message to prove ownership of your wallet. This does not cost any gas. Nonce: ${Date.now()}`;
      const messageBytes = new TextEncoder().encode(message);

      const { signature } = await signMessage({
          message: messageBytes,
          account,
      });

      const { error } = await supabase.functions.invoke('auth-wallet', {
          body: {
              walletAddress: account.address,
              signature: signature,
              message: message,
          }
      });

      if (error) throw new Error(`Wallet sign-in failed: ${error.message}`);
  },
};
