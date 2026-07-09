/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Achievement } from '../types';
import { Award, Lock, CheckCircle, Flame, Target, Trophy, HelpCircle, Eye } from 'lucide-react';
import { audio } from './AudioEngine';

interface TrophyRoomProps {
  achievements: Achievement[];
  onClose: () => void;
}

export const TrophyRoom: React.FC<TrophyRoomProps> = ({ achievements, onClose }) => {
  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const progressPercent = Math.round((unlockedCount / achievements.length) * 100);

  const getIcon = (iconName: string, unlocked: boolean) => {
    const cls = `w-8 h-8 ${unlocked ? 'text-violet-400' : 'text-zinc-600'}`;
    switch (iconName) {
      case 'trophy': return <Trophy className={cls} />;
      case 'flame': return <Flame className={cls} />;
      case 'target': return <Target className={cls} />;
      case 'award': return <Award className={cls} />;
      case 'eye': return <Eye className={cls} />;
      default: return <HelpCircle className={cls} />;
    }
  };

  return (
    <div id="trophy-room" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl bg-zinc-900/90 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Award className="text-violet-400 w-8 h-8 animate-bounce" />
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Trophy Room</h2>
              <p className="text-xs text-zinc-400">Complete challenges to unlock unique achievements</p>
            </div>
          </div>
          <button
            onClick={() => { audio.playClick(); onClose(); }}
            className="text-zinc-400 hover:text-white transition bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-xl text-sm"
          >
            Close
          </button>
        </div>

        {/* Progress bar */}
        <div className="px-6 py-4 bg-zinc-950/40 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1">
            <div className="flex justify-between text-xs font-semibold text-zinc-400 mb-1.5">
              <span>UNLOCKED TROPHIES</span>
              <span className="text-violet-400 font-bold">{unlockedCount} / {achievements.length} ({progressPercent}%)</span>
            </div>
            <div className="w-full bg-zinc-800 h-2.5 rounded-full overflow-hidden">
              <div 
                className="bg-gradient-to-r from-violet-500 to-indigo-500 h-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* List of achievements */}
        <div className="p-6 overflow-y-auto flex-1 space-y-3.5">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`p-4 rounded-2xl border transition duration-200 flex items-center gap-4 ${
                ach.unlocked 
                  ? 'bg-zinc-950/50 border-violet-500/20 hover:border-violet-500/40' 
                  : 'bg-zinc-950/20 border-zinc-800/60 opacity-60'
              }`}
            >
              {/* Icon Container */}
              <div className={`p-3 rounded-xl border flex items-center justify-center ${
                ach.unlocked
                  ? 'bg-violet-500/10 border-violet-500/20 shadow-[0_0_15px_rgba(139,92,246,0.1)]'
                  : 'bg-zinc-900 border-zinc-800'
              }`}>
                {getIcon(ach.icon, ach.unlocked)}
              </div>

              {/* Title & Description */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className={`text-sm font-bold truncate ${ach.unlocked ? 'text-white' : 'text-zinc-500'}`}>
                    {ach.title}
                  </h3>
                  {ach.unlocked && (
                    <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded-full">
                      <CheckCircle className="w-3 h-3" />
                      Unlocked
                    </span>
                  )}
                </div>
                <p className={`text-xs mt-1 leading-relaxed ${ach.unlocked ? 'text-zinc-400' : 'text-zinc-600'}`}>
                  {ach.description}
                </p>
                {ach.unlocked && ach.unlockedAt && (
                  <span className="text-[10px] text-zinc-600 block mt-1 font-mono">
                    Unlocked: {new Date(ach.unlockedAt).toLocaleDateString()}
                  </span>
                )}
              </div>

              {/* Lock state indicators */}
              <div className="flex-shrink-0">
                {!ach.unlocked && (
                  <div className="p-2 bg-zinc-900/80 border border-zinc-800/80 rounded-lg">
                    <Lock className="w-4 h-4 text-zinc-600" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
