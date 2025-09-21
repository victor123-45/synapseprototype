
import React from 'react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-black/20 mt-16 py-8 border-t border-white/10">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center text-gray-400">
        <div className="flex items-center justify-center space-x-2 mb-4">
            <svg className="w-6 h-6 text-[#7C3AED]" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2L2 7L12 12L22 7L12 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M2 17L12 22L22 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M2 12L12 17L22 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-xl font-bold text-white">Synapse</span>
        </div>
        <p>Gamified Learn-to-Earn Platform on Sui.</p>
        <p className="text-sm mt-2">&copy; {new Date().getFullYear()} Synapse Protocol. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
