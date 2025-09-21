
import React, { useEffect, useState } from 'react';

interface RewardToastProps {
  reward: number;
}

const RewardToast: React.FC<RewardToastProps> = ({ reward }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2500); // Start fade out before removal
    return () => clearTimeout(timer);
  }, []);

  return (
    <div 
      className={`fixed bottom-5 left-1/2 -translate-x-1/2 flex items-center justify-center bg-gradient-to-r from-[#6EE7B7] to-[#7C3AED] text-white p-4 rounded-xl shadow-2xl transition-all duration-500 transform z-50 ${
        visible ? 'translate-y-0 opacity-100' : 'translate-y-10 opacity-0'
      }`}
    >
      <div className="mr-3">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 10v-1m0-13a9 9 0 110 18 9 9 0 010-18z" /></svg>
      </div>
      <span className="text-lg font-bold">+{reward} $SYN Earned!</span>
    </div>
  );
};

export default RewardToast;