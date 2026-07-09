/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type GameMode = 'single' | 'ai' | 'versus';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameState = 'menu' | 'playing' | 'paused' | 'gameover';

export interface Position {
  x: number;
  y: number;
}

export interface Snake {
  id: string;
  name: string;
  color: string;
  glowColor: string;
  segments: Position[];
  direction: Position;
  nextDirection: Position;
  score: number;
  isAlive: boolean;
  isAI: boolean;
}

export interface Food {
  position: Position;
  type: 'regular' | 'golden';
  expiresAt?: number; // for golden food
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
  decay: number;
}

export interface GameStats {
  gamesPlayed: number;
  singlePlayerHighScore: number;
  vsAiWins: number;
  vsAiLosses: number;
  versusP1Wins: number;
  versusP2Wins: number;
  totalFoodEaten: number;
  totalGoldenEaten: number;
  totalPlayTime: number; // in seconds
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string;
  icon: string;
}
