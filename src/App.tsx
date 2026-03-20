import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Music, Trophy, Gamepad2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface Track {
  id: number;
  title: string;
  artist: string;
  url: string;
  cover: string;
}

// --- Constants ---
const TRACKS: Track[] = [
  {
    id: 1,
    title: "Neon Dreams",
    artist: "AI Synthwave",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    cover: "https://picsum.photos/seed/neon1/300/300"
  },
  {
    id: 2,
    title: "Cyber Pulse",
    artist: "Neural Beats",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    cover: "https://picsum.photos/seed/neon2/300/300"
  },
  {
    id: 3,
    title: "Digital Rain",
    artist: "Binary Echo",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    cover: "https://picsum.photos/seed/neon3/300/300"
  }
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };

// --- Snake Game Component ---
const SnakeGame = ({ onScoreChange }: { onScoreChange: (score: number) => void }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [isGameOver, setIsGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const gameLoopRef = useRef<number | null>(null);
  const lastUpdateTimeRef = useRef<number>(0);

  const generateFood = useCallback(() => {
    const newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE)
    };
    setFood(newFood);
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setIsGameOver(false);
    setScore(0);
    onScoreChange(0);
    setIsPaused(false);
    generateFood();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (direction.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          if (direction.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          if (direction.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          if (direction.x === 0) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
          setIsPaused(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction]);

  const update = useCallback((timestamp: number) => {
    if (isPaused || isGameOver) return;

    if (timestamp - lastUpdateTimeRef.current > 150) {
      lastUpdateTimeRef.current = timestamp;

      setSnake(prevSnake => {
        const head = { ...prevSnake[0] };
        head.x += direction.x;
        head.y += direction.y;

        // Wall collision
        if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
          setIsGameOver(true);
          return prevSnake;
        }

        // Self collision
        if (prevSnake.some(segment => segment.x === head.x && segment.y === head.y)) {
          setIsGameOver(true);
          return prevSnake;
        }

        const newSnake = [head, ...prevSnake];

        // Food collision
        if (head.x === food.x && head.y === food.y) {
          setScore(s => {
            const newScore = s + 10;
            onScoreChange(newScore);
            return newScore;
          });
          generateFood();
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    }

    gameLoopRef.current = requestAnimationFrame(update);
  }, [direction, food, isGameOver, isPaused, generateFood, onScoreChange]);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(update);
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [update]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear canvas
    ctx.fillStyle = '#09090b'; // zinc-950
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid lines (subtle)
    ctx.strokeStyle = '#18181b'; // zinc-900
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Draw snake
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? '#00ffff' : '#bc13fe'; // cyan head, purple body
      ctx.shadowBlur = 10;
      ctx.shadowColor = index === 0 ? '#00ffff' : '#bc13fe';
      ctx.fillRect(segment.x * cellSize + 1, segment.y * cellSize + 1, cellSize - 2, cellSize - 2);
      ctx.shadowBlur = 0;
    });

    // Draw food
    ctx.fillStyle = '#ff00ff'; // pink
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#ff00ff';
    ctx.beginPath();
    ctx.arc(
      food.x * cellSize + cellSize / 2,
      food.y * cellSize + cellSize / 2,
      cellSize / 3,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.shadowBlur = 0;

  }, [snake, food]);

  return (
    <div className="relative flex flex-col items-center gap-4">
      <div className="relative neon-border-cyan p-1 bg-black rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          className="max-w-full h-auto block rounded-md"
        />
        
        <AnimatePresence>
          {(isPaused || isGameOver) && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm"
            >
              {isGameOver ? (
                <div className="text-center">
                  <h2 className="text-4xl font-bold neon-text-pink mb-2">GAME OVER</h2>
                  <p className="text-zinc-400 mb-6">Final Score: {score}</p>
                  <button
                    onClick={resetGame}
                    className="px-6 py-2 bg-neon-cyan/20 border border-neon-cyan text-neon-cyan rounded-full hover:bg-neon-cyan hover:text-black transition-all font-bold"
                  >
                    RETRY
                  </button>
                </div>
              ) : (
                <div className="text-center">
                  <h2 className="text-4xl font-bold neon-text-cyan mb-6">PAUSED</h2>
                  <button
                    onClick={() => setIsPaused(false)}
                    className="px-8 py-3 bg-neon-cyan/20 border border-neon-cyan text-neon-cyan rounded-full hover:bg-neon-cyan hover:text-black transition-all font-bold flex items-center gap-2 mx-auto"
                  >
                    <Play size={20} fill="currentColor" /> RESUME
                  </button>
                  <p className="mt-4 text-xs text-zinc-500 uppercase tracking-widest">Press Space to Toggle</p>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex gap-8 items-center bg-zinc-900/50 px-6 py-3 rounded-2xl border border-zinc-800 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <Trophy size={18} className="text-neon-lime" />
          <span className="text-sm uppercase tracking-tighter text-zinc-400">Score</span>
          <span className="text-xl font-mono font-bold neon-text-lime">{score.toString().padStart(4, '0')}</span>
        </div>
        <div className="h-4 w-px bg-zinc-800" />
        <div className="flex items-center gap-2">
          <Gamepad2 size={18} className="text-neon-cyan" />
          <span className="text-xs text-zinc-500 uppercase">WASD / Arrows to Move</span>
        </div>
      </div>
    </div>
  );
};

// --- Music Player Component ---
const MusicPlayer = () => {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  const currentTrack = TRACKS[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(() => setIsPlaying(false));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      const p = (audioRef.current.currentTime / audioRef.current.duration) * 100;
      setProgress(p || 0);
    }
  };

  const handleTrackEnd = () => {
    nextTrack();
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
  };

  return (
    <div className="w-full max-w-md bg-zinc-900/80 backdrop-blur-xl rounded-3xl p-6 neon-border-pink">
      <div className="flex items-center gap-6 mb-8">
        <motion.div 
          key={currentTrack.id}
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="relative w-24 h-24 flex-shrink-0"
        >
          <img 
            src={currentTrack.cover} 
            alt={currentTrack.title} 
            className="w-full h-full object-cover rounded-2xl shadow-lg"
            referrerPolicy="no-referrer"
          />
          {isPlaying && (
            <div className="absolute -bottom-2 -right-2 bg-neon-pink p-1.5 rounded-full shadow-[0_0_10px_rgba(255,0,255,0.8)]">
              <Music size={12} className="text-black" />
            </div>
          )}
        </motion.div>
        
        <div className="flex-1 overflow-hidden">
          <h3 className="text-xl font-bold truncate neon-text-pink">{currentTrack.title}</h3>
          <p className="text-zinc-400 text-sm truncate">{currentTrack.artist}</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="relative h-1.5 w-full bg-zinc-800 rounded-full overflow-hidden">
          <motion.div 
            className="absolute top-0 left-0 h-full bg-neon-pink shadow-[0_0_10px_rgba(255,0,255,0.5)]"
            animate={{ width: `${progress}%` }}
            transition={{ type: 'spring', bounce: 0, duration: 0.2 }}
          />
        </div>

        <div className="flex items-center justify-between">
          <button 
            onClick={prevTrack}
            className="p-2 text-zinc-400 hover:text-neon-pink transition-colors"
          >
            <SkipBack size={24} />
          </button>
          
          <button 
            onClick={() => setIsPlaying(!isPlaying)}
            className="w-14 h-14 flex items-center justify-center bg-neon-pink rounded-full text-black shadow-[0_0_20px_rgba(255,0,255,0.4)] hover:scale-105 transition-transform"
          >
            {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" className="ml-1" />}
          </button>

          <button 
            onClick={nextTrack}
            className="p-2 text-zinc-400 hover:text-neon-pink transition-colors"
          >
            <SkipForward size={24} />
          </button>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Volume2 size={16} className="text-zinc-500" />
          <div className="h-1 flex-1 bg-zinc-800 rounded-full">
            <div className="h-full w-2/3 bg-zinc-600 rounded-full" />
          </div>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={currentTrack.url}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleTrackEnd}
      />
    </div>
  );
};

// --- Main App Component ---
export default function App() {
  const [highScore, setHighScore] = useState(0);

  const handleScoreChange = (score: number) => {
    if (score > highScore) setHighScore(score);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8 bg-[radial-gradient(circle_at_50%_50%,rgba(24,24,27,1)_0%,rgba(9,9,11,1)_100%)] overflow-x-hidden">
      {/* Background Decorative Elements */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-neon-pink/5 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-neon-cyan/5 blur-[120px] rounded-full" />
      </div>

      <header className="mb-12 text-center">
        <motion.h1 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-5xl md:text-7xl font-black tracking-tighter italic"
        >
          <span className="neon-text-pink">NEON</span>
          <span className="text-white mx-2">SNAKE</span>
          <span className="neon-text-cyan">& BEATS</span>
        </motion.h1>
        <p className="text-zinc-500 uppercase tracking-[0.3em] text-xs mt-2 font-mono">Arcade Rhythm Experience</p>
      </header>

      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Panel: Stats/Info */}
        <div className="lg:col-span-3 space-y-6 order-2 lg:order-1">
          <div className="bg-zinc-900/40 border border-zinc-800 p-6 rounded-3xl backdrop-blur-sm">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 mb-4 font-bold">Hall of Fame</h4>
            <div className="flex items-end justify-between">
              <span className="text-sm text-zinc-400">High Score</span>
              <span className="text-3xl font-mono font-bold neon-text-lime">{highScore.toString().padStart(4, '0')}</span>
            </div>
          </div>
          
          <div className="bg-zinc-900/40 border border-zinc-800 p-6 rounded-3xl backdrop-blur-sm">
            <h4 className="text-xs uppercase tracking-widest text-zinc-500 mb-4 font-bold">Instructions</h4>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex gap-2">
                <span className="text-neon-cyan">●</span> Use Arrows or WASD to navigate.
              </li>
              <li className="flex gap-2">
                <span className="text-neon-pink">●</span> Eat the pink dots to grow.
              </li>
              <li className="flex gap-2">
                <span className="text-neon-purple">●</span> Don't hit the walls or yourself.
              </li>
              <li className="flex gap-2">
                <span className="text-neon-lime">●</span> Vibe to the AI beats while you play.
              </li>
            </ul>
          </div>
        </div>

        {/* Center Panel: Game */}
        <div className="lg:col-span-6 flex justify-center order-1 lg:order-2">
          <SnakeGame onScoreChange={handleScoreChange} />
        </div>

        {/* Right Panel: Music */}
        <div className="lg:col-span-3 flex justify-center order-3">
          <MusicPlayer />
        </div>
      </main>

      <footer className="mt-20 text-zinc-600 text-[10px] uppercase tracking-[0.5em] flex flex-col items-center gap-4">
        <div className="flex gap-4">
          <span className="hover:text-neon-cyan cursor-default transition-colors">System v1.0.4</span>
          <span>|</span>
          <span className="hover:text-neon-pink cursor-default transition-colors">Neural Audio Engine</span>
        </div>
        <div className="w-32 h-px bg-gradient-to-r from-transparent via-zinc-800 to-transparent" />
      </footer>
    </div>
  );
}
