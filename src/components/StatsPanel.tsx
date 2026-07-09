/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GameStats } from '../types';
import { Trophy, Flame, Play, Clock, Target, ShieldAlert, Award } from 'lucide-react';
import { audio } from './AudioEngine';

interface StatsPanelProps {
  stats: GameStats;
  onClose: () => void;
  onReset: () => void;
}

export const StatsPanel: React.FC<StatsPanelProps> = ({ stats, onClose, onReset }) => {
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainingSecs = secs % 60;
    return `${mins}m ${remainingSecs}s`;
  };

  const winRatio = stats.vsAiWins + stats.vsAiLosses > 0
    ? Math.round((stats.vsAiWins / (stats.vsAiWins + stats.vsAiLosses)) * 100)
    : 0;

  const handleReset = () => {
    audio.playClick();
    if (confirm('Are you sure you want to reset all your statistics and high scores? This action cannot be undone.')) {
      onReset();
    }
  };

  const statItems = [
    {
      id: 'high-score',
      label: 'High Score (Single)',
      value: stats.singlePlayerHighScore,
      icon: <Trophy className="text-amber-400 w-5 h-5" />,
      color: 'border-amber-500/20 bg-amber-500/5',
    },
    {
      id: 'games-played',
      label: 'Games Played',
      value: stats.gamesPlayed,
      icon: <Play className="text-sky-400 w-5 h-5" />,
      color: 'border-sky-500/20 bg-sky-500/5',
    },
    {
      id: 'ai-wins',
      label: 'VS AI Wins',
      value: stats.vsAiWins,
      icon: <Award className="text-emerald-400 w-5 h-5" />,
      color: 'border-emerald-500/20 bg-emerald-500/5',
    },
    {
      id: 'ai-win-ratio',
      label: 'AI Win Ratio',
      value: `${winRatio}%`,
      icon: <Target className="text-violet-400 w-5 h-5" />,
      color: 'border-violet-500/20 bg-violet-500/5',
    },
    {
      id: 'food-eaten',
      label: 'Total Food Eaten',
      value: stats.totalFoodEaten,
      icon: <Flame className="text-orange-400 w-5 h-5" />,
      color: 'border-orange-500/20 bg-orange-500/5',
    },
    {
      id: 'playtime',
      label: 'Total Playtime',
      value: formatTime(stats.totalPlayTime),
      icon: <Clock className="text-zinc-400 w-5 h-5" />,
      color: 'border-zinc-500/20 bg-zinc-500/5',
    },
  ];

  return (
    <div id="stats-panel" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-2xl bg-zinc-900/90 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="text-amber-400 w-8 h-8 animate-pulse" />
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Leaderboard & Stats</h2>
              <p className="text-xs text-zinc-400">Your personal galactic performance records</p>
            </div>
          </div>
          <button
            onClick={() => { audio.playClick(); onClose(); }}
            className="text-zinc-400 hover:text-white transition bg-zinc-800 hover:bg-zinc-700 px-4 py-2 rounded-xl text-sm"
          >
            Close
          </button>
        </div>

        {/* Stats Grid */}
        <div className="p-6 overflow-y-auto flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {statItems.map((item) => (
            <div
              key={item.id}
              className={`p-5 rounded-2xl border flex items-center justify-between gap-4 transition hover:scale-[1.02] ${item.color}`}
            >
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-zinc-400 tracking-wider uppercase mb-1">{item.label}</span>
                <span className="text-3xl font-black text-white tracking-tight">{item.value}</span>
              </div>
              <div className="p-3 bg-zinc-950/40 border border-white/5 rounded-xl">
                {item.icon}
              </div>
            </div>
          ))}

          {/* Versus Stats Section */}
          <div className="col-span-1 sm:col-span-2 mt-4 p-5 rounded-2xl border border-zinc-800 bg-zinc-950/40">
            <h3 className="text-sm font-bold text-zinc-300 mb-3 uppercase tracking-wider">Versus Mode History</h3>
            <div className="grid grid-cols-2 gap-4 text-center">
              <div className="p-3 bg-emerald-950/20 border border-emerald-900/30 rounded-xl">
                <p className="text-xs text-zinc-400">P1 (Emerald) Wins</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">{stats.versusP1Wins}</p>
              </div>
              <div className="p-3 bg-violet-950/20 border border-violet-900/30 rounded-xl">
                <p className="text-xs text-zinc-400">P2 (Purple) Wins</p>
                <p className="text-2xl font-black text-violet-400 mt-1">{stats.versusP2Wins}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-6 border-t border-zinc-800 bg-zinc-950/50 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 text-rose-400 hover:text-rose-300 transition text-xs border border-rose-500/20 hover:border-rose-500/50 bg-rose-500/5 px-4 py-2.5 rounded-xl w-full sm:w-auto justify-center"
          >
            <ShieldAlert className="w-4 h-4" />
            Reset All Game Progress
          </button>
          <p className="text-[10px] text-zinc-500">
            Sleek Neon Serpent &copy; 2026. All stats are safely synchronized in the browser cache.
          </p>
        </div>
      </div>
    </div>
  );
};
