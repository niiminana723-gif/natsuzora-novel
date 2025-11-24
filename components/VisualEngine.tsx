import React, { useEffect, useState, useRef, useMemo } from 'react';
import { LyricLine, Particle } from '../types';

interface VisualEngineProps {
  currentLine: LyricLine | null;
  intensity: number; // 0 to 1, drives shake/glitch
  onInteract: () => void;
}

// Provided image from user
const IMAGE_URL = "https://file-s.s3.jp-east-1.amazonaws.com/file/20250228-025553-6238-66774640-192b-42f2-8c1d-15106f3684a0.png";

const VisualEngine: React.FC<VisualEngineProps> = ({ currentLine, intensity, onInteract }) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Particle System Loop
  useEffect(() => {
    let animationFrameId: number;
    
    const loop = () => {
      setParticles(prev => {
        const updated = [];
        // Update existing
        for (const p of prev) {
          p.x += p.speedX;
          p.y += p.speedY;
          p.opacity -= 0.008; // slightly faster decay for cleaner look
          if (p.opacity > 0) updated.push(p);
        }

        // Ambient spawn (Fireflies) - More organic movement
        if (updated.length < 30) {
          const size = Math.random() * 2 + 1;
          updated.push({
            id: Math.random(),
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            size: size,
            speedX: (Math.random() - 0.5) * 0.3,
            speedY: (Math.random() - 0.5) * 0.3 - 0.2, 
            opacity: Math.random() * 0.6 + 0.2,
          });
        }
        return updated;
      });
      animationFrameId = requestAnimationFrame(loop);
    };
    
    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  const handleClick = (e: React.MouseEvent | React.TouchEvent) => {
    onInteract();
    
    const clientX = 'clientX' in e ? (e as React.MouseEvent).clientX : (e as React.TouchEvent).touches[0].clientX;
    const clientY = 'clientY' in e ? (e as React.MouseEvent).clientY : (e as React.TouchEvent).touches[0].clientY;
    
    // Spawn burst particles (Memory Shards)
    const newParticles: Particle[] = [];
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + 1;
      newParticles.push({
        id: Math.random(),
        x: clientX,
        y: clientY,
        size: Math.random() * 3 + 1,
        speedX: Math.cos(angle) * speed,
        speedY: Math.sin(angle) * speed,
        opacity: 0.9,
      });
    }
    setParticles(prev => [...prev, ...newParticles]);
  };

  // Stable random position for the current line
  const lineConfig = useMemo(() => {
    if (!currentLine) return null;

    let style: React.CSSProperties = {};
    let className = 'transition-all duration-700 transform ';
    let innerTextClass = '';

    // Position logic tailored for cinematic feel and NO CLIPPING
    // Updated: Constraints tightened to ~60-70% of screen to fit in the requested "circle" area
    switch (currentLine.position) {
      case 'center': 
        className += 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center w-[70%] max-w-3xl px-4';
        break;
      case 'top': 
        // Moved down to 30% (was 20%)
        className += 'top-[30%] left-1/2 -translate-x-1/2 text-center w-[70%] max-w-3xl px-4';
        break;
      case 'bottom': 
        // Moved up to 30% from bottom (was 20%)
        className += 'bottom-[30%] left-1/2 -translate-x-1/2 text-center w-[70%] max-w-3xl px-4';
        break;
      case 'vertical-right': 
        // Tighter vertical constraint (60vh) and closer to center (52%)
        className += 'top-1/2 -translate-y-1/2 left-[52%] -translate-x-1/2 text-vertical max-h-[60vh] flex flex-col justify-center items-center';
        break;
      case 'vertical-left': 
        // Tighter vertical constraint (60vh) and closer to center (48%)
        className += 'top-1/2 -translate-y-1/2 left-[48%] -translate-x-1/2 text-vertical max-h-[60vh] flex flex-col justify-center items-center';
        break;
      case 'random': 
        // Random range constrained to 35-65% (central area)
        const rTop = Math.floor(Math.random() * 30) + 35; 
        const rLeft = Math.floor(Math.random() * 40) + 30; 
        style = { top: `${rTop}%`, left: `${rLeft}%`, transform: 'translate(-50%, -50%)', width: '60%', maxWidth: '500px', textAlign: 'center' };
        break;
      default:
        className += 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[70%] text-center';
    }

    // Typography styles aimed at "High Quality"
    // Updated: Stronger shadows and opacity for readability
    let textClass = 'font-serif text-white whitespace-pre-wrap '; 
    
    switch (currentLine.style) {
      case 'impact': 
        textClass += 'text-4xl md:text-6xl font-bold tracking-widest drop-shadow-[0_4px_8px_rgba(0,0,0,0.9)]';
        innerTextClass = 'animate-pulse-slow';
        break;
      case 'whisper': 
        // Increased opacity and weight for readability
        textClass += 'text-xl md:text-3xl font-normal italic opacity-95 tracking-[0.2em] font-serif drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]';
        break;
      case 'glitch': 
        textClass += 'text-3xl md:text-5xl font-bold tracking-widest text-cyan-50 mix-blend-hard-light drop-shadow-[0_0_10px_rgba(0,255,255,0.8)]';
        innerTextClass = 'animate-glitch';
        break;
      default: 
        textClass += 'text-2xl md:text-4xl font-medium tracking-wider drop-shadow-[0_3px_6px_rgba(0,0,0,0.9)]';
    }

    return { className: `${className} ${textClass}`, style, innerTextClass, color: currentLine.color };
  }, [currentLine]);

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full overflow-hidden select-none cursor-pointer bg-black"
      onClick={handleClick}
      onTouchStart={handleClick}
    >
      {/* Background Image with Cinematic Transforms */}
      <div 
        className="absolute inset-0 bg-cover bg-center transition-all duration-1000 ease-out"
        style={{ 
          backgroundImage: `url(${IMAGE_URL})`,
          transform: `scale(${1.05 + intensity * 0.05})`,
          filter: `brightness(${0.4 + intensity * 0.2}) contrast(${1.1}) saturate(${1.0 - intensity * 0.2}) blur(${intensity * 4}px)`
        }}
      />

      {/* Cinematic Vignette - Darker edges for focus */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(0,0,0,0.9)_100%)] pointer-events-none" />
      
      {/* Cinematic Black Bars (Letterbox) - Z-Index lower than text */}
      <div className="absolute top-0 left-0 w-full h-[10vh] bg-black z-10 transition-transform duration-500 ease-out origin-top" style={{ transform: currentLine ? 'scaleY(1)' : 'scaleY(0)' }} />
      <div className="absolute bottom-0 left-0 w-full h-[10vh] bg-black z-10 transition-transform duration-500 ease-out origin-bottom" style={{ transform: currentLine ? 'scaleY(1)' : 'scaleY(0)' }} />

      {/* Atmospheric Overlays */}
      <div className="absolute inset-0 bg-blue-900/10 mix-blend-screen pointer-events-none" />
      
      {/* Firefly Particles */}
      {particles.map(p => (
        <div 
          key={p.id}
          className="absolute rounded-full pointer-events-none blur-[1px]"
          style={{
            left: p.x,
            top: p.y,
            width: p.size,
            height: p.size,
            opacity: p.opacity,
            backgroundColor: '#fffcdd', 
            boxShadow: `0 0 ${p.size * 4}px ${p.size}px rgba(255, 255, 200, ${p.opacity * 0.4})`
          }}
        />
      ))}

      {/* Kinetic Typography - Z-Index 20 to stay above cinematic bars */}
      {currentLine && lineConfig && (
        <div 
          key={currentLine.text + (currentLine.color || '')} 
          className={`absolute pointer-events-none z-20 animate-fade-in-up ${lineConfig.className}`}
          style={{
             ...lineConfig.style,
             color: lineConfig.color || 'white',
          }}
        >
          <span className={`block ${lineConfig.innerTextClass}`}>
            {currentLine.text}
          </span>
        </div>
      )}

      {/* Film Grain & Noise */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] z-30 animate-grain mix-blend-overlay" 
           style={{backgroundImage: 'url("https://grainy-gradients.vercel.app/noise.svg")'}} />

      {/* Interaction Hint */}
      {!currentLine && (
        <div className="absolute bottom-12 w-full text-center text-white/50 animate-pulse text-[12px] tracking-[0.5em] font-sans z-50 drop-shadow-md">
          TAP TO ADVANCE
        </div>
      )}
    </div>
  );
};

export default VisualEngine;