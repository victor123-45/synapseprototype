export interface User {
  id: string; // UUID from Supabase
  name: string | null;
  walletAddress: string | null;
  zkSession: string | null;
  // Below are properties joined from the 'balances' table
  synBalance: number;
  xp: number;
  level: number;
  earnedToday: number;
}

export interface Course {
  id: string;
  title: string;
  description: string;
  reward: number;
  xp: number;
  category: string;
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  xp: number;
  avatar: string;
}
