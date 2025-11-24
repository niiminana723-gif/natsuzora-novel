import React, { useState, useEffect, useCallback } from 'react';
import { GameState, SongData } from './types';
import { generateSongData } from './services/geminiService';
import VisualEngine from './components/VisualEngine';
import YouTubePlayer from './components/YouTubePlayer';

// Updated Default ID
const DEFAULT_YOUTUBE_ID = "QT65WEDBz-4"; 
const DEFAULT_URL = "https://www.youtube.com/watch?v=QT65WEDBz-4";

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  
  // Menu Inputs
  const [youtubeLink, setYoutubeLink] = useState(DEFAULT_URL);
  const [mood, setMood] = useState('Sentimental, Summer Fireflies, Lost Love, Memories');
  const [loadingText, setLoadingText] = useState('物語を紡いでいます...');
  
  // Game Data
  const [videoId, setVideoId] = useState(DEFAULT_YOUTUBE_ID);
  const [songData, setSongData] = useState<SongData | null>(null);
  
  // Playback State
  const [currentLineIndex, setCurrentLineIndex] = useState(-1);
  const [intensity, setIntensity] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // Helper: Get ID from URL
  const extractVideoId = (url: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const handleStart = async () => {
    let id = extractVideoId(youtubeLink);
    if (id) {
      setVideoId(id);
    } else {
      id = DEFAULT_YOUTUBE_ID;
    }
    
    setGameState(GameState.GENERATING);
    setLoadingText('記憶を呼び覚ましています...');

    try {
      // Artificial delay for mood setting
      const loadingPromise = new Promise(resolve => setTimeout(resolve, 2000));
      const apiPromise = generateSongData(youtubeLink, mood);
      
      const [_, data] = await Promise.all([loadingPromise, apiPromise]);
      
      setSongData(data);
      setLoadingText('準備完了');
      
      // Start Game
      setTimeout(() => {
        setGameState(GameState.PLAYING);
        // Important: User interaction chain is preserved here for audio to unlock?
        // Actually, we need to rely on the fact that handleStart was a click.
        setIsPlaying(true);
        setCurrentLineIndex(0);
      }, 800);

    } catch (e) {
      console.error(e);
      setLoadingText('接続失敗。オフラインモードで起動します。');
      setTimeout(() => {
          // Fallback handled by service, but ensuring transition
          setGameState(GameState.PLAYING);
          setIsPlaying(true);
          setCurrentLineIndex(0);
      }, 1000);
    }
  };

  const handleInteract = useCallback(() => {
    if (gameState !== GameState.PLAYING || !songData) return;

    setIntensity(0.8);
    setTimeout(() => setIntensity(0), 400);

    if (currentLineIndex < songData.lyrics.length - 1) {
      setCurrentLineIndex(prev => prev + 1);
    } else {
      setIsPlaying(false);
      setGameState(GameState.FINISHED);
    }
  }, [gameState, songData, currentLineIndex]);

  const handleRestart = () => {
    setGameState(GameState.MENU);
    setSongData(null);
    setCurrentLineIndex(-1);
    setIsPlaying(false);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (gameState === GameState.PLAYING && (e.code === 'Space' || e.code === 'Enter' || e.key === 'z')) {
            handleInteract();
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleInteract]);

  return (
    <div className="w-full h-screen bg-[#050505] text-white font-serif overflow-hidden relative selection:bg-cyan-900 selection:text-white">
      {/* Hidden Audio Player */}
      <YouTubePlayer videoId={videoId} isPlaying={isPlaying} volume={50} />

      {/* Background Layer (Persistent) */}
      <div className="absolute inset-0 z-0">
         <img 
             src="https://file-s.s3.jp-east-1.amazonaws.com/file/20250228-025553-6238-66774640-192b-42f2-8c1d-15106f3684a0.png" 
             className={`w-full h-full object-cover transition-all duration-[2000ms] ${gameState === GameState.MENU ? 'opacity-40 blur-sm scale-110' : 'opacity-20 blur-md scale-100'}`}
             alt="background"
         />
         <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/80" />
      </div>

      {/* 1. MENU SCREEN */}
      {gameState === GameState.MENU && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center animate-fade-in">
           <div className="relative w-full max-w-4xl h-[80vh] flex flex-col md:flex-row items-center justify-center p-8">
             
             {/* Left: Interactive Form */}
             <div className="w-full md:w-1/2 flex flex-col justify-end items-start space-y-8 pr-0 md:pr-12 z-20">
               <div className="space-y-4 w-full max-w-xs opacity-60 hover:opacity-100 transition-opacity">
                 <div className="group relative">
                    <label className="text-[10px] text-gray-500 tracking-[0.2em] uppercase absolute -top-4 left-0">Music Source</label>
                    <input 
                      type="text" 
                      value={youtubeLink}
                      onChange={(e) => setYoutubeLink(e.target.value)}
                      placeholder="URLを入力..."
                      className="w-full bg-transparent border-b border-gray-700 py-2 text-xs text-gray-500 focus:text-gray-200 focus:outline-none focus:border-cyan-900 transition-colors font-sans truncate"
                    />
                 </div>
                 
                 <div className="group relative">
                    <label className="text-[10px] text-gray-500 tracking-[0.2em] uppercase absolute -top-4 left-0">Mood</label>
                    <input 
                      type="text" 
                      value={mood}
                      onChange={(e) => setMood(e.target.value)}
                      className="w-full bg-transparent border-b border-gray-700 py-2 text-xs text-gray-500 focus:text-gray-200 focus:outline-none focus:border-cyan-900 transition-colors font-sans"
                    />
                 </div>
               </div>

               <button 
                 onClick={handleStart}
                 className="group relative px-10 py-4 overflow-hidden border border-white/20 hover:border-white/60 transition-all duration-500"
               >
                 <span className="relative z-10 text-xs tracking-[0.5em] text-gray-300 group-hover:text-white transition-colors duration-500">物語を始める</span>
                 <div className="absolute inset-0 bg-cyan-900/20 transform -translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out" />
               </button>
             </div>

             {/* Right: Title Typography */}
             <div className="w-full md:w-1/2 h-full flex flex-row-reverse items-center justify-center md:justify-start mt-12 md:mt-0 relative">
               {/* Decorative lines */}
               <div className="absolute right-20 top-0 h-full w-[1px] bg-gradient-to-b from-transparent via-gray-700 to-transparent opacity-50 hidden md:block" />
               
               {/* Main Title Vertical */}
               <h1 className="text-vertical text-5xl md:text-7xl font-bold tracking-widest text-transparent bg-clip-text bg-gradient-to-b from-white via-gray-200 to-gray-500 drop-shadow-2xl h-[70%] leading-relaxed mr-8">
                 夏、残香として
               </h1>
               
               {/* Subtitle Vertical */}
               <div className="text-vertical text-xs md:text-sm tracking-[0.6em] text-cyan-500/80 h-[50%] flex items-end opacity-80 mr-6">
                 NATSUZORA: LINGERING SCENT
               </div>
               
               {/* Catchphrase Vertical */}
               <div className="text-vertical text-xs tracking-[0.8em] text-gray-500 h-[40%] flex items-start opacity-60">
                 記憶の中で、君はまだ光っている。
               </div>
             </div>

           </div>
           
           <div className="absolute bottom-8 right-8 text-[10px] text-gray-600 tracking-widest font-mono">
             GENAI_RYTHM_NOVEL_GENERATOR
           </div>
        </div>
      )}

      {/* 2. LOADING SCREEN */}
      {gameState === GameState.GENERATING && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black transition-opacity duration-1000">
          <div className="text-xl md:text-2xl font-serif tracking-[0.5em] text-gray-300 animate-pulse mb-8">
            {loadingText}
          </div>
          <div className="w-32 h-[1px] bg-gray-800 relative overflow-hidden">
            <div className="absolute inset-0 bg-white w-full h-full animate-[loading_1.5s_ease-in-out_infinite] origin-left scale-x-0"></div>
          </div>
          <style>{`
            @keyframes loading {
              0% { transform: translateX(-100%); }
              50% { transform: translateX(0); }
              100% { transform: translateX(100%); }
            }
          `}</style>
        </div>
      )}

      {/* 3. GAME SCREEN */}
      {gameState === GameState.PLAYING && (
        <VisualEngine 
          currentLine={songData?.lyrics[currentLineIndex] || null} 
          intensity={intensity}
          onInteract={handleInteract}
        />
      )}

      {/* 4. FINISHED SCREEN */}
      {gameState === GameState.FINISHED && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black animate-fade-in">
           <div className="relative p-12 border-t border-b border-white/10 w-full max-w-2xl text-center">
             <h2 className="text-4xl font-serif mb-8 tracking-[0.5em] text-white/90">終劇</h2>
             <p className="text-sm text-gray-500 mb-12 tracking-[0.2em] font-sans">Thank you for reading.</p>
             
             <button 
               onClick={handleRestart}
               className="text-xs text-gray-400 hover:text-white tracking-[0.3em] transition-colors border-b border-transparent hover:border-white pb-1"
             >
               もう一度、夏へ
             </button>
           </div>
        </div>
      )}
    </div>
  );
}