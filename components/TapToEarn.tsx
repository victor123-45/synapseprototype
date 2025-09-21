import React, { useState, useEffect, useRef } from 'react';
import { DAILY_TAP_LIMIT_SECONDS, TAP_REWARD } from '../constants';

interface TapToEarnProps {
  onTap: () => Promise<void>;
  isUserLoggedIn: boolean;
  earnedToday: number;
}

interface TapAnimation {
  id: number;
  x: number;
  y: number;
}

const MAX_SYN_PER_DAY_FROM_TAPS = 1.8; // Max daily earnings from taps (1800 taps * 0.001)

const BrainIcon = () => (
    <svg viewBox="0 0 200 200" className="w-full h-full">
        <defs>
            <radialGradient id="brainGradient" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
                <stop offset="0%" style={{stopColor: '#7C3AED', stopOpacity: 1}} />
                <stop offset="100%" style={{stopColor: '#1B2A6E', stopOpacity: 1}} />
            </radialGradient>
        </defs>
        <path fill="url(#brainGradient)" d="M100,20 C45,20 20,60 20,100 C20,140 45,180 100,180 C155,180 180,140 180,100 C180,60 155,20 100,20 Z M100,25 C150,25 175,60 175,100 C175,140 150,175 100,175 C50,175 25,140 25,100 C25,60 50,25 100,25 Z" />
        <path stroke="#6EE7B7" strokeWidth="2" fill="none" opacity="0.8" d="M100,20 Q80,50 100,70 T100,120 Q120,150 100,180 M100,20 Q120,50 100,70 T100,120 Q80,150 100,180 M50,50 Q75,75 50,100 T50,150 M150,50 Q125,75 150,100 T150,150 M70,35 Q85,50 70,65 M130,35 Q115,50 130,65 M70,165 Q85,150 70,135 M130,165 Q115,150 130,135" />
    </svg>
);

const TapToEarn: React.FC<TapToEarnProps> = ({ onTap, isUserLoggedIn, earnedToday }) => {
  const [animations, setAnimations] = useState<TapAnimation[]>([]);
  const tapAreaRef = useRef<HTMLDivElement>(null);
  
  // Calculate time left based on earnings.
  // Approximation: 3 taps/sec -> timeUsed = (tapsDone) / 3
  const tapsDone = earnedToday / TAP_REWARD;
  const timeUsedEstimate = tapsDone / 3;
  const timeLeft = Math.max(0, DAILY_TAP_LIMIT_SECONDS - timeUsedEstimate);

  const timerActive = timeLeft > 0 && isUserLoggedIn;

  const handleTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timerActive) return;
    
    onTap();

    if (tapAreaRef.current) {
      const rect = tapAreaRef.current.getBoundingClientRect();
      const newAnimation: TapAnimation = {
        id: Date.now() + Math.random(),
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
      setAnimations(prev => [...prev, newAnimation]);
      setTimeout(() => {
        setAnimations(prev => prev.filter(a => a.id !== newAnimation.id));
      }, 1000);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = Math.round(seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const progress = (earnedToday / MAX_SYN_PER_DAY_FROM_TAPS) * 100;

  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg text-center relative overflow-hidden">
      <style>{`
          .animate-float-up {
              animation: floatUp 1s ease-out forwards;
          }
          @keyframes floatUp {
              from { transform: translate(-50%, -50%) scale(1); opacity: 1; }
              to { transform: translate(-50%, -150%) scale(0.8); opacity: 0; }
          }
          .animate-pulse-slow {
             animation: pulse-slow 3s infinite cubic-bezier(0.4, 0, 0.6, 1);
          }
          @keyframes pulse-slow {
            0%, 100% { opacity: 1; transform: scale(1); }
            50% { opacity: .9; transform: scale(1.05); }
          }
      `}</style>
      <h2 className="text-2xl font-bold mb-4 text-gray-100 flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 mr-3 text-[#6EE7B7]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" /></svg>
        Tap Arena
      </h2>

      {!isUserLoggedIn ? (
         <div className="h-48 flex flex-col items-center justify-center">
           <p className="text-gray-300">Login to start tapping and earning!</p>
        </div>
      ) : (
        <>
            <div ref={tapAreaRef} onClick={handleTap} className="relative w-48 h-48 mx-auto my-4 group cursor-pointer" style={{ WebkitTapHighlightColor: 'transparent' }}>
                {animations.map(anim => (
                    <span key={anim.id} className="absolute text-[#6EE7B7] font-bold text-lg pointer-events-none animate-float-up"
                        style={{ left: anim.x, top: anim.y }}>
                        +{TAP_REWARD.toFixed(3)}
                    </span>
                ))}
                
                <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" stroke="#1B2A6E" strokeWidth="5" fill="none" />
                    <circle cx="50" cy="50" r="45" stroke="url(#timerGradient)" strokeWidth="5" fill="none"
                        strokeDasharray={2 * Math.PI * 45}
                        strokeDashoffset={2 * Math.PI * 45 * (1 - (progress / 100))}
                        strokeLinecap="round"
                        transform="rotate(-90 50 50)"
                        className="transition-all duration-200"
                    />
                    <defs>
                        <linearGradient id="timerGradient">
                            <stop offset="0%" stopColor="#7C3AED" />
                            <stop offset="100%" stopColor="#6EE7B7" />
                        </linearGradient>
                    </defs>
                </svg>

                <div className={`w-full h-full p-4 transition-transform duration-200 ${timerActive && 'group-active:scale-95'}`}>
                    <div className="animate-pulse-slow">
                        <BrainIcon />
                    </div>
                </div>
            </div>

            {timeLeft > 0 ? (
                <>
                    <p className="font-mono text-xl font-bold">{formatTime(timeLeft)}</p>
                    <p className="text-sm text-gray-400">Time Left</p>
                </>
            ) : (
                <div className="h-12 flex flex-col justify-center">
                    <p className="text-lg font-bold text-yellow-400">Daily limit reached!</p>
                    <p className="text-sm text-gray-400">Come back tomorrow.</p>
                </div>
            )}
            
            <div className="mt-4 bg-black/20 p-2 rounded-lg">
                <p className="text-sm text-gray-400">Earned Today</p>
                <p className="font-bold text-lg text-white">{earnedToday.toFixed(3)} $SYN</p>
            </div>
        </>
      )}
    </div>
  );
};

export default TapToEarn;
