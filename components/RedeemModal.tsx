import React, { useState, useMemo, useCallback } from 'react';
import { SYN_TO_SUI_CONVERSION_RATE } from '../constants';
import { ConnectButton, useWallet } from '@mysten/dapp-kit';
import { User } from '../types';

type RedeemStatus = 'idle' | 'creating_voucher' | 'awaiting_signature' | 'success' | 'error';

interface RedeemModalProps {
  user: User;
  onClose: () => void;
  onRedeem: (amount: number) => Promise<string>; // Returns transaction digest
}

const getSuiScanUrl = (digest: string) => `https://suiscan.xyz/mainnet/tx/${digest}`;

const RedeemModal: React.FC<RedeemModalProps> = ({ user, onClose, onRedeem }) => {
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<RedeemStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [txDigest, setTxDigest] = useState('');
  
  const { isConnected } = useWallet();

  const suiAmount = useMemo(() => {
    const numAmount = parseInt(amount, 10);
    if (!isNaN(numAmount) && numAmount > 0) {
      return (numAmount / SYN_TO_SUI_CONVERSION_RATE).toFixed(4);
    }
    return '0.00';
  }, [amount]);

  const handleRedeemClick = useCallback(async () => {
    const numAmount = parseInt(amount, 10);
    if (isNaN(numAmount) || numAmount <= 0 || numAmount > user.synBalance) return;
    
    setErrorMessage('');
    setTxDigest('');

    try {
      setStatus('creating_voucher');
      // onRedeem handles both voucher creation and wallet signing
      const digest = await onRedeem(numAmount);
      setTxDigest(digest);
      setStatus('success');
    } catch (e: any) {
      setErrorMessage(e.message || 'An unknown error occurred.');
      setStatus('error');
    }
  }, [amount, user, onRedeem]);


  const handleMaxClick = () => {
    setAmount(Math.floor(user.synBalance).toString());
  };

  const renderContent = () => {
    if (!isConnected || !user.walletAddress) {
       return (
           <div className="text-center">
              <h3 className="text-xl font-bold mb-4">Connect Wallet</h3>
              <p className="text-gray-300 mb-6">A Sui wallet is required to redeem rewards. Please connect one to proceed.</p>
              <div className="flex justify-center">
                <ConnectButton />
              </div>
           </div>
       );
    }
    
    switch (status) {
      case 'creating_voucher':
      case 'awaiting_signature':
        return (
          <div className="text-center py-12">
            <svg className="animate-spin mx-auto h-12 w-12 text-[#6EE7B7]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <h3 className="text-xl font-bold mt-4">Processing Redemption...</h3>
            <p className="text-gray-300 mt-2">{status === 'creating_voucher' ? 'Generating secure voucher...' : 'Please confirm in your wallet.'}</p>
          </div>
        );
      case 'success':
        return (
           <div className="text-center py-8">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h3 className="text-2xl font-bold mt-4">Redemption Successful!</h3>
            <p className="text-gray-300 mt-2">SUI is on its way to your wallet.</p>
            <a href={getSuiScanUrl(txDigest)} target="_blank" rel="noopener noreferrer" className="text-[#6EE7B7] hover:underline mt-4 inline-block text-sm">
              View on SuiScan
            </a>
            <button onClick={onClose} className="w-full mt-6 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold py-3 px-4 rounded-lg">
              Done
            </button>
          </div>
        );
      case 'error':
        return (
          <div className="text-center py-8">
             <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 mx-auto text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
             </svg>
             <h3 className="text-2xl font-bold mt-4">Redemption Failed</h3>
             <p className="text-gray-300 mt-2 text-sm bg-red-500/10 p-2 rounded-md">{errorMessage}</p>
             <button onClick={() => setStatus('idle')} className="w-full mt-6 bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold py-3 px-4 rounded-lg">
               Try Again
             </button>
          </div>
        );
      case 'idle':
      default:
        return (
          <>
            <div className="bg-black/20 p-4 rounded-lg mb-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-400">Your Balance</span>
                <span className="text-lg font-bold text-[#6EE7B7]">{user.synBalance.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} $SYN</span>
              </div>
            </div>

            <div>
              <label htmlFor="amount" className="block text-sm font-medium text-gray-300 mb-2">Amount to Redeem</label>
              <div className="relative">
                <input
                  type="number"
                  id="amount"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0"
                  className="w-full bg-black/30 border border-white/20 rounded-lg py-3 px-4 text-white focus:ring-2 focus:ring-[#7C3AED] focus:border-[#7C3AED] outline-none"
                />
                <button onClick={handleMaxClick} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs bg-[#7C3AED]/50 hover:bg-[#7C3AED]/80 text-white font-bold py-1 px-2 rounded">
                  MAX
                </button>
              </div>
            </div>

            <div className="mt-4 text-center text-gray-400">
              <p>You will receive approximately</p>
              <p className="text-2xl font-bold text-white mt-1">{suiAmount} SUI</p>
              <p className="text-xs mt-1">({SYN_TO_SUI_CONVERSION_RATE.toLocaleString()} $SYN = 1 SUI)</p>
            </div>

            <div className="mt-6">
              <button
                onClick={handleRedeemClick}
                disabled={!amount || parseInt(amount) <= 0 || parseInt(amount) > user.synBalance}
                className="w-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white font-bold py-3 px-4 rounded-lg transition-colors duration-300 disabled:bg-gray-600 disabled:cursor-not-allowed"
              >
                Redeem Now
              </button>
            </div>
          </>
        );
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 transition-opacity duration-300">
      <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-8 border border-white/20 shadow-2xl max-w-md w-full m-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Redeem $SYN</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" disabled={status === 'creating_voucher' || status === 'awaiting_signature'}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        
        {renderContent()}
      </div>
    </div>
  );
};

export default RedeemModal;
