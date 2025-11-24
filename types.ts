export enum GameState {
  MENU = 'MENU',
  GENERATING = 'GENERATING',
  PLAYING = 'PLAYING',
  FINISHED = 'FINISHED',
}

export interface LyricLine {
  text: string;
  style: 'normal' | 'impact' | 'whisper' | 'glitch';
  position: 'center' | 'top' | 'bottom' | 'random' | 'vertical-right' | 'vertical-left';
  color?: string;
}

export interface SongData {
  title: string;
  artist: string;
  lyrics: LyricLine[];
}

export interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  opacity: number;
}
