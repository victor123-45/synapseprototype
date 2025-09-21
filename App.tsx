import React, { useState, useCallback, useEffect } from 'react';
import { User, Course } from './types';
import { MOCK_COURSES, SYN_PER_COURSE } from './constants';
import { supabase } from './lib/supabaseClient';
import Header from './components/Header';
import CourseCard from './components/CourseCard';
import RewardToast from './components/RewardToast';
import RedeemModal from './components/RedeemModal';
import Leaderboard from './components/Leaderboard';
import Footer from './components/Footer';
import TapToEarn from './components/TapToEarn';
import Login from './components/Login';
import { useWallet, useSignAndExecuteTransactionBlock } from '@mysten/dapp-kit';
import { useUser } from './hooks/useUser';
import { TransactionBlock } from '@mysten/sui.js/transactions';
import { fromB64 } from '@mysten/sui.js/utils';

// Helper to safely get environment variables
const getEnv = (key: string) => {
  const value = (import.meta as any).env[key];
  if (!value) throw new Error(`Missing environment variable: ${key}`);
  return value;
};

const App: React.FC = () => {
  const { user, isLoading: isUserLoading } = useUser();
  const [completedCourses, setCompletedCourses] = useState<Set<string>>(new Set());
  const [showRedeemModal, setShowRedeemModal] = useState(false);
  const [showReward, setShowReward] = useState(false);
  
  const { currentWallet } = useWallet();
  const { mutate: signAndExecuteTransactionBlock } = useSignAndExecuteTransactionBlock();

  // Fetch user's completed courses
  useEffect(() => {
    const fetchProgress = async () => {
        if (user?.id) {
            const { data } = await supabase
                .from('course_progress')
                .select('course_id')
                .eq('user_id', user.id);
            if (data) {
                setCompletedCourses(new Set(data.map(p => p.course_id)));
            }
        }
    };
    fetchProgress();
  }, [user?.id]);
  
  // Update user wallet address in DB when wallet connection state changes
  useEffect(() => {
    const updateUserWallet = async () => {
        if (user && currentWallet && user.walletAddress !== currentWallet.accounts[0].address) {
            const newAddress = currentWallet.accounts[0].address;
            // The auth service handles the secure sign-in, this just updates the profile if needed
            await supabase
                .from('users')
                .update({ wallet_address: newAddress })
                .eq('id', user.id);
            // The user object will be updated via the real-time subscription in useUser
        }
    }
    updateUserWallet();
  }, [user, currentWallet]);

  const handleCompleteCourse = useCallback(async (course: Course) => {
    if (!user || completedCourses.has(course.id)) return;

    setCompletedCourses(prev => new Set(prev).add(course.id));
    setShowReward(true);

    await supabase.functions.invoke('complete-course', {
      body: { courseId: course.id, reward: course.reward, xp: course.xp }
    });
  }, [user, completedCourses]);

  const handleRedeem = useCallback(async (amount: number): Promise<string> => {
    if (!user || user.synBalance < amount || amount <= 0 || !user.walletAddress) {
      throw new Error('Insufficient balance, invalid amount, or wallet not connected.');
    }
    
    // Step 1: Call backend to create a secure, signed voucher
    const { data: voucherData, error: voucherError } = await supabase.functions.invoke('create-redeem-voucher', {
      body: { amount },
    });

    if (voucherError || !voucherData) {
      throw new Error(voucherError?.message || 'Failed to create redemption voucher.');
    }

    const { voucher, signature } = voucherData;

    // Step 2: Construct the on-chain transaction
    const txb = new TransactionBlock();
    txb.moveCall({
      target: `${getEnv('VITE_SUI_PACKAGE_ID')}::synapse::redeem_voucher`,
      arguments: [
        txb.object(getEnv('VITE_SUI_TREASURY_ID')),
        txb.object(getEnv('VITE_SUI_VOUCHER_REGISTRY_ID')),
        txb.pure(Array.from(fromB64(voucher)), 'vector<u8>'),
        txb.pure(Array.from(fromB64(signature)), 'vector<u8>'),
      ],
    });
    
    // Step 3: Prompt user to sign and execute the transaction
    return new Promise((resolve, reject) => {
      signAndExecuteTransactionBlock(
        {
          transactionBlock: txb,
          options: { showEffects: true },
        },
        {
          onSuccess: (result) => {
            console.log('Redemption successful:', result);
            resolve(result.digest);
          },
          onError: (error) => {
            console.error('Redemption failed:', error);
            reject(new Error(error.message || 'Transaction failed or was rejected.'));
          },
        },
      );
    });
  }, [user, signAndExecuteTransactionBlock]);

  const handleTap = useCallback(async () => {
    if(!user) return;
    await supabase.functions.invoke('tap');
  }, [user]);

  useEffect(() => {
    if (showReward) {
      const timer = setTimeout(() => setShowReward(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [showReward]);
  
  if (isUserLoading) {
     return (
       <div className="min-h-screen flex items-center justify-center bg-[#001238] text-white text-2xl font-bold">
         <svg className="animate-spin -ml-1 mr-3 h-8 w-8 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
           <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
           <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
         </svg>
         Loading Synapse...
       </div>
     );
  }
  
  if (!user) {
    return <Login />;
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-[#001238] to-[#1B2A6E] text-white font-sans overflow-x-hidden relative transition-opacity duration-500 ${!isUserLoading ? 'opacity-100' : 'opacity-0'}`}>
      <div className="absolute top-0 left-0 w-full h-full bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
      
      <Header onRedeemClick={() => setShowRedeemModal(true)} />
      
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        <div className="text-center mb-12">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-300">
            Welcome, {user.name || 'Sui User'}
          </h1>
          <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-300">
            Learn about AI and Web3. Earn $SYN rewards. Redeem for SUI on-chain.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <h2 className="text-3xl font-bold mb-6 text-gray-100 flex items-center">
               <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 mr-3 text-[#6EE7B7]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v11.494m-9-5.747h18" /></svg>
              Available Courses
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {MOCK_COURSES.map(course => (
                <CourseCard 
                  key={course.id} 
                  course={course} 
                  onComplete={() => handleCompleteCourse(course)}
                  isCompleted={completedCourses.has(course.id)}
                />
              ))}
            </div>
          </div>
          <div className="space-y-8">
            <TapToEarn onTap={handleTap} isUserLoggedIn={!!user} earnedToday={user.earnedToday}/>
            <Leaderboard />
          </div>
        </div>
      </main>

      <Footer />
      
      {showReward && <RewardToast reward={SYN_PER_COURSE} />}
      {showRedeemModal && (
        <RedeemModal 
          user={user}
          onClose={() => setShowRedeemModal(false)}
          onRedeem={handleRedeem}
        />
      )}
    </div>
  );
};

export default App;
