/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Copy,
  Check,
  Star,
  Play,
  RotateCcw,
  ChevronDown
} from 'lucide-react';

const MandalaCircle = ({ size, className, delay = 0, children }: { size: number, className?: string, delay?: number, children?: React.ReactNode }) => (
  <motion.div
    initial={{ scale: 0.8, opacity: 0, rotate: -10 }}
    animate={{ scale: 1, opacity: 1, rotate: 0 }}
    transition={{ duration: 1, delay, ease: "easeOut" }}
    className={`relative rounded-full flex items-center justify-center border border-gold/30 shadow-2xl ${className}`}
    style={{ 
      width: `clamp(${size * 0.6}px, ${size / 3.2}vw, ${size}px)`, 
      height: `clamp(${size * 0.6}px, ${size / 3.2}vw, ${size}px)` 
    }}
  >
    {/* Ornamental Ring 1 */}
    <div className="absolute inset-2 border border-gold/20 rounded-full border-dashed animate-[spin_20s_linear_infinite]" />
    {/* Ornamental Ring 2 */}
    <div className="absolute inset-6 border-2 border-gold/10 rounded-full animate-[spin_30s_linear_infinite_reverse]" />
    
    {/* SVG Mandala Pattern Overlay */}
    <svg className="absolute inset-0 w-full h-full opacity-40 text-gold" viewBox="0 0 100 100">
      <defs>
        <path id="petal" d="M50 50 Q50 30 60 20 Q50 10 40 20 Q50 30 50 50" fill="currentColor" />
      </defs>
      {[...Array(12)].map((_, i) => (
        <use key={i} href="#petal" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="35" fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 2" />
    </svg>

    <div className="relative z-10 flex flex-col items-center justify-center text-center p-4">
      {children}
    </div>
  </motion.div>
);

const SalamiCollector = () => {
  const bkashNumber = "01874591674";
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameOver'>('idle');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [playerY, setPlayerY] = useState(0);
  const playerYRef = useRef(0);
  const [items, setItems] = useState<{ id: number, x: number, y: number, type: 'salami' | 'bonus' }[]>([]);
  const [showBkash, setShowBkash] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const gameStateRef = useRef(gameState);
  const requestRef = useRef<number>(null);
  const lastTimeRef = useRef<number>(null);
  const startTimeRef = useRef<number>(0);
  const itemIdRef = useRef(0);
  
  const gravity = 0.8;
  const jumpForce = -14;
  const velocityRef = useRef(0);

  // Keep ref in sync with state
  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);
  
  const startGame = () => {
    setGameState('playing');
    gameStateRef.current = 'playing';
    setScore(0);
    setTimeLeft(20);
    setPlayerY(0);
    playerYRef.current = 0;
    setItems([]);
    setShowBkash(false);
    velocityRef.current = 0;
    itemIdRef.current = 0;
    startTimeRef.current = performance.now();
    lastTimeRef.current = 0;
  };

  const jump = () => {
    if (gameStateRef.current === 'playing' && playerYRef.current === 0) {
      velocityRef.current = jumpForce;
    } else if (gameStateRef.current === 'idle' || gameStateRef.current === 'gameOver') {
      startGame();
    }
  };

  const gameLoopRef = useRef<(time: number) => void>(() => {});

  const gameLoop = (time: number) => {
    if (gameStateRef.current !== 'playing') return;
    
    if (!lastTimeRef.current) lastTimeRef.current = time;
    const deltaTime = time - lastTimeRef.current;
    lastTimeRef.current = time;

    const elapsed = (time - startTimeRef.current) / 1000;
    const remaining = Math.max(0, 20 - elapsed);
    setTimeLeft(remaining);

    if (remaining <= 0) {
      setGameState('gameOver');
      return;
    }

    const speed = 6 + (elapsed * 0.2);
    const spawnProb = 0.04 + (elapsed * 0.002);

    // Update Player
    velocityRef.current += gravity;
    playerYRef.current += velocityRef.current;
    
    if (playerYRef.current >= 0) {
      playerYRef.current = 0;
      velocityRef.current = 0;
    }
    setPlayerY(playerYRef.current);

    // Update Items and Check Collection
    setItems(prev => {
      const next = prev
        .map(item => ({ ...item, x: item.x - speed }))
        .filter(item => item.x > -50);
      
      // Spawn new item
      if (next.length < 5 && Math.random() < spawnProb) {
        const heights = [0, 40, 80];
        const y = heights[Math.floor(Math.random() * heights.length)];
        next.push({ 
          id: itemIdRef.current++, 
          x: 400, 
          y, 
          type: Math.random() > 0.9 ? 'bonus' : 'salami' 
        });
      }

      // Collection Detection
      const pL = 40;
      const pR = 72;
      const pT = 148 + playerYRef.current;
      const pB = 180 + playerYRef.current;
      
      const filtered = next.filter(item => {
        const iL = item.x;
        const iR = item.x + 24;
        const iT = 180 - item.y - 24;
        const iB = 180 - item.y;
        
        const isColliding = pR > iL && pL < iR && pB > iT && pT < iB;
        
        if (isColliding) {
          setScore(s => s + (item.type === 'bonus' ? 500 : 100));
          return false; // Remove collected item
        }
        return true;
      });
      
      return filtered;
    });

    requestRef.current = requestAnimationFrame(gameLoopRef.current);
  };

  gameLoopRef.current = gameLoop;

  useEffect(() => {
    if (gameState === 'playing') {
      lastTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(gameLoopRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState]);

  useEffect(() => {
    // No auto-start, wait for user interaction
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []); // No dependencies needed as jump uses refs

  const copyNumber = () => {
    navigator.clipboard.writeText(bkashNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.8 }}
      className="mt-8 sm:mt-12 p-4 sm:p-6 bg-dark-accent/40 backdrop-blur-sm border border-gold/10 rounded-[2rem] shadow-2xl relative overflow-hidden w-full max-w-sm mx-auto active:scale-[0.99] transition-transform cursor-pointer"
      onClick={() => jump()}
    >
      <div className="flex items-center justify-between mb-1">
        <h3 className="font-serif text-2xl text-gold font-bold tracking-[0.1em] uppercase">
          SALAMI COLLECTOR
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-gold/60 uppercase tracking-widest">Time:</span>
          <span className={`text-sm font-mono font-bold ${timeLeft < 5 ? 'text-red-500 animate-pulse' : 'text-gold'}`}>
            {Math.ceil(timeLeft)}s
          </span>
        </div>
      </div>
      <p className="text-gold/60 text-sm uppercase tracking-[0.2em] mb-4 text-center font-bold">
        COLLECT AS MUCH SALAMI AS YOU CAN!
      </p>

      <div className="relative h-48 bg-black/40 rounded-2xl overflow-hidden border border-gold/10 mb-4 cursor-pointer">
        {gameState === 'idle' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20">
            <Play className="text-gold mb-2 animate-pulse" size={48} />
            <p className="text-gold font-bold uppercase tracking-[0.2em] text-xl drop-shadow-lg">TAP TO START</p>
          </div>
        )}

        {/* Player */}
        <motion.div 
          animate={gameState === 'playing' && playerY === 0 ? {
            y: [0, -4, 0],
            rotate: [0, -2, 2, 0]
          } : {}}
          transition={{
            duration: 0.2,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute left-10 w-8 h-8 bg-gold rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(212,175,55,0.5)] z-10"
          style={{ bottom: 20 - playerY }}
        >
          <Star size={16} className="text-dark fill-dark" />
        </motion.div>

        {/* Ground Line */}
        <div className="absolute bottom-[20px] left-0 right-0 h-[2px] bg-gold/20 overflow-hidden">
          <motion.div 
            animate={{ x: [-40, 0] }}
            transition={{ duration: 0.5, repeat: Infinity, ease: "linear" }}
            className="flex"
          >
            {[...Array(20)].map((_, i) => (
              <div key={i} className="w-10 h-full border-r border-gold/10" />
            ))}
          </motion.div>
        </div>
        <div className="absolute bottom-[18px] left-0 right-0 h-[1px] bg-gold/10" />

        {/* Items */}
        {items.map(item => (
          <motion.div 
            key={item.id}
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className={`absolute w-6 h-6 rounded-full flex items-center justify-center shadow-lg
              ${item.type === 'bonus' ? 'bg-emerald-500 shadow-emerald-500/40' : 'bg-red-500 shadow-red-500/40'}`}
            style={{ left: item.x, bottom: 20 + item.y }}
          >
            <div className={`w-3 h-3 rounded-full border-2 ${item.type === 'bonus' ? 'border-white/40' : 'border-gold/40'}`} />
          </motion.div>
        ))}

        {/* Ground */}
        <div className="absolute bottom-0 left-0 right-0 h-5 bg-gold/5 border-t border-gold/20" />
        
        <div className="absolute top-4 right-4 text-gold font-mono text-xl drop-shadow-md">
          {score}
        </div>
      </div>

      <AnimatePresence>
        {gameState === 'gameOver' && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-dark/90 backdrop-blur-sm p-6 text-center"
          >
            <p className="text-gold font-serif font-black mb-2 uppercase tracking-[0.4em] text-4xl drop-shadow-[0_0_15px_rgba(212,175,55,0.4)]">TIME'S UP!</p>
            <p className="text-gold text-lg mb-4 uppercase tracking-[0.15em] leading-relaxed font-medium">YOU COLLECTED {score} SALAMI!</p>
            
            <motion.div 
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="mt-2 p-4 bg-white/5 rounded-2xl border border-gold/20 w-full"
            >
              <p className="text-gold font-bold text-sm uppercase tracking-widest leading-relaxed">
                Salami Tax detected! Your total is {score},<br/>
                so now you MUST give me Salami! 🌙
              </p>
              
              <AnimatePresence>
                {showBkash ? (
                  <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    className="mt-4 pt-4 border-t border-gold/10 overflow-hidden"
                  >
                    <p className="text-[10px] text-gold/60 mb-2 uppercase tracking-widest">My bKash Number:</p>
                    <div className="flex items-center justify-between bg-dark/50 p-2 rounded-lg border border-gold/20">
                      <span className="text-white font-mono tracking-wider">{bkashNumber}</span>
                      <button 
                        onClick={(e) => { e.stopPropagation(); copyNumber(); }}
                        className="p-1 text-gold hover:text-white transition-colors"
                      >
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.button
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={(e) => { e.stopPropagation(); setShowBkash(true); }}
                    className="mt-4 w-full py-2 bg-gold/10 border border-gold/30 text-gold text-xs font-bold rounded-lg hover:bg-gold/20 transition-all uppercase tracking-widest"
                  >
                    Click to give Salami 💸
                  </motion.button>
                )}
              </AnimatePresence>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {gameState === 'playing' && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex justify-center mb-4"
          >
            <button 
              onMouseDown={(e) => { e.preventDefault(); e.stopPropagation(); jump(); }}
              onTouchStart={(e) => { e.preventDefault(); e.stopPropagation(); jump(); }}
              disabled={playerY !== 0}
              className={`w-24 h-24 rounded-full flex items-center justify-center text-gold font-bold transition-all select-none touch-none
                ${playerY === 0 
                  ? "bg-gold/20 border-2 border-gold/50 shadow-[0_0_25px_rgba(212,175,55,0.3)] active:scale-95 active:bg-gold/40 cursor-pointer" 
                  : "bg-white/5 border-2 border-white/10 opacity-40 cursor-not-allowed"
                }`}
            >
              <div className="flex flex-col items-center">
                <span className="text-xl tracking-tighter">JUMP</span>
                <span className="text-[10px] opacity-50">TAP</span>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="text-gold/60 text-sm uppercase tracking-[0.2em] text-center font-bold">
        {gameState === 'playing' ? "TAP BUTTON TO JUMP" : "SPACE, ARROW KEYS OR TAP TO PLAY"}
      </p>
    </motion.div>
  );
};

export default function App() {
  return (
    <div className="min-h-screen bg-dark mandala-pattern flex flex-col items-center justify-center p-6 overflow-hidden selection:bg-gold selection:text-dark">
      
      {/* Background Glows */}
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-gold/5 rounded-full blur-[120px] pointer-events-none" />
      
      <div className="relative z-10 w-full max-w-4xl flex flex-col items-center">
        
        {/* Main Visual: Three Circles inspired by the image */}
        <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:-space-x-12 mb-12">
          {/* Side Circle Left */}
          <MandalaCircle size={220} className="bg-dark-accent hidden md:flex opacity-60 scale-90" delay={0.2}>
            <div className="w-12 h-12 border border-gold/40 rounded-full flex items-center justify-center">
              {/* Icon removed */}
            </div>
          </MandalaCircle>

          {/* Center Circle (Main) */}
          <MandalaCircle size={320} className="bg-dark-accent border-gold/50 z-20 shadow-[0_0_50px_rgba(212,175,55,0.2)]" delay={0}>
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
              className="flex flex-col items-center"
            >
              <div className="relative mb-4">
                <div className="absolute inset-0 bg-gold/20 blur-2xl rounded-full" />
                <svg width="80" height="80" viewBox="0 0 100 100" className="relative text-gold drop-shadow-[0_0_10px_rgba(212,175,55,0.5)]">
                  <path d="M50 10 A40 40 0 1 0 90 50 A30 30 0 1 1 50 10 Z" fill="currentColor" />
                  <path d="M65 35 L68 42 L75 42 L70 47 L72 54 L65 50 L58 54 L60 47 L55 42 L62 42 Z" fill="white" />
                </svg>
              </div>
              <div className="relative">
                <div className="absolute inset-0 bg-gold/10 blur-xl -z-10" />
                <h1 className="font-script text-5xl sm:text-6xl md:text-8xl gold-text-gradient drop-shadow-[0_2px_15px_rgba(212,175,55,0.4)] py-4">
                  Eid Mubarak
                </h1>
              </div>
            </motion.div>
          </MandalaCircle>

          {/* Side Circle Right */}
          <MandalaCircle size={220} className="bg-dark-accent hidden md:flex opacity-60 scale-90" delay={0.4}>
            <div className="w-12 h-12 border border-gold/40 rounded-full flex items-center justify-center">
              {/* Icon removed */}
            </div>
          </MandalaCircle>
        </div>

        {/* Humorous Text Section */}
        <motion.div 
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center max-w-lg px-4"
        >
          <h2 className="font-script text-2xl sm:text-3xl md:text-5xl text-gold-light mb-8 leading-relaxed">
            May Allah fill your life with happiness, peace, and prosperity.
          </h2>

          <motion.div
            animate={{ y: [0, 10, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            className="flex flex-col items-center mb-8"
          >
            <p className="text-gold/80 text-sm uppercase tracking-[0.3em] mb-3 font-bold">SCROLL TO PLAY</p>
            <div className="w-12 h-12 rounded-xl border-2 border-gold/40 flex items-center justify-center bg-gold/10 text-gold shadow-[0_4px_0_rgba(212,175,55,0.3)]">
              <ChevronDown size={28} />
            </div>
          </motion.div>

          <SalamiCollector />

          <div className="mt-12 pt-8 border-t border-gold/10">
            <p className="font-serif text-gold/60 font-medium text-xl uppercase tracking-[0.2em]">THANKS AND LOTS OF SMILES,</p>
            <p className="font-script text-4xl gold-text-gradient mt-4">
              Sharjil Bin Rashed
            </p>
          </div>
        </motion.div>

      </div>

      {/* Floating Particles */}
      {[...Array(15)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ 
            x: Math.random() * 100 + "vw", 
            y: "110vh",
            opacity: 0,
            scale: Math.random() * 0.5 + 0.5
          }}
          animate={{ 
            y: "-10vh",
            opacity: [0, 0.3, 0],
            rotate: 360
          }}
          transition={{ 
            duration: 10 + Math.random() * 20, 
            repeat: Infinity, 
            delay: Math.random() * 10 
          }}
          className="fixed pointer-events-none text-gold/20"
        >
          <Star size={Math.random() * 10 + 5} fill="currentColor" />
        </motion.div>
      ))}
    </div>
  );
}
