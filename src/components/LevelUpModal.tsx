import React from 'react';
import { Award, Crown, Sparkles, Star, X } from 'lucide-react';
import type { Goal, SagaLevel } from '../types';
import { formatINR } from '../data/sagaData';

interface LevelUpModalProps {
  level: SagaLevel | null;
  goal: Goal;
  hypeNote: string | null;
  onClose: () => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  level,
  goal,
  hypeNote,
  onClose,
}) => {
  if (!level) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]">
      <div className="bento-card relative w-full max-w-md overflow-hidden rounded-3xl bg-[#FFFBF5] p-6 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close level up modal"
          className="absolute right-4 top-4 rounded-xl p-1.5 text-zinc-600 hover:bg-zinc-200 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#18181B] bg-[#FACC15] shadow-[4px_4px_0px_#18181B]">
          {level.level === 5 ? (
            <Crown className="h-10 w-10 text-[#18181B]" strokeWidth={2.5} />
          ) : (
            <Award className="h-10 w-10 text-[#18181B]" strokeWidth={2.5} />
          )}
        </div>

        <div className="mt-4 flex items-center justify-center gap-1.5">
          {[1, 2, 3].map((i) => (
            <Star
              key={i}
              className="h-6 w-6 fill-[#FACC15] text-[#18181B]"
              strokeWidth={2}
            />
          ))}
        </div>

        <p className="mt-2 font-display text-xs font-bold tracking-widest text-[#FF5A36]">
          LEVEL {level.level} UNLOCKED!
        </p>
        <h3 className="mt-1 font-display text-3xl font-bold text-[#18181B]">
          {level.title}
        </h3>
        <p className="mt-1 text-sm font-semibold text-zinc-600">
          {goal.name} · <span className="font-num font-bold text-[#18181B]">{formatINR(goal.savedAmount)}</span> banked
        </p>

        {hypeNote && (
          <div className="mt-4 rounded-2xl border-2 border-[#18181B] bg-white p-3.5 text-sm font-medium text-zinc-800">
            <Sparkles className="mx-auto mb-1 h-4 w-4 text-[#FF5A36]" />
            {hypeNote}
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="btn-arcade mt-5 w-full rounded-2xl bg-[#22C55E] py-3 font-display text-base font-bold text-[#18181B] cursor-pointer"
        >
          Keep Climbing the Saga!
        </button>
      </div>
    </div>
  );
};
