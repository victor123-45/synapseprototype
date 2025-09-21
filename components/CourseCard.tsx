
import React, { useState } from 'react';
import { Course } from '../types';

interface CourseCardProps {
  course: Course;
  onComplete: () => void;
  isCompleted: boolean;
}

const CourseCard: React.FC<CourseCardProps> = ({ course, onComplete, isCompleted }) => {
  const [isCompleting, setIsCompleting] = useState(false);
  
  const handleComplete = () => {
    if (isCompleted || isCompleting) return;
    setIsCompleting(true);
    setTimeout(() => {
      onComplete();
      setIsCompleting(false);
    }, 1500); // Simulate loading/completing the course
  };

  return (
    <div className="bg-white/5 backdrop-blur-lg rounded-2xl p-6 border border-white/10 shadow-lg transition-all duration-300 hover:border-[#6EE7B7]/50 hover:shadow-[#6EE7B7]/10 group relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-transparent to-[#7C3AED]/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
      <div className="relative z-10 flex flex-col h-full">
        <div className="flex-grow">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#6EE7B7]">{course.category}</span>
          <h3 className="text-xl font-bold mt-2 text-white">{course.title}</h3>
          <p className="text-gray-400 mt-2 text-sm leading-relaxed">{course.description}</p>
        </div>
        <div className="mt-6 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="font-bold text-lg text-white">+{course.reward} $SYN</span>
            <span className="text-xs text-gray-400">+{course.xp} XP</span>
          </div>
          <button 
            onClick={handleComplete}
            disabled={isCompleted || isCompleting}
            className={`px-5 py-2.5 rounded-lg font-semibold text-sm transition-all duration-300 ${
              isCompleted 
                ? 'bg-green-500/20 text-[#6EE7B7] cursor-default'
                : isCompleting
                ? 'bg-[#7C3AED]/50 text-white cursor-wait'
                : 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white transform hover:scale-105'
            }`}
          >
            {isCompleted ? 'Completed' : isCompleting ? 'Processing...' : 'Start Learning'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CourseCard;
