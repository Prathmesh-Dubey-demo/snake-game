/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GameMode, Difficulty, GameState, Position, Snake, Food, GameStats, Achievement } from './types';
import { GameBoard } from './components/GameBoard';
import { StatsPanel } from './components/StatsPanel';
import { TrophyRoom } from './components/TrophyRoom';
import { SettingsPanel } from './components/SettingsPanel';
import { audio } from './components/AudioEngine';
import { Trophy, Award, Settings, Play, Gamepad2, Volume2, VolumeX, RefreshCw, Zap, Plus, Flame, Sparkles } from 'lucide-react';

const GRID_COLS = 32;
const GRID_ROWS = 18;

const INITIAL_STATS: GameStats = {
  gamesPlayed: 0,
  singlePlayerHighScore: 0,
  vsAiWins: 0,
  vsAiLosses: 0,
  versusP1Wins: 0,
  versusP2Wins: 0,
  totalFoodEaten: 0,
  totalGoldenEaten: 0,
  totalPlayTime: 0,
};

const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first-bite', title: 'First Bite', description: 'Harvest your first neon energy core.', unlocked: false, icon: 'flame' },
  { id: 'golden-glory', title: 'Golden Glory', description: 'Absorb a volatile glowing golden star before it expires.', unlocked: false, icon: 'target' },
  { id: 'ai-slayer', title: 'AI Annihilator', description: 'Defeat the synthetic intelligence opponent in an AI battle.', unlocked: false, icon: 'award' },
  { id: 'immortal-serpent', title: 'Immortal Serpent', description: 'Attain a massive length of 30 segments in single player mode.', unlocked: false, icon: 'trophy' },
  { id: 'speed-demon', title: 'Speed Demon', description: 'Launch a hard mode grid and reach a score of 15.', unlocked: false, icon: 'eye' }
];

const LOCAL_STATS_KEY = 'sleek_neon_serpent_stats_v1';
const LOCAL_ACHIEVEMENTS_KEY = 'sleek_neon_serpent_ach_v1';
const LOCAL_MUTED_KEY = 'sleek_neon_serpent_muted_v1';
const LOCAL_NAME_KEY = 'sleek_neon_serpent_name_v1';

export default function App() {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [gameMode, setGameMode] = useState<GameMode>('single');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [playerName, setPlayerName] = useState('Challenger');
  const [snakes, setSnakes] = useState<Snake[]>([]);
  const [food, setFood] = useState<Food | null>(null);
  
  // UI Panels
  const [activePanel, setActivePanel] = useState<'none' | 'stats' | 'trophy' | 'settings'>('none');
  const [muted, setMuted] = useState(false);
  const [gameoverReason, setGameoverReason] = useState('');

  // Achievements toast state
  const [activeToast, setActiveToast] = useState<string | null>(null);

  // Persistent stats
  const [stats, setStats] = useState<GameStats>(INITIAL_STATS);
  const [achievements, setAchievements] = useState<Achievement[]>(INITIAL_ACHIEVEMENTS);

  // FX trigger states
  const [particleBurst, setParticleBurst] = useState<{ x: number; y: number; color: string; count: number } | null>(null);
  const [screenShake, setScreenShake] = useState(false);

  // Timers and counters
  const playTimeIntervalRef = useRef<any>(null);

  // 1. Load LocalStorage configs
  useEffect(() => {
    const savedStats = localStorage.getItem(LOCAL_STATS_KEY);
    if (savedStats) {
      try { setStats(JSON.parse(savedStats)); } catch (e) {}
    }
    const savedAch = localStorage.getItem(LOCAL_ACHIEVEMENTS_KEY);
    if (savedAch) {
      try { setAchievements(JSON.parse(savedAch)); } catch (e) {}
    }
    const savedMuted = localStorage.getItem(LOCAL_MUTED_KEY);
    if (savedMuted) {
      const isMuted = savedMuted === 'true';
      setMuted(isMuted);
      audio.setMute(isMuted);
    }
    const savedName = localStorage.getItem(LOCAL_NAME_KEY);
    if (savedName) {
      setPlayerName(savedName);
    }
  }, []);

  // Save Name callback
  const handleNameChange = (name: string) => {
    setPlayerName(name);
    localStorage.setItem(LOCAL_NAME_KEY, name);
  };

  // Toggle Mute callback
  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    audio.setMute(nextMuted);
    localStorage.setItem(LOCAL_MUTED_KEY, String(nextMuted));
  };

  // Change Difficulty callback
  const handleDifficultyChange = (diff: Difficulty) => {
    setDifficulty(diff);
  };

  // Helper to trigger achievement unlock
  const unlockAchievement = (id: string) => {
    let updated = false;
    const nextAch = achievements.map((ach) => {
      if (ach.id === id && !ach.unlocked) {
        ach.unlocked = true;
        ach.unlockedAt = new Date().toISOString();
        updated = true;
        setActiveToast(ach.title);
        audio.playAchievement();
        setTimeout(() => setActiveToast(null), 4000);
      }
      return ach;
    });

    if (updated) {
      setAchievements(nextAch);
      localStorage.setItem(LOCAL_ACHIEVEMENTS_KEY, JSON.stringify(nextAch));
    }
  };

  // Reset progress
  const handleResetProgress = () => {
    setStats(INITIAL_STATS);
    setAchievements(INITIAL_ACHIEVEMENTS);
    localStorage.removeItem(LOCAL_STATS_KEY);
    localStorage.removeItem(LOCAL_ACHIEVEMENTS_KEY);
  };

  // Calculate speed based on difficulty and score
  const getSpeed = () => {
    let baseSpeed = 100;
    switch (difficulty) {
      case 'easy':
        baseSpeed = 140;
        break;
      case 'hard':
        baseSpeed = 75;
        break;
      case 'medium':
      default:
        baseSpeed = 105;
        break;
    }

    // Find highest score among the snakes
    const maxScore = snakes.length > 0 ? Math.max(...snakes.map((s) => s.score), 0) : 0;

    // For every 10 points (1 regular food), decrease interval by 3ms
    // Set a floor of 40ms to keep the grid speed playable and high performance
    const speedBoost = Math.floor(maxScore / 10) * 3;
    return Math.max(45, baseSpeed - speedBoost);
  };

  // Initialize Game Session
  const initGame = (mode: GameMode) => {
    audio.playClick();
    setGameMode(mode);
    setGameoverReason('');

    // Setup snakes
    const tempSnakes: Snake[] = [];

    // Player 1: Emerald Green
    tempSnakes.push({
      id: 'p1',
      name: playerName || 'Player 1',
      color: '#10b981', // emerald green
      glowColor: 'rgba(16, 185, 129, 0.4)',
      segments: [
        { x: 8, y: 9 },
        { x: 7, y: 9 },
        { x: 6, y: 9 },
      ],
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      score: 0,
      isAlive: true,
      isAI: false,
    });

    if (mode === 'versus') {
      // Player 2: Violet Purple
      tempSnakes.push({
        id: 'p2',
        name: 'Player 2',
        color: '#8b5cf6', // violet purple
        glowColor: 'rgba(139, 92, 246, 0.4)',
        segments: [
          { x: 24, y: 9 },
          { x: 25, y: 9 },
          { x: 26, y: 9 },
        ],
        direction: { x: -1, y: 0 },
        nextDirection: { x: -1, y: 0 },
        score: 0,
        isAlive: true,
        isAI: false,
      });
    } else if (mode === 'ai') {
      // AI Snake: Cyber Cyan
      tempSnakes.push({
        id: 'ai',
        name: 'C-AI bot',
        color: '#06b6d4', // cyan
        glowColor: 'rgba(6, 182, 212, 0.4)',
        segments: [
          { x: 24, y: 9 },
          { x: 25, y: 9 },
          { x: 26, y: 9 },
        ],
        direction: { x: -1, y: 0 },
        nextDirection: { x: -1, y: 0 },
        score: 0,
        isAlive: true,
        isAI: true,
      });
    }

    setSnakes(tempSnakes);
    
    // Spawn initial food
    const initialFoodPos = getSafeSpawnPosition(tempSnakes);
    setFood({
      position: initialFoodPos,
      type: 'regular',
    });

    setGameState('playing');
    audio.startMusic();

    // Increment lifetime games played
    const nextStats = { ...stats, gamesPlayed: stats.gamesPlayed + 1 };
    setStats(nextStats);
    localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(nextStats));
  };

  // Keep track of lifetime playtime when playing
  useEffect(() => {
    if (gameState === 'playing') {
      playTimeIntervalRef.current = setInterval(() => {
        setStats((prev) => {
          const updated = { ...prev, totalPlayTime: prev.totalPlayTime + 1 };
          localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
          return updated;
        });
      }, 1000);
    } else {
      if (playTimeIntervalRef.current) {
        clearInterval(playTimeIntervalRef.current);
      }
    }
    return () => clearInterval(playTimeIntervalRef.current);
  }, [gameState]);

  // Keyboard control listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'playing') {
        if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
          // If paused, resume
          if (gameState === 'paused') {
            audio.playClick();
            setGameState('playing');
          }
        }
        return;
      }

      setSnakes((prevSnakes) => {
        return prevSnakes.map((snake) => {
          let nextDir = { ...snake.nextDirection };

          if (snake.id === 'p1') {
            // Player 1: WASD & Arrow keys
            switch (e.key.toLowerCase()) {
              case 'w':
              case 'arrowup':
                if (snake.direction.y === 0) nextDir = { x: 0, y: -1 };
                break;
              case 's':
              case 'arrowdown':
                if (snake.direction.y === 0) nextDir = { x: 0, y: 1 };
                break;
              case 'a':
              case 'arrowleft':
                if (snake.direction.x === 0) nextDir = { x: -1, y: 0 };
                break;
              case 'd':
              case 'arrowright':
                if (snake.direction.x === 0) nextDir = { x: 1, y: 0 };
                break;
            }
          } else if (snake.id === 'p2') {
            // Player 2: IJKL keys
            switch (e.key.toLowerCase()) {
              case 'i':
                if (snake.direction.y === 0) nextDir = { x: 0, y: -1 };
                break;
              case 'k':
                if (snake.direction.y === 0) nextDir = { x: 0, y: 1 };
                break;
              case 'j':
                if (snake.direction.x === 0) nextDir = { x: -1, y: 0 };
                break;
              case 'l':
                if (snake.direction.x === 0) nextDir = { x: 1, y: 0 };
                break;
            }
          }

          return { ...snake, nextDirection: nextDir };
        });
      });

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        audio.playClick();
        setGameState('paused');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  // BFS pathfinding helper for AI
  const findPathBFS = (start: Position, target: Position, obstacles: Set<string>): Position[] | null => {
    const queue: { pos: Position; path: Position[] }[] = [{ pos: start, path: [] }];
    const visited = new Set<string>();
    visited.add(`${start.x},${start.y}`);

    const directions = [
      { x: 0, y: -1 }, // UP
      { x: 0, y: 1 },  // DOWN
      { x: -1, y: 0 }, // LEFT
      { x: 1, y: 0 }   // RIGHT
    ];

    while (queue.length > 0) {
      const { pos, path } = queue.shift()!;
      if (pos.x === target.x && pos.y === target.y) {
        return path;
      }

      for (const dir of directions) {
        const nextX = pos.x + dir.x;
        const nextY = pos.y + dir.y;

        if (nextX < 0 || nextX >= GRID_COLS || nextY < 0 || nextY >= GRID_ROWS) continue;

        const key = `${nextX},${nextY}`;
        if (!obstacles.has(key) && !visited.has(key)) {
          visited.add(key);
          queue.push({
            pos: { x: nextX, y: nextY },
            path: [...path, dir]
          });
        }
      }
    }

    return null;
  };

  // Get safe position on the grid away from all snakes
  const getSafeSpawnPosition = (currentSnakes: Snake[]): Position => {
    const snakeCells = new Set<string>();
    currentSnakes.forEach((s) => {
      s.segments.forEach((seg) => {
        snakeCells.add(`${seg.x},${seg.y}`);
      });
    });

    let spawned = false;
    let pos = { x: 0, y: 0 };
    let attempts = 0;

    while (!spawned && attempts < 200) {
      attempts++;
      const rx = Math.floor(Math.random() * GRID_COLS);
      const ry = Math.floor(Math.random() * GRID_ROWS);
      const key = `${rx},${ry}`;
      if (!snakeCells.has(key)) {
        pos = { x: rx, y: ry };
        spawned = true;
      }
    }

    // fallback
    if (!spawned) {
      pos = { x: 2, y: 2 };
    }

    return pos;
  };

  // Core Game Loop simulation step
  const gameTick = () => {
    if (gameState !== 'playing') return;

    setSnakes((currentSnakes) => {
      if (currentSnakes.some((s) => !s.isAlive)) return currentSnakes;

      // 1. Gather all obstacles
      const obstacles = new Set<string>();
      currentSnakes.forEach((snake) => {
        snake.segments.forEach((seg) => {
          obstacles.add(`${seg.x},${seg.y}`);
        });
      });

      // 2. Pre-compute AI moves
      const updatedSnakes = currentSnakes.map((snake) => {
        if (!snake.isAI) {
          // Player snakes commit their buffer direction
          return { ...snake, direction: snake.nextDirection };
        }

        // AI Snake decision tree
        const head = snake.segments[0];
        const directions = [
          { x: 0, y: -1 }, // UP
          { x: 0, y: 1 },  // DOWN
          { x: -1, y: 0 }, // LEFT
          { x: 1, y: 0 }   // RIGHT
        ];

        // Filter for neighbors that don't crash into borders or other segments
        const safeDirections = directions.filter((dir) => {
          const nx = head.x + dir.x;
          const ny = head.y + dir.y;
          if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) return false;
          return !obstacles.has(`${nx},${ny}`);
        });

        if (safeDirections.length === 0) {
          // Doom case - keep current direction
          return snake;
        }

        let chosenDir = safeDirections[0]; // fallback

        // Easy AI: randomly strolls
        if (difficulty === 'easy') {
          if (Math.random() < 0.25) {
            chosenDir = safeDirections[Math.floor(Math.random() * safeDirections.length)];
          } else if (food) {
            // slightly gravitate towards food
            const sorted = safeDirections.sort((a, b) => {
              const distA = Math.abs(head.x + a.x - food.position.x) + Math.abs(head.y + a.y - food.position.y);
              const distB = Math.abs(head.x + b.x - food.position.x) + Math.abs(head.y + b.y - food.position.y);
              return distA - distB;
            });
            chosenDir = sorted[0];
          }
        } 
        // Medium AI: pure BFS pathfinder
        else if (difficulty === 'medium' && food) {
          // BFS path to food (treat obstacles excluding AI's own tail which moves away)
          const customObstacles = new Set(obstacles);
          // remove tail segment so AI knows it is moving out of the way
          const tail = snake.segments[snake.segments.length - 1];
          customObstacles.delete(`${tail.x},${tail.y}`);

          const path = findPathBFS(head, food.position, customObstacles);
          if (path && path.length > 0) {
            chosenDir = path[0];
          } else {
            // fallback to closest safe neighbor
            const sorted = safeDirections.sort((a, b) => {
              const distA = Math.abs(head.x + a.x - food.position.x) + Math.abs(head.y + a.y - food.position.y);
              const distB = Math.abs(head.x + b.x - food.position.x) + Math.abs(head.y + b.y - food.position.y);
              return distA - distB;
            });
            chosenDir = sorted[0];
          }
        }
        // Hard AI: Smart Anti-Trap BFS
        else if (difficulty === 'hard' && food) {
          const customObstacles = new Set(obstacles);
          const tail = snake.segments[snake.segments.length - 1];
          customObstacles.delete(`${tail.x},${tail.y}`);

          const pathToFood = findPathBFS(head, food.position, customObstacles);
          let safePathFound = false;

          if (pathToFood && pathToFood.length > 0) {
            // Simulate taking the step
            const simHead = { x: head.x + pathToFood[0].x, y: head.y + pathToFood[0].y };
            
            // Create simulated snake body
            const simSegments = [simHead, ...snake.segments.slice(0, -1)];
            const simObstacles = new Set(obstacles);
            simSegments.forEach(s => simObstacles.add(`${s.x},${s.y}`));
            // free new tail
            const simTail = simSegments[simSegments.length - 1];
            simObstacles.delete(`${simTail.x},${simTail.y}`);

            // Can simulated snake still find its tail?
            const pathToTail = findPathBFS(simHead, simTail, simObstacles);
            if (pathToTail) {
              chosenDir = pathToFood[0];
              safePathFound = true;
            }
          }

          if (!safePathFound) {
            // If going directly to food is unsafe or blocked, follow own tail
            const pathToTail = findPathBFS(head, tail, customObstacles);
            if (pathToTail && pathToTail.length > 0) {
              chosenDir = pathToTail[0];
            } else {
              // fallback to longest-surviving open cell neighbor
              const sortedBySafety = safeDirections.sort((a, b) => {
                // simple heuristic: prefer direction with more open neighboring space
                const getOpenSpaceCount = (pos: Position) => {
                  return directions.filter(d => {
                    const nx = pos.x + d.x;
                    const ny = pos.y + d.y;
                    return nx >= 0 && nx < GRID_COLS && ny >= 0 && ny < GRID_ROWS && !obstacles.has(`${nx},${ny}`);
                  }).length;
                };
                return getOpenSpaceCount({ x: head.x + b.x, y: head.y + b.y }) - getOpenSpaceCount({ x: head.x + a.x, y: head.y + a.y });
              });
              chosenDir = sortedBySafety[0] || snake.direction;
            }
          }
        }

        return { ...snake, direction: chosenDir, nextDirection: chosenDir };
      });

      // 3. Move heads & evaluate collisions
      let foodEaten = false;
      let goldenEaten = false;
      let foodPos = food ? food.position : { x: 0, y: 0 };
      let foodType = food ? food.type : 'regular';

      const nextSnakesState = updatedSnakes.map((snake) => {
        const head = snake.segments[0];
        const nextHead = {
          x: head.x + snake.direction.x,
          y: head.y + snake.direction.y,
        };

        // Collision Check: Boundaries
        if (nextHead.x < 0 || nextHead.x >= GRID_COLS || nextHead.y < 0 || nextHead.y >= GRID_ROWS) {
          return { ...snake, isAlive: false };
        }

        // Collision Check: Snake parts
        let collided = false;
        updatedSnakes.forEach((otherSnake) => {
          otherSnake.segments.forEach((segment, idx) => {
            // If checking self, allow hitting tail segment ONLY if tail is moving out
            // (i.e. did not eat food). But to keep it robust and classic, collision with any segment kills.
            if (segment.x === nextHead.x && segment.y === nextHead.y) {
              collided = true;
            }
          });
        });

        if (collided) {
          return { ...snake, isAlive: false };
        }

        // Move Forward
        const newSegments = [nextHead, ...snake.segments];

        // Check Food
        if (nextHead.x === foodPos.x && nextHead.y === foodPos.y) {
          foodEaten = true;
          if (foodType === 'golden') {
            goldenEaten = true;
          }
          // Grow segment (do not pop tail)
        } else {
          newSegments.pop();
        }

        const addedScore = foodEaten ? (foodType === 'golden' ? 30 : 10) : 0;

        return {
          ...snake,
          segments: newSegments,
          score: snake.score + addedScore,
        };
      });

      // 4. Handle food consumption side effects
      if (foodEaten) {
        if (goldenEaten) {
          audio.playEatGolden();
          setParticleBurst({ x: foodPos.x, y: foodPos.y, color: '#fbbf24', count: 32 });
          // Update stats
          setStats((prev) => {
            const updated = { ...prev, totalGoldenEaten: prev.totalGoldenEaten + 1, totalFoodEaten: prev.totalFoodEaten + 1 };
            localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
            return updated;
          });
          unlockAchievement('golden-glory');
        } else {
          audio.playEatRegular();
          setParticleBurst({ x: foodPos.x, y: foodPos.y, color: '#10b981', count: 16 });
          // Update stats
          setStats((prev) => {
            const updated = { ...prev, totalFoodEaten: prev.totalFoodEaten + 1 };
            localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
            return updated;
          });
          unlockAchievement('first-bite');
        }

        // Check high score and length achievements for P1
        const p1 = nextSnakesState.find(s => s.id === 'p1');
        if (p1) {
          if (p1.score > stats.singlePlayerHighScore && gameMode === 'single') {
            setStats((prev) => {
              const updated = { ...prev, singlePlayerHighScore: p1.score };
              localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
              return updated;
            });
          }

          if (p1.segments.length >= 30) {
            unlockAchievement('immortal-serpent');
          }

          if (difficulty === 'hard' && p1.score >= 150) {
            unlockAchievement('speed-demon');
          }
        }

        // Spawn new food
        const nextFoodPos = getSafeSpawnPosition(nextSnakesState);
        // 10% chance to spawn golden food
        const isGolden = Math.random() < 0.15;
        setFood({
          position: nextFoodPos,
          type: isGolden ? 'golden' : 'regular',
        });
      }

      // 5. Evaluate if any snake crashed & trigger game over
      const deadSnake = nextSnakesState.find((s) => !s.isAlive);
      if (deadSnake) {
        audio.playCrash();
        setScreenShake(true);
        audio.stopMusic();

        // Generate dynamic GameOver explanation
        let explanation = '';
        if (gameMode === 'single') {
          explanation = `The simulation collapsed. You reached a final score of ${deadSnake.score}.`;
        } else if (gameMode === 'ai') {
          const aiSnake = nextSnakesState.find(s => s.id === 'ai');
          const p1Snake = nextSnakesState.find(s => s.id === 'p1');
          if (!p1Snake?.isAlive) {
            explanation = `P1 crashed! The synthetic opponent wins. Score: ${p1Snake?.score} - ${aiSnake?.score}`;
            setStats((prev) => {
              const updated = { ...prev, vsAiLosses: prev.vsAiLosses + 1 };
              localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
              return updated;
            });
          } else {
            explanation = `Success! The synthetic bot collapsed. You win! Score: ${p1Snake?.score} - ${aiSnake?.score}`;
            setStats((prev) => {
              const updated = { ...prev, vsAiWins: prev.vsAiWins + 1 };
              localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
              return updated;
            });
            unlockAchievement('ai-slayer');
          }
        } else {
          // Versus 1v1
          const p1Snake = nextSnakesState.find(s => s.id === 'p1');
          const p2Snake = nextSnakesState.find(s => s.id === 'p2');
          if (!p1Snake?.isAlive && !p2Snake?.isAlive) {
            explanation = `Draw! Both pilots collapsed at the exact same tick.`;
          } else if (!p1Snake?.isAlive) {
            explanation = `Player 2 (Violet) wins the skirmish! Score: ${p1Snake?.score} - ${p2Snake?.score}`;
            setStats((prev) => {
              const updated = { ...prev, versusP2Wins: prev.versusP2Wins + 1 };
              localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
              return updated;
            });
          } else {
            explanation = `Player 1 (Green) wins the skirmish! Score: ${p1Snake?.score} - ${p2Snake?.score}`;
            setStats((prev) => {
              const updated = { ...prev, versusP1Wins: prev.versusP1Wins + 1 };
              localStorage.setItem(LOCAL_STATS_KEY, JSON.stringify(updated));
              return updated;
            });
          }
        }

        setGameoverReason(explanation);
        setGameState('gameover');
      }

      return nextSnakesState;
    });
  };

  // Game Loop Ticks Trigger
  useEffect(() => {
    if (gameState !== 'playing') return;

    const interval = setInterval(() => {
      gameTick();
    }, getSpeed());

    return () => clearInterval(interval);
  }, [gameState, snakes, food, difficulty]);

  // Clean screen shake
  useEffect(() => {
    if (screenShake) {
      const t = setTimeout(() => setScreenShake(false), 500);
      return () => clearTimeout(t);
    }
  }, [screenShake]);

  return (
    <div id="game-app-shell" className="min-h-screen bg-zinc-950 text-white flex flex-col font-sans selection:bg-violet-500/30 overflow-hidden">
      
      {/* Background Neon Grid Decoration */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.02] bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px]" />

      {/* Header Bar */}
      <header className="p-4 md:p-6 border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(16,185,129,0.3)]">
            <span className="text-xl">🐍</span>
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight bg-gradient-to-r from-emerald-400 via-teal-400 to-indigo-400 bg-clip-text text-transparent uppercase">
              Neon Serpent
            </h1>
            <p className="text-[10px] text-zinc-500 font-mono">STANDALONE RETRO CHIPTUNE GRID</p>
          </div>
        </div>

        {/* Global actions */}
        <div className="flex items-center gap-2">
          {/* Direct Speed Selectors in Menu Bar */}
          <div className="hidden md:flex items-center bg-zinc-950 border border-zinc-800 rounded-xl p-1 gap-0.5">
            <span className="text-[9px] font-bold text-zinc-500 uppercase px-2 font-mono select-none">Base Speed:</span>
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => (
              <button
                key={diff}
                onClick={() => { audio.playClick(); setDifficulty(diff); }}
                className={`text-[10px] font-black uppercase px-2.5 py-1.5 rounded-lg transition-all ${
                  difficulty === diff
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : 'border border-transparent text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                {diff}
              </button>
            ))}
          </div>

          <div className="flex md:hidden items-center bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-1.5 gap-1.5">
            <span className="text-[9px] font-bold text-zinc-500 uppercase font-mono select-none">SPD:</span>
            <select
              value={difficulty}
              onChange={(e) => { audio.playClick(); setDifficulty(e.target.value as Difficulty); }}
              className="bg-transparent text-[10px] font-bold text-emerald-400 focus:outline-none uppercase cursor-pointer"
            >
              <option value="easy" className="bg-zinc-900 text-zinc-100">Easy</option>
              <option value="medium" className="bg-zinc-900 text-zinc-100">Medium</option>
              <option value="hard" className="bg-zinc-900 text-zinc-100">Hard</option>
            </select>
          </div>

          <button
            onClick={() => { audio.playClick(); handleToggleMute(); }}
            className={`p-2.5 rounded-xl border transition ${
              muted 
                ? 'border-rose-500/20 bg-rose-500/5 text-rose-400 hover:bg-rose-500/10' 
                : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
            title={muted ? "Unmute Audio" : "Mute Audio"}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => { audio.playClick(); setActivePanel('settings'); }}
            className="p-2.5 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition"
            title="Simulation Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Core Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 max-w-6xl mx-auto w-full relative z-10 overflow-y-auto">
        
        {/* Game State Machine Shell */}
        {gameState === 'menu' && (
          <div className="w-full max-w-lg bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-6 md:p-8 backdrop-blur-xl shadow-2xl flex flex-col items-center text-center relative overflow-hidden">
            
            {/* Ambient accent background glows */}
            <div className="absolute -top-24 -left-24 w-48 h-48 bg-emerald-500/10 blur-3xl rounded-full" />
            <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-violet-500/10 blur-3xl rounded-full" />

            <span className="text-5xl md:text-6xl animate-bounce mb-4">🐍</span>
            <h2 className="text-3xl font-black text-white tracking-tight uppercase">Neon Serpent</h2>
            <p className="text-xs text-zinc-400 max-w-md mt-2">
              Experience dynamic pathfinding AI, chiptune procedural sound, and tactical offline game modes.
            </p>

            {/* Challenger Nickname Input */}
            <div className="w-full mt-6 text-left space-y-2">
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Challenger Pilot Name</label>
              <input
                type="text"
                value={playerName}
                onChange={(e) => handleNameChange(e.target.value)}
                maxLength={12}
                className="w-full bg-zinc-950 border border-zinc-800 focus:border-emerald-500/40 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-emerald-500/30 transition placeholder-zinc-600"
                placeholder="Enter nickname..."
              />
            </div>

            {/* Play modes grid */}
            <div className="w-full mt-6 space-y-3">
              <button
                onClick={() => initGame('single')}
                className="w-full group flex items-center justify-between p-4 bg-gradient-to-r from-emerald-500/10 to-teal-500/10 hover:from-emerald-500/15 hover:to-teal-500/15 border border-emerald-500/20 hover:border-emerald-500/40 rounded-2xl transition shadow-lg text-emerald-400 text-sm font-bold"
              >
                <div className="flex items-center gap-3">
                  <Play className="w-5 h-5 text-emerald-400 group-hover:scale-110 transition" />
                  <div className="text-left">
                    <p className="text-sm font-black">SINGLE PLAYER</p>
                    <p className="text-[10px] text-zinc-400 font-normal">Survival simulation on standard grid</p>
                  </div>
                </div>
                <span className="text-xs text-emerald-500 font-mono">GO &rarr;</span>
              </button>

              <button
                onClick={() => initGame('ai')}
                className="w-full group flex items-center justify-between p-4 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 hover:from-cyan-500/15 hover:to-blue-500/15 border border-cyan-500/20 hover:border-cyan-500/40 rounded-2xl transition shadow-lg text-cyan-400 text-sm font-bold"
              >
                <div className="flex items-center gap-3">
                  <Gamepad2 className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition" />
                  <div className="text-left">
                    <p className="text-sm font-black">VS SYNTHETIC AI</p>
                    <p className="text-[10px] text-zinc-400 font-normal">Combat a smart grid-solving bot</p>
                  </div>
                </div>
                <span className="text-xs text-cyan-500 font-mono">GO &rarr;</span>
              </button>

              <button
                onClick={() => initGame('versus')}
                className="w-full group flex items-center justify-between p-4 bg-gradient-to-r from-violet-500/10 to-indigo-500/10 hover:from-violet-500/15 hover:to-indigo-500/15 border border-violet-500/20 hover:border-violet-500/40 rounded-2xl transition shadow-lg text-violet-400 text-sm font-bold"
              >
                <div className="flex items-center gap-3">
                  <RefreshCw className="w-5 h-5 text-violet-400 group-hover:scale-110 transition" />
                  <div className="text-left">
                    <p className="text-sm font-black">LOCAL VERSUS 1V1</p>
                    <p className="text-[10px] text-zinc-400 font-normal">Emerald (WASD) vs Purple (IJKL)</p>
                  </div>
                </div>
                <span className="text-xs text-violet-500 font-mono">GO &rarr;</span>
              </button>
            </div>

            {/* Extra Stats/Trophy Buttons */}
            <div className="grid grid-cols-2 gap-3 w-full mt-6 pt-6 border-t border-zinc-800">
              <button
                onClick={() => { audio.playClick(); setActivePanel('stats'); }}
                className="flex items-center justify-center gap-2 py-3 bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700 rounded-xl text-zinc-400 hover:text-white text-xs font-semibold transition"
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                Stats Cache
              </button>
              <button
                onClick={() => { audio.playClick(); setActivePanel('trophy'); }}
                className="flex items-center justify-center gap-2 py-3 bg-zinc-950 border border-zinc-800/80 hover:border-zinc-700 rounded-xl text-zinc-400 hover:text-white text-xs font-semibold transition"
              >
                <Award className="w-4 h-4 text-violet-400" />
                Trophy Room
              </button>
            </div>
          </div>
        )}

        {/* Playing & Paused States */}
        {(gameState === 'playing' || gameState === 'paused') && (
          <div className="w-full space-y-4">
            
            {/* Top Score banner */}
            <div className="flex flex-col sm:flex-row items-center justify-between bg-zinc-900 border border-zinc-800/60 p-4 rounded-2xl gap-3">
              <div className="flex items-center gap-4">
                <div className="px-3.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-400">
                  Mode: <span className="text-white font-bold uppercase">{gameMode}</span>
                </div>
                <div className="px-3.5 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs font-mono text-zinc-400 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Speed: <span className="text-white font-bold uppercase">{difficulty}</span>
                  <span className="text-emerald-400 font-bold">({getSpeed()}ms)</span>
                </div>
              </div>

              {/* Dynamic Scores */}
              <div className="flex items-center gap-6">
                {snakes.map((snake) => (
                  <div key={snake.id} className="flex items-center gap-2.5 font-mono">
                    <div 
                      className="w-3.5 h-3.5 rounded-full" 
                      style={{ 
                        backgroundColor: snake.color, 
                        boxShadow: `0 0 10px ${snake.color}` 
                      }} 
                    />
                    <div>
                      <p className="text-[10px] text-zinc-500 uppercase leading-none font-sans font-bold">{snake.name}</p>
                      <p className="text-lg font-black text-white mt-0.5 leading-none">{snake.score}</p>
                    </div>
                  </div>
                ))}

                {gameMode === 'single' && (
                  <div className="border-l border-zinc-800 pl-6 flex flex-col justify-center">
                    <p className="text-[10px] text-zinc-500 uppercase leading-none font-bold">High Score</p>
                    <p className="text-lg font-black text-amber-400 mt-0.5 leading-none">{stats.singlePlayerHighScore}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Responsive Board Wrapper */}
            <GameBoard
              snakes={snakes}
              food={food}
              gameState={gameState}
              triggerParticleBurst={particleBurst}
              onClearBurst={() => setParticleBurst(null)}
              triggerScreenShake={screenShake}
            />

            {/* Mobile virtual controls if active */}
            <div className="flex flex-col items-center justify-center p-2">
              <p className="text-[10px] text-zinc-500 font-mono text-center">
                Press <span className="text-zinc-400 font-bold">ESC</span> or <span className="text-zinc-400 font-bold">P</span> to Pause | P1: WASD or Arrow Keys
              </p>
            </div>
          </div>
        )}

        {/* GameOver State Overlay */}
        {gameState === 'gameover' && (
          <div className="w-full max-w-lg bg-zinc-900 border border-zinc-800/80 rounded-3xl p-6 md:p-8 backdrop-blur-xl shadow-2xl flex flex-col items-center text-center relative overflow-hidden animate-fade-in">
            <span className="text-5xl mb-4 animate-pulse">💀</span>
            <h2 className="text-2xl font-black text-rose-500 tracking-tight uppercase">Simulation Terminated</h2>
            <p className="text-sm text-zinc-300 mt-3 max-w-md bg-zinc-950/60 border border-zinc-800/40 p-4 rounded-xl leading-relaxed font-mono">
              {gameoverReason}
            </p>

            <div className="grid grid-cols-2 gap-3 w-full mt-6">
              <button
                onClick={() => initGame(gameMode)}
                className="py-3 bg-emerald-500 hover:bg-emerald-600 transition text-zinc-950 font-black rounded-xl text-sm uppercase flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.2)]"
              >
                <RefreshCw className="w-4 h-4 animate-spin-slow" />
                Retry
              </button>
              <button
                onClick={() => { audio.playClick(); setGameState('menu'); }}
                className="py-3 bg-zinc-800 hover:bg-zinc-700 transition text-white font-bold rounded-xl text-sm uppercase"
              >
                Main Menu
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Achievement Unlocked Toast Notification */}
      {activeToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-zinc-900 border-2 border-violet-500/40 rounded-2xl p-4 flex items-center gap-3 shadow-[0_0_30px_rgba(139,92,246,0.2)] animate-slide-in max-w-sm">
          <div className="p-2 bg-violet-500/10 border border-violet-500/20 rounded-xl text-violet-400 animate-bounce">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[9px] font-bold text-violet-400 uppercase tracking-widest font-mono">ACHIEVEMENT UNLOCKED</span>
            <h4 className="text-sm font-black text-white mt-0.5 leading-none">{activeToast}</h4>
            <p className="text-[10px] text-zinc-400 mt-1 leading-tight">Opened Trophy room badge.</p>
          </div>
        </div>
      )}

      {/* Sub Panels overlays */}
      {activePanel === 'stats' && (
        <StatsPanel
          stats={stats}
          onClose={() => setActivePanel('none')}
          onReset={handleResetProgress}
        />
      )}

      {activePanel === 'trophy' && (
        <TrophyRoom
          achievements={achievements}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'settings' && (
        <SettingsPanel
          difficulty={difficulty}
          onChangeDifficulty={handleDifficultyChange}
          muted={muted}
          onToggleMute={handleToggleMute}
          onClose={() => setActivePanel('none')}
        />
      )}
    </div>
  );
}
