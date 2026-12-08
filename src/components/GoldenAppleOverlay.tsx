import React, { useEffect, useRef, useState } from 'react';

export type GoldenAppleOverlayMode = 'intro' | 'transition' | null;

interface GoldenAppleOverlayProps {
  mode: GoldenAppleOverlayMode;
  onDismiss: () => void;
}

const TRANSITION_DURATION_MS = 1300;

export const GoldenAppleOverlay: React.FC<GoldenAppleOverlayProps> = ({
  mode,
  onDismiss,
}) => {
  const [videoFailed, setVideoFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dismissedRef = useRef(false);

  useEffect(() => {
    if (!mode) {
      dismissedRef.current = false;
      return;
    }

    dismissedRef.current = false;

    const videoEl = videoRef.current;
    if (videoEl) {
      try {
        videoEl.currentTime = 0;
        const playPromise = videoEl.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            // Browser prevented autoplay or source missing; visual remains visible.
          });
        }
      } catch {
        // ignore
      }
    }

    if (mode === 'transition') {
      const timer = window.setTimeout(() => {
        if (!dismissedRef.current) {
          dismissedRef.current = true;
          onDismiss();
        }
      }, TRANSITION_DURATION_MS);

      return () => window.clearTimeout(timer);
    }

    return undefined;
  }, [mode, onDismiss]);

  if (!mode) {
    return null;
  }

  const handleUserDismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onDismiss();
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={
        mode === 'intro'
          ? 'Touch anywhere to enter'
          : 'Golden Apple transition, tap to continue'
      }
      onClick={handleUserDismiss}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleUserDismiss();
        }
      }}
      className="fixed inset-0 z-[65] flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#0D2B22_0%,#071510_40%,#050706_86%)] select-none cursor-pointer focus-visible:outline-none"
    >
      {/* Subtle 24k Gold ambient glow behind centered Golden Apple video */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[min(78vw,420px)] h-[min(78vw,420px)] rounded-full bg-radial from-[#F5B800]/22 via-[#0D2B22]/30 to-transparent blur-3xl animate-gold-pulse"
      />

      {/* Full-screen centered Golden Apple Intro / Transition Video */}
      <div className="relative z-10 flex items-center justify-center w-full h-full px-4 py-10">
        {!videoFailed ? (
          <video
            ref={videoRef}
            autoPlay
            muted
            loop={mode === 'intro'}
            playsInline
            preload="auto"
            onError={() => setVideoFailed(true)}
            className="w-full h-full max-w-[680px] max-h-[82vh] object-contain rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
          >
            <source src="/assets/gemini_generated_video_810FDAF4.mp4" type="video/mp4" />
            <source
              src="/gemini_generated_video_810FDAF4.mp4"
              type="video/mp4"
              onError={() => setVideoFailed(true)}
            />
          </video>
        ) : (
          <div className="relative flex flex-col items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-8 rounded-full bg-radial from-[#FFF8C4]/35 via-[#F5B800]/18 to-transparent blur-2xl animate-gold-pulse"
            />
            <div className="relative w-52 h-52 sm:w-64 sm:h-64 rounded-[36px] overflow-hidden border border-[#D4AF37]/45 shadow-[0_20px_70px_rgba(245,184,0,0.28)] bg-[#050706]">
              <img
                src="/pwa-512x512.png"
                alt="Golden Apple Emblem"
                className="w-full h-full object-cover animate-float-apple"
              />
            </div>
          </div>
        )}
      </div>

      {/* Subtle pulsing gold prompt pill */}
      <div className="pointer-events-none fixed bottom-16 sm:bottom-14 inset-x-0 z-20 flex justify-center px-4">
        {mode === 'intro' ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#FFF8C4]/80 bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] px-5 py-2.5 text-xs sm:text-sm font-bold text-[#050706] shadow-[0_6px_28px_rgba(245,184,0,0.48)] animate-pulse">
            <span>✨ Touch Anywhere to Enter</span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/65 bg-[#050706]/85 px-4 py-1.5 text-[11px] sm:text-xs font-medium text-[#FFF8C4] shadow-[0_4px_18px_rgba(0,0,0,0.75)] backdrop-blur-md">
            <span>✨ Tap to Continue</span>
          </div>
        )}
      </div>
    </div>
  );
};
