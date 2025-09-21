import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';
import { LeaderboardEntry } from '../types';

const Leaderboard: React.FC = () => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [updatedRanks, setUpdatedRanks] = useState<Set<number>>(new Set());
  const previousLeaderboard = useRef<LeaderboardEntry[]>([]);

  const fetchLeaderboard = async () => {
    // On subsequent fetches, don't show the main loading spinner
    if (!leaderboard.length) setIsLoading(true);

    const { data, error } = await supabase
        .from('users')
        .select('name, balances(xp)')
        .order('xp', { referencedTable: 'balances', ascending: false })
        .limit(5) as any;

    if (data) {
      const formattedData: LeaderboardEntry[] = data
        .filter((user: any) => user.balances) // Filter out users with no balance entry
        .map((user: any, index: number) => ({
          rank: index + 1,
          name: user.name || `User ${index + 1}`,
          xp: user.balances.xp,
          avatar: `https://api.dicebear.com/8.x/bottts/svg?seed=${user.name || index}`
        }));
      
      // Check for changes to trigger animation
      const updated = new Set<number>();
      if (previousLeaderboard.current.length > 0) {
        formattedData.forEach(current => {
          const previous = previousLeaderboard.current.find(p => p.name === current.name);
          if (previous && previous.xp !== current.xp) {
            updated.add(current.rank);
          }
        });
      }
      setUpdatedRanks(updated);
      
      setLeaderboard(formattedData);
      previousLeaderboard.current = formattedData;
    }
    setIsLoading(false);
  };

  useEffect(() => {
    // Initial fetch
    fetchLeaderboard();

    // Set up real-time subscription
    const channel = supabase
      .channel('realtime:public:balances')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'balances' }, 
        () => {
          // Data has changed, refetch the leaderboard to get new ordering
          fetchLeaderboard();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);
  
  useEffect(() => {
    if (updatedRanks.size > 0) {
      const timer = setTimeout(() => setUpdatedRanks(new Set()), 1000); // Animation duration
      return () => clearTimeout(timer);
    }
  }, [updatedRanks])


  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg">
      <style>{`
          .glow-animation {
              animation: glow 1s ease-out;
              box-shadow: 0 0 15px #6EE7B766;
          }
          @keyframes glow {
              from { box-shadow: 0 0 15px #6EE7B766; }
              to { box-shadow: 0 0 0px #6EE7B700; }
          }
      `}</style>
      <h2 className="text-2xl font-bold mb-6 text-center text-gray-100 flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7 mr-3 text-[#6EE7B7]" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
        Top Learners
      </h2>
      {isLoading ? (
        <div className="text-center text-gray-400 py-10">Loading leaderboard...</div>
      ) : leaderboard.length === 0 ? (
        <div className="text-center text-gray-400 py-10">No learners yet. Be the first!</div>
      ) : (
        <ul className="space-y-4">
          {leaderboard.map((entry: LeaderboardEntry, index: number) => (
            <li key={entry.name} className={`flex items-center justify-between bg-black/20 p-3 rounded-lg transition-all duration-500 ${updatedRanks.has(entry.rank) ? 'glow-animation' : ''}`}>
              <div className="flex items-center">
                <span className={`w-8 text-center font-bold text-lg ${index < 3 ? 'text-[#6EE7B7]' : 'text-gray-400'}`}>{entry.rank}</span>
                <img src={entry.avatar} alt={entry.name} className="w-10 h-10 rounded-full ml-3 mr-4 border-2 border-white/20" />
                <span className="font-semibold text-white truncate max-w-[100px]">{entry.name}</span>
              </div>
              <span className="font-bold text-gray-300">{entry.xp.toLocaleString()} XP</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Leaderboard;
