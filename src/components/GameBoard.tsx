/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Snake, Food, Position, Particle } from '../types';

interface GameBoardProps {
  snakes: Snake[];
  food: Food | null;
  gameState: 'menu' | 'playing' | 'paused' | 'gameover';
  triggerParticleBurst?: { x: number; y: number; color: string; count: number } | null;
  onClearBurst?: () => void;
  triggerScreenShake?: boolean;
}

const GRID_COLS = 32;
const GRID_ROWS = 18;

export const GameBoard: React.FC<GameBoardProps> = ({
  snakes,
  food,
  gameState,
  triggerParticleBurst,
  onClearBurst,
  triggerScreenShake,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const requestRef = useRef<number | null>(null);
  const [dimensions, setDimensions] = useState({ width: 640, height: 360 });
  const shakeRef = useRef<number>(0);

  // Resize observer to handle canvas scale fluidly
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        // Maintain 16:9 aspect ratio inside container
        let targetW = width;
        let targetH = width * (9 / 16);

        if (targetH > height) {
          targetH = height;
          targetW = height * (16 / 9);
        }

        setDimensions({ width: targetW, height: targetH });
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Screen shake trigger
  useEffect(() => {
    if (triggerScreenShake) {
      shakeRef.current = 24; // 24 frames of rumble
    }
  }, [triggerScreenShake]);

  // Burst particle triggers
  useEffect(() => {
    if (triggerParticleBurst) {
      const { x, y, color, count } = triggerParticleBurst;
      const canvas = canvasRef.current;
      if (canvas) {
        const cellW = canvas.width / GRID_COLS;
        const cellH = canvas.height / GRID_ROWS;
        const canvasX = x * cellW + cellW / 2;
        const canvasY = y * cellH + cellH / 2;

        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.5 + Math.random() * 4;
          particlesRef.current.push({
            x: canvasX,
            y: canvasY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color,
            alpha: 1.0,
            size: 2 + Math.random() * 4,
            decay: 0.02 + Math.random() * 0.03,
          });
        }
      }
      onClearBurst?.();
    }
  }, [triggerParticleBurst, onClearBurst]);

  // Render loop
  useEffect(() => {
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        requestRef.current = requestAnimationFrame(draw);
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        requestRef.current = requestAnimationFrame(draw);
        return;
      }

      // 1. Clear & handle screen shake
      ctx.save();
      if (shakeRef.current > 0) {
        const shakePower = shakeRef.current * 0.4;
        const dx = (Math.random() - 0.5) * shakePower;
        const dy = (Math.random() - 0.5) * shakePower;
        ctx.translate(dx, dy);
        shakeRef.current--;
      }

      ctx.fillStyle = '#09090b'; // dark zinc background
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const cellW = canvas.width / GRID_COLS;
      const cellH = canvas.height / GRID_ROWS;

      // 2. Draw modern retro electronic grid lines (extremely subtle)
      ctx.strokeStyle = '#18181b'; // zinc-900 grid lines
      ctx.lineWidth = 1;
      for (let i = 1; i < GRID_COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellW, 0);
        ctx.lineTo(i * cellW, canvas.height);
        ctx.stroke();
      }
      for (let j = 1; j < GRID_ROWS; j++) {
        ctx.beginPath();
        ctx.moveTo(0, j * cellH);
        ctx.lineTo(canvas.width, j * cellH);
        ctx.stroke();
      }

      // Outer board frame glow
      ctx.strokeStyle = gameState === 'gameover' ? '#ef4444' : '#27272a';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, canvas.width, canvas.height);

      // 3. Draw active neon foods
      if (food) {
        const foodX = food.position.x * cellW + cellW / 2;
        const foodY = food.position.y * cellH + cellH / 2;
        const radius = cellW * 0.35;

        ctx.save();
        ctx.shadowBlur = 15;
        if (food.type === 'golden') {
          // Pulse scale
          const pulse = 1 + Math.sin(Date.now() * 0.012) * 0.15;
          ctx.shadowColor = '#fbbf24'; // glowing gold
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(foodX, foodY, radius * pulse, 0, Math.PI * 2);
          ctx.fill();

          // Outer halo sparkle
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(foodX, foodY, radius * pulse * 1.5, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          // Regular glowing red/green food
          const pulse = 1 + Math.sin(Date.now() * 0.008) * 0.1;
          ctx.shadowColor = '#10b981'; // emerald green
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(foodX, foodY, radius * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 4. Draw Snake segments with gradient, rounded corners, and glowing neon head
      snakes.forEach((snake) => {
        if (snake.segments.length === 0) return;

        ctx.save();
        ctx.shadowBlur = snake.isAlive ? 14 : 0;
        ctx.shadowColor = snake.glowColor;

        // Draw body segments
        snake.segments.forEach((segment, idx) => {
          // Scale slightly down from head to tail
          const shrinkFactor = 0.7 + (1.0 - idx / snake.segments.length) * 0.3;
          const x = segment.x * cellW + (cellW * (1 - shrinkFactor)) / 2;
          const y = segment.y * cellH + (cellH * (1 - shrinkFactor)) / 2;
          const w = cellW * shrinkFactor;
          const h = cellH * shrinkFactor;
          const r = Math.min(w, h) * 0.35; // rounded rect radius

          ctx.fillStyle = snake.isAlive ? snake.color : '#52525b'; // zinc grey when dead

          // Render a beautifully rounded capsule segment
          ctx.beginPath();
          ctx.roundRect(x, y, w, h, r);
          ctx.fill();

          // Subtly outline each segment for premium depth
          ctx.strokeStyle = '#09090b';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });

        // Highlight head with a distinctive neon dot
        const head = snake.segments[0];
        if (head) {
          const hX = head.x * cellW + cellW / 2;
          const hY = head.y * cellH + cellH / 2;

          ctx.fillStyle = '#ffffff'; // high-contrast white core
          ctx.beginPath();
          ctx.arc(hX, hY, cellW * 0.2, 0, Math.PI * 2);
          ctx.fill();

          // Draw minimalist directional serpent eyes
          const eyeOffset = cellW * 0.18;
          ctx.fillStyle = '#000000';
          
          let e1 = { x: 0, y: 0 };
          let e2 = { x: 0, y: 0 };

          if (snake.direction.x !== 0) {
            // moving horizontal, eyes vertical
            e1 = { x: hX + snake.direction.x * eyeOffset, y: hY - eyeOffset };
            e2 = { x: hX + snake.direction.x * eyeOffset, y: hY + eyeOffset };
          } else {
            // moving vertical, eyes horizontal
            e1 = { x: hX - eyeOffset, y: hY + snake.direction.y * eyeOffset };
            e2 = { x: hX + eyeOffset, y: hY + snake.direction.y * eyeOffset };
          }
          ctx.beginPath();
          ctx.arc(e1.x, e1.y, 1.5, 0, Math.PI * 2);
          ctx.arc(e2.x, e2.y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      });

      // 5. Update & Render continuous glowing explosion particles
      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore(); // Restore shake translation

      // 6. Draw "PAUSED" or overlay helper directly on canvas in premium visual font
      if (gameState === 'paused') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GAME PAUSED', canvas.width / 2, canvas.height / 2 - 10);
        ctx.font = '12px "Inter", sans-serif';
        ctx.fillStyle = '#a1a1aa';
        ctx.fillText('Press ESC or P to Resume', canvas.width / 2, canvas.height / 2 + 15);
      }

      requestRef.current = requestAnimationFrame(draw);
    };

    requestRef.current = requestAnimationFrame(draw);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [snakes, food, gameState]);

  return (
    <div
      ref={containerRef}
      className="canvas-wrapper flex-1 w-full flex items-center justify-center bg-zinc-950/60 border border-zinc-800 rounded-2xl relative overflow-hidden h-[45vh] md:h-[55vh]"
    >
      <canvas
        id="game-canvas"
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        style={{
          width: `${dimensions.width}px`,
          height: `${dimensions.height}px`,
          display: 'block',
        }}
        className="max-w-full max-h-full aspect-video select-none pointer-events-none"
      />
    </div>
  );
};
