/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Difficulty } from '../types';
import { Settings, Volume2, VolumeX, Flame, Zap, Compass, HelpCircle } from 'lucide-react';
import { audio } from './AudioEngine';

interface SettingsPanelProps {
  difficulty: Difficulty;
  onChangeDifficulty: (diff: Difficulty) => void;
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
  difficulty,
  onChangeDifficulty,
  muted,
  onToggleMute,
  onClose,
}) => {
  const handleDifficulty = (diff: Difficulty) => {
    audio.playClick();
    onChangeDifficulty(diff);
  };

  const handleMute = () => {
    audio.playClick();
    onToggleMute();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Settings className="text-violet-400 w-6 h-6 animate-spin-slow" />
            <div>
              <h2 className="text-xl font-bold text-white">Simulation Core Config</h2>
              <p className="text-xs text-zinc-400">Tweak audio and simulation velocity</p>
            </div>
          </div>
          <button
            onClick={() => { audio.playClick(); onClose(); }}
            className="text-zinc-400 hover:text-white transition bg-zinc-800 hover:bg-zinc-700 px-3.5 py-1.5 rounded-lg text-xs font-semibold"
          >
            Close
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Audio Controls */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Synthesizer Level</label>
            <button
              onClick={handleMute}
              className={`w-full flex items-center justify-between p-4 rounded-xl border transition ${
                muted
                  ? 'border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:bg-zinc-950/40'
                  : 'border-violet-500/20 bg-violet-500/5 text-white hover:bg-violet-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                {muted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
                <div className="text-left">
                  <p className="text-sm font-bold">{muted ? 'Chiptune Synth Muted' : 'Procedural Audio Active'}</p>
                  <p className="text-xs text-zinc-400">{muted ? 'Silence across the grid' : 'Continuous baseline and ticks active'}</p>
                </div>
              </div>
              <div className={`w-10 h-6 rounded-full p-1 transition ${muted ? 'bg-zinc-800' : 'bg-violet-500'}`}>
                <div className={`w-4 h-4 rounded-full bg-white transition-transform ${muted ? '' : 'translate-x-4'}`} />
              </div>
            </button>
          </div>

          {/* AI / Game Difficulty Speed */}
          <div className="space-y-3">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Game Speed & AI Intellect</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleDifficulty('easy')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition ${
                  difficulty === 'easy'
                    ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400'
                    : 'border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:bg-zinc-950/40'
                }`}
              >
                <Compass className="w-5 h-5" />
                <span className="text-xs font-bold">Easy</span>
                <span className="text-[9px] text-zinc-500">Normal speed</span>
              </button>
              <button
                onClick={() => handleDifficulty('medium')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition ${
                  difficulty === 'medium'
                    ? 'border-violet-500/30 bg-violet-500/5 text-violet-400'
                    : 'border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:bg-zinc-950/40'
                }`}
              >
                <Zap className="w-5 h-5" />
                <span className="text-xs font-bold">Medium</span>
                <span className="text-[9px] text-zinc-500">BFS solver</span>
              </button>
              <button
                onClick={() => handleDifficulty('hard')}
                className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition ${
                  difficulty === 'hard'
                    ? 'border-rose-500/30 bg-rose-500/5 text-rose-400'
                    : 'border-zinc-800 bg-zinc-950/20 text-zinc-400 hover:bg-zinc-950/40'
                }`}
              >
                <Flame className="w-5 h-5" />
                <span className="text-xs font-bold">Hard</span>
                <span className="text-[9px] text-zinc-500">Anti-Trap AI</span>
              </button>
            </div>
          </div>

          {/* Instructions Box */}
          <div className="p-4 bg-zinc-950/40 border border-zinc-800/60 rounded-xl space-y-2">
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-violet-400" />
              Keyboard Map Instructions
            </h3>
            <ul className="text-[11px] text-zinc-400 space-y-1 font-mono">
              <li><strong className="text-zinc-200">Player 1 (Green):</strong> WASD / Arrow Keys</li>
              <li><strong className="text-zinc-200">Player 2 (Purple):</strong> IJKL (Versus Mode)</li>
              <li><strong className="text-zinc-200">Escape / P:</strong> Pause / Resume</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
