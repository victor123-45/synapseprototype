import React from 'react';
import { useWallet, ConnectButton } from '@mysten/dapp-kit';
import { supabase } from '../lib/supabaseClient';
import { LEVEL_UP_XP_THRESHOLD } from '../constants';
import { useUser } from '../hooks/useUser';

interface HeaderProps {
  onRedeemClick: () => void;
}

const SkeletonLoader: React.FC<{ className: string }> = ({ className }) => (
  <div className={`bg-gray-700/50 animate-pulse rounded-md ${className}`}></div>
);

const Header: React.FC<HeaderProps> = ({ onRedeemClick }) => {
  const { isConnected } = useWallet();
  const { user, isLoading } = useUser();

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  const xpForCurrentLevel = user ? user.xp % LEVEL_UP_XP_THRESHOLD : 0;
  const progressPercentage = user ? (xpForCurrentLevel / LEVEL_UP_XP_THRESHOLD) * 100 : 0;
  
  return (
    <header className="bg-black/20 backdrop-blur-lg sticky top-0 z-40 border-b border-white/10">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center space-x-2">
            <svg className="w-8 h-8 text-[#7C3AED]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-2xl font-bold">Synapse</span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-4 md:space-x-6">
            {isLoading ? (
               <>
                <div className="hidden md:flex items-center space-x-6">
                  <div className="flex flex-col items-end">
                    <SkeletonLoader className="h-5 w-16" />
                    <SkeletonLoader className="w-24 h-2 mt-1" />
                  </div>
                  <SkeletonLoader className="h-8 w-28" />
                </div>
                <div className="md:hidden">
                  <SkeletonLoader className="h-8 w-20" />
                </div>
               </>
            ) : user && (
               <>
                <div className="hidden md:flex items-center space-x-6">
                  <div className="flex flex-col items-end">
                    <span className="text-sm font-semibold text-gray-300">Level {user.level}</span>
                    <div className="w-24 h-2 bg-gray-700 rounded-full overflow-hidden mt-1">
                      <div className="h-full bg-gradient-to-r from-[#7C3AED] to-[#6EE7B7]" style={{ width: `${progressPercentage}%` }}></div>
                    </div>
                  </div>

                  <div className="text-center">
                      <span className="text-lg font-bold text-[#6EE7B7]">{user.synBalance.toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</span>
                      <span className="text-sm text-gray-400 ml-1">$SYN</span>
                  </div>
                </div>

                <div className="md:hidden text-center">
                    <span className="text-md font-bold text-[#6EE7B7]">{user.synBalance.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
                    <span className="text-xs text-gray-400 ml-1">$SYN</span>
                </div>
               </>
            )}
            
            <div className="flex items-center space-x-2 sm:space-x-4">
              {isConnected && (
                <button
                  onClick={onRedeemClick}
                  className="bg-[#6EE7B7] hover:bg-[#5ce0a8] text-black font-bold py-2 px-3 sm:px-4 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg shadow-[#6EE7B7]/20 text-sm sm:text-base"
                >
                  Redeem
                </button>
              )}
              <ConnectButton />
            </div>

             <button
              onClick={handleLogout}
              title="Logout"
              className="bg-red-500/20 hover:bg-red-500/40 text-red-300 font-bold p-2 rounded-lg transition-colors duration-300"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
