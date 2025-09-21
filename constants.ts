import { Course } from './types';

export const SYN_PER_COURSE = 10;
export const XP_PER_COURSE = 50;
export const SYN_TO_SUI_CONVERSION_RATE = 1000;
export const LEVEL_UP_XP_THRESHOLD = 200;

// Constants for Tap-to-Earn
export const TAP_REWARD = 0.001;
export const DAILY_TAP_LIMIT_SECONDS = 600; // 10 minutes

export const MOCK_COURSES: Course[] = [
  {
    id: 'course-1',
    title: 'Intro to AI & Machine Learning',
    description: 'Understand the fundamentals of AI, machine learning, and neural networks.',
    reward: SYN_PER_COURSE,
    xp: XP_PER_COURSE,
    category: 'AI Fundamentals'
  },
  {
    id: 'course-2',
    title: 'Generative AI Prompt Engineering',
    description: 'Master the art of crafting effective prompts for large language models.',
    reward: SYN_PER_COURSE,
    xp: XP_PER_COURSE,
    category: 'Generative AI'
  },
  {
    id: 'course-3',
    title: 'Sui Move Smart Contracts 101',
    description: 'Learn the basics of building secure and efficient smart contracts on the Sui blockchain.',
    reward: SYN_PER_COURSE,
    xp: XP_PER_COURSE,
    category: 'Blockchain'
  },
  {
    id: 'course-4',
    title: 'Understanding ZK Proofs',
    description: 'Dive into the cryptography behind zero-knowledge proofs and their applications.',
    reward: SYN_PER_COURSE,
    xp: XP_PER_COURSE,
    category: 'Cryptography'
  },
  {
    id: 'course-5',
    title: 'Advanced React for Web3',
    description: 'Build powerful decentralized applications with React and Web3 libraries.',
    reward: SYN_PER_COURSE,
    xp: XP_PER_COURSE,
    category: 'Web3 Development'
  },
  {
    id: 'course-6',
    title: 'AI Ethics and Responsible Innovation',
    description: 'Explore the ethical considerations and societal impact of artificial intelligence.',
    reward: SYN_PER_COURSE,
    xp: XP_PER_COURSE,
    category: 'AI Fundamentals'
  },
];
