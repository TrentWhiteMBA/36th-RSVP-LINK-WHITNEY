import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { ExternalLink, Eye, EyeOff, Pause, Play } from 'lucide-react';

const YOUTUBE_VIDEO_ID = 'knF-VcqW5kk';
const YOUTUBE_WATCH_URL = 'https://youtu.be/knF-VcqW5kk';

interface YTPlayer {
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    elementId: string | HTMLElement,
    options: {
      width?: string | number;
      height?: string | number;
      videoId: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: (event: { data: number }) => void;
      };
    }
  ) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface SoundtrackPlayerHandle {
  playFromGesture: () => void;
  stop: () => void;
}

interface SoundtrackPlayerProps {
  showControls: boolean;
  isPlaying: boolean;
  onPlayingChange: (playing: boolean) => void;
}

export const SoundtrackPlayer = forwardRef<
  SoundtrackPlayerHandle,
  SoundtrackPlayerProps
>(({ showControls, isPlaying, onPlayingChange }, ref) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const readyRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const [playerReady, setPlayerReady] = useState(false);
  const [videoVisible, setVideoVisible] = useState(false);
  const [needsManualTap, setNeedsManualTap] = useState(false);
  const [embedError, setEmbedError] = useState<string | null>(null);
  const checkTimerRef = useRef<number | null>(null);

  const clearCheckTimer = () => {
    if (checkTimerRef.current !== null) {
      window.clearTimeout(checkTimerRef.current);
      checkTimerRef.current = null;
    }
  };

  const startPlayback = (showVideoOnFail = true) => {
    const player = playerRef.current;
    if (!player || !readyRef.current) {
      pendingPlayRef.current = true;
      return;
    }

    try {
      const state = player.getPlayerState();
      if (state === 1 || state === 3) {
        // Already playing or buffering — keep uninterrupted without restarting
        pendingPlayRef.current = false;
        setNeedsManualTap(false);
        return;
      }
    } catch {
      // continue to playVideo()
    }

    pendingPlayRef.current = false;
    setNeedsManualTap(false);
    try {
      player.unMute();
      player.setVolume(85);
      player.playVideo();
    } catch {
      if (showVideoOnFail) {
        setNeedsManualTap(true);
      }
    }

    // Verify within 1.5s if browser allowed unmuted autoplay in cross-origin iframe
    clearCheckTimer();
    checkTimerRef.current = window.setTimeout(() => {
      try {
        const state = player.getPlayerState();
        // 1 = PLAYING, 3 = BUFFERING
        if (state !== 1 && state !== 3 && showVideoOnFail) {
          setNeedsManualTap(true);
          setVideoVisible(true);
        }
      } catch {
        if (showVideoOnFail) {
          setNeedsManualTap(true);
        }
      }
    }, 1500);
  };

  useImperativeHandle(ref, () => ({
    playFromGesture: () => {
      startPlayback(true);
    },
    stop: () => {
      clearCheckTimer();
      pendingPlayRef.current = false;
      setNeedsManualTap(false);
      try {
        playerRef.current?.pauseVideo();
      } catch {
        // ignore
      }
      onPlayingChange(false);
    },
  }));

  useEffect(() => {
    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !hostRef.current || !window.YT?.Player || playerRef.current) {
        return;
      }

      playerRef.current = new window.YT.Player(hostRef.current, {
        width: 240,
        height: 135,
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          loop: 1,
          playlist: YOUTUBE_VIDEO_ID,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            readyRef.current = true;
            setPlayerReady(true);
            if (pendingPlayRef.current) {
              startPlayback(true);
            } else if (!isPlayingRef.current) {
              // Attempt gentle playback on Golden Apple launch screen without forcing video drawer open if browser blocks unmuted autoplay
              startPlayback(false);
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
            if (event.data === 1) {
              clearCheckTimer();
              setNeedsManualTap(false);
              onPlayingChange(true);
            } else if (event.data === 2 || event.data === 0) {
              onPlayingChange(false);
            }
          },
          onError: (event) => {
            if (cancelled) return;
            clearCheckTimer();
            if (event.data === 101 || event.data === 150) {
              setEmbedError('Video owner restricted embedded playback.');
            } else {
              setEmbedError('YouTube embed could not load here.');
            }
            onPlayingChange(false);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existing = document.querySelector<HTMLScriptElement>(
        'script[src="https://www.youtube.com/iframe_api"]'
      );
      if (!existing) {
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(script);
      }
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prev?.();
        initPlayer();
      };
    }

    return () => {
      cancelled = true;
      clearCheckTimer();
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch {
          // ignore
        }
        playerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTogglePlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const player = playerRef.current;
    if (!player || !readyRef.current) {
      startPlayback(true);
      return;
    }
    if (isPlaying) {
      clearCheckTimer();
      player.pauseVideo();
      onPlayingChange(false);
    } else {
      startPlayback(true);
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={
        showControls
          ? 'fixed bottom-3.5 right-3.5 z-[75] flex flex-col items-end max-w-[calc(100vw-28px)]'
          : 'fixed bottom-0 right-0 w-[2px] h-[2px] opacity-[0.01] pointer-events-none overflow-hidden'
      }
      aria-hidden={!showControls}
    >
      {/* Keep single YouTube player inside viewport with tiny non-zero opacity when video is hidden so browsers never pause audio */}
      <div
        className={
          showControls && videoVisible
            ? 'mb-2 rounded-xl border border-[#D4AF37]/80 bg-[#060908]/95 p-2 shadow-[0_12px_32px_rgba(0,0,0,0.85)] backdrop-blur-md'
            : 'fixed bottom-0 right-0 w-[2px] h-[2px] opacity-[0.01] pointer-events-none overflow-hidden'
        }
      >
        {showControls && videoVisible && (
          <div className="flex items-center justify-between gap-3 px-1 pb-1.5 text-[11px] text-[#FFF8C4]">
            <span className="font-medium text-[#F5B800] truncate max-w-[175px]">
              {needsManualTap ? 'Tap ▶ below to start audio' : '🎵 Fever (feat. Beyoncé)'}
            </span>
            <a
              href={YOUTUBE_WATCH_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open Fever feat. Beyoncé on YouTube"
              className="inline-flex items-center gap-1 text-[#D4AF37] hover:text-[#FFF8C4] transition-colors whitespace-nowrap shrink-0"
            >
              <span>YouTube</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {embedError ? (
          <div className="w-[240px] rounded-lg bg-[#0D2B22]/90 border border-[#D4AF37]/30 p-3 text-xs text-[#FFF8C4] space-y-2">
            <p>{embedError}</p>
            <a
              href={YOUTUBE_WATCH_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-[#F5B800] hover:underline"
            >
              <span>Listen on YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ) : (
          <div className="w-[240px] h-[135px] overflow-hidden rounded-lg bg-black">
            <div ref={hostRef} className="w-[240px] h-[135px]" />
          </div>
        )}
      </div>

      {/* Compact Floating Gold-and-Emerald Audio Control Bar */}
      {showControls && (
        <div className="flex items-center gap-1 rounded-full border border-[#D4AF37]/85 bg-gradient-to-r from-[#060908]/95 via-[#0D2B22]/95 to-[#060908]/95 px-2 py-1 shadow-[0_8px_24px_rgba(0,0,0,0.75)] backdrop-blur-md">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? 'Pause Fever (feat. Beyoncé)' : 'Play Fever (feat. Beyoncé)'}
            className="inline-flex items-center gap-2 px-3 py-1.5 min-h-[40px] rounded-full text-xs font-semibold text-[#FFF8C4] hover:bg-[#134234]/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
          >
            {isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-current text-[#F5B800]" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current text-[#F5B800]" />
            )}
            <span className="text-[#F5B800]">
              {!playerReady && !embedError
                ? 'Loading Fever...'
                : '🎵 Fever (feat. Beyoncé)'}
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setVideoVisible((v) => !v);
            }}
            aria-label={videoVisible ? 'Hide video' : 'Show video'}
            title={videoVisible ? 'Hide video' : 'Show video'}
            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full text-[#D4AF37] hover:text-[#FFF8C4] hover:bg-[#134234]/70 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
          >
            {videoVisible ? (
              <EyeOff className="w-3.5 h-3.5" />
            ) : (
              <Eye className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      )}
    </div>
  );
});

SoundtrackPlayer.displayName = 'SoundtrackPlayer';
