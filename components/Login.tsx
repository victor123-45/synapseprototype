import React, { useState, useEffect } from 'react';
import { useWallet, ConnectModal } from '@mysten/dapp-kit';
import { authService } from '../lib/authService';
// Fix: Import the supabase client.
import { supabase } from '../lib/supabaseClient';

const Login: React.FC = () => {
  const [isLoading, setIsLoading] = useState<{google: boolean, wallet: boolean}>({google: false, wallet: false});
  const [error, setError] = useState<string | null>(null);
  const { isConnected, currentWallet, signMessage } = useWallet();

  // Effect to handle ZK Login redirect callback
  useEffect(() => {
    const handleRedirect = async () => {
        const params = new URLSearchParams(window.location.hash.substring(1));
        const id_token = params.get('id_token');
        if (id_token) {
            setIsLoading({ google: true, wallet: false });
            try {
                await authService.handleZkLoginCallback(id_token);
                // The onAuthStateChange listener in App.tsx will handle fetching user data
                window.location.hash = ''; // Clean up URL
            } catch (e: any) {
                setError(e.message || 'ZK Login failed during callback.');
                setIsLoading({ google: false, wallet: false });
            }
        }
    };
    handleRedirect();
  }, []);
  
  // Effect to sign in user after wallet connection
  useEffect(() => {
    const signInWithWallet = async () => {
        if (isConnected && currentWallet) {
            setIsLoading({ google: false, wallet: true });
            try {
                // Check if already authenticated with this wallet
                const session = await supabase.auth.getSession();
                const sessionWallet = session?.data?.session?.user?.user_metadata?.wallet_address;
                if(sessionWallet === currentWallet.accounts[0].address) {
                    setIsLoading({ google: false, wallet: false });
                    return;
                }
                
                await authService.signInWithWallet(currentWallet.accounts[0], signMessage);
            } catch (e: any) {
                setError(e.message || 'Failed to sign in with wallet.');
            } finally {
                setIsLoading({ google: false, wallet: false });
            }
        }
    };
    signInWithWallet();
  }, [isConnected, currentWallet, signMessage]);

  const handleGoogleLogin = async () => {
    setIsLoading({google: true, wallet: false});
    setError(null);
    try {
        await authService.beginZkLogin();
    } catch (e: any) {
      setError(e.message || 'An unexpected error occurred during ZK login setup.');
      setIsLoading({google: false, wallet: false});
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-[#001238] to-[#1B2A6E] text-white p-4">
      <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
      <div className="w-full max-w-md bg-white/5 backdrop-blur-xl rounded-2xl p-8 border border-white/10 shadow-2xl text-center relative z-10">
        <div className="flex items-center justify-center space-x-3 mb-6">
            <svg className="w-10 h-10 text-[#7C3AED]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-4xl font-bold">Synapse</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-100 mb-2">Join the Future of Learning</h1>
        <p className="text-gray-400 mb-8">Choose your preferred method to sign in.</p>
        
        <div className="space-y-4">
          <button
            onClick={handleGoogleLogin}
            disabled={isLoading.google || isLoading.wallet}
            className="w-full bg-white/90 hover:bg-white text-black font-bold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
          >
            {isLoading.google ? (
              <>
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                {window.location.hash.includes('id_token') ? 'Verifying...' : 'Redirecting...'}
              </>
            ) : (
              <>
                <svg className="w-5 h-5 mr-3" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"></path><path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"></path><path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.222,0-9.618-3.229-11.303-7.574l-6.573,4.82C9.655,39.977,16.318,44,24,44z"></path><path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.574l6.19,5.238C39.986,36.931,44,31.016,44,24C44,22.659,43.862,21.35,43.611,20.083z"></path></svg>
                Login with Google (ZK)
              </>
            )}
          </button>
          <ConnectModal
              trigger={
                  <button
                      disabled={isLoading.google || isLoading.wallet}
                      className="w-full bg-[#7C3AED]/80 hover:bg-[#7C3AED] text-white font-bold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg shadow-[#7C3AED]/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                      {isLoading.wallet ? 'Connecting...' : 'Connect Sui Wallet'}
                  </button>
              }
          />
        </div>

        {error && <p className="text-red-400 mt-4 text-sm">{error}</p>}
      </div>
    </div>
  );
};

export default Login;