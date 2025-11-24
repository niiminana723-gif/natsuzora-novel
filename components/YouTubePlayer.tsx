import React, { useEffect, useRef } from 'react';

interface YouTubePlayerProps {
  videoId: string;
  isPlaying: boolean;
  volume: number;
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

const YouTubePlayer: React.FC<YouTubePlayerProps> = ({ videoId, isPlaying, volume }) => {
  const playerRef = useRef<any>(null);

  useEffect(() => {
    // Load YouTube API if not already loaded
    if (!window.YT) {
      const tag = document.createElement('script');
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName('script')[0];
      firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        createPlayer();
      };
    } else {
      createPlayer();
    }

    function createPlayer() {
      if (playerRef.current) return;
      
      try {
        playerRef.current = new window.YT.Player('youtube-player', {
          height: '1', // Must be > 0 for some browsers to allow playback
          width: '1',
          videoId: videoId,
          playerVars: {
            'autoplay': 0,
            'controls': 0,
            'disablekb': 1,
            'fs': 0,
            'playsinline': 1,
            'origin': window.location.origin, // Helps with CORS/embedding restrictions
          },
          events: {
            'onReady': onPlayerReady,
            'onError': onPlayerError,
          }
        });
      } catch (e) {
        console.error("Failed to create YouTube player", e);
      }
    }
  }, [videoId]);

  const onPlayerReady = (event: any) => {
    event.target.setVolume(volume);
    if (isPlaying) {
      event.target.playVideo();
    }
  };

  const onPlayerError = (event: any) => {
    console.error("YouTube Player Error:", event.data);
  };

  // Sync playback state
  useEffect(() => {
    if (playerRef.current && typeof playerRef.current.getPlayerState === 'function') {
      try {
        if (isPlaying) {
          playerRef.current.playVideo();
        } else {
          playerRef.current.pauseVideo();
        }
      } catch (e) {
        console.warn("Player control error:", e);
      }
    }
  }, [isPlaying]);

  // Sync volume
  useEffect(() => {
    if (playerRef.current && typeof playerRef.current.setVolume === 'function') {
      playerRef.current.setVolume(volume);
    }
  }, [volume]);

  // Ensure 1x1 pixel size but visually hidden via opacity to satisfy browser policies
  return <div id="youtube-player" className="fixed top-0 left-0 w-[1px] h-[1px] opacity-0 pointer-events-none -z-50" />;
};

export default YouTubePlayer;