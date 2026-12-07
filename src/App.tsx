import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CalendarPlus, Check, Copy, MapPin } from 'lucide-react';
import { AmbientStageCanvas } from './components/AmbientStageCanvas';
import { AnimatedFlyer } from './components/AnimatedFlyer';
import { CountdownStrip } from './components/CountdownStrip';
import {
  SoundtrackPlayer,
  type SoundtrackPlayerHandle,
} from './components/SoundtrackPlayer';
import { PWAInstallButton } from './components/PWAInstallButton';

function downloadCalendarInvite() {
  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//36 Candles & A Cold Case//EN',
    'BEGIN:VEVENT',
    'UID:whitney-36-candles-cold-case-20270206@idaclaire',
    'DTSTAMP:20261207T150000Z',
    'DTSTART:20270207T003000Z',
    'DTEND:20270207T033000Z',
    'SUMMARY:36 Candles & A Cold Case: Whitney’s Golden Apple Birthday Mystery',
    'LOCATION:Ida Claire, 7300 Jones Maltsberger Rd, San Antonio, TX',
    'DESCRIPTION:A Murder Mystery Dinner honoring Whitney White’s 36th Birthday & 12-Year Teaching MVP Milestone. Please keep the murder mystery confidential—it is a surprise to Whitney until the very last minute leading up to the dinner by the Host. Dress Code: Vintage Southern Prep & Faculty Chic (Accented in Yellow!). RSVP to Trent by January 20th.',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'whitney-golden-apple-mystery.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [isLive, setIsLive] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [clueLensActive, setClueLensActive] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const soundtrackRef = useRef<SoundtrackPlayerHandle | null>(null);

  const handleActivateLive = () => {
    flushSync(() => {
      setIsLive(true);
    });
    soundtrackRef.current?.playFromGesture();
  };

  const handleResetStatic = () => {
    setIsLive(false);
    setClueLensActive(false);
    setShowOriginal(false);
    soundtrackRef.current?.stop();
  };

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(
        'Ida Claire, 7300 Jones Maltsberger Rd, San Antonio, TX'
      );
      setCopiedAddress(true);
      window.setTimeout(() => setCopiedAddress(false), 2400);
    } catch {
      setCopiedAddress(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0D2B22] via-[#071611] to-[#060908] text-[#F5EFE0] overflow-x-hidden flex flex-col justify-between">
      {/* Ambient Stage Canvas — remains completely off until flyer is clicked/tapped */}
      <AmbientStageCanvas isLive={isLive} />

      {/* Single-Screen Mobile-First Stage (expands cleanly on desktop) */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 lg:py-10 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Primary Focal Anchor: Interactive Flyer */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <AnimatedFlyer
              isLive={isLive}
              onActivateLive={handleActivateLive}
              onResetStatic={handleResetStatic}
              clueLensActive={clueLensActive}
              onToggleClueLens={() => setClueLensActive((v) => !v)}
              showOriginal={showOriginal}
              onToggleOriginal={() => {
                setShowOriginal((v) => !v);
                setClueLensActive(false);
              }}
            />
          </div>

          {/* Right Column: Concise Single-Screen Evening Dossier */}
          <div className="lg:col-span-7 space-y-5 pb-14 lg:pb-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <span>A Murder Mystery Dinner</span>
              <span aria-hidden="true">·</span>
              <span>Saturday, Feb 6, 2027</span>
              <span aria-hidden="true">·</span>
              <span>6:30 PM</span>
              <span aria-hidden="true">·</span>
              <span>San Antonio, TX</span>
            </div>

            <h1 className="font-display font-bold text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.08] tracking-tight text-[#FFF8C4] [text-wrap:balance]">
              Whitney’s Golden Apple Birthday Mystery
            </h1>

            <p className="text-sm sm:text-base leading-relaxed text-[#D8CFAF] max-w-2xl">
              In honor of{' '}
              <span className="text-[#FFF8C4] font-medium">Whitney White’s 36th Birthday</span> &amp;{' '}
              <span className="text-[#FFF8C4] font-medium">12-Year Teaching MVP Milestone</span>. A
              botched sabotage, a missing grant, and 35 suspects... who is trying to ruin
              Whitney’s big night?
            </p>

            {/* Host's Surprise Notice */}
            <div className="rounded-xl border border-[#D4AF37]/30 bg-[#060908]/65 px-4 py-3 text-xs sm:text-sm leading-relaxed text-[#F5DF97] max-w-2xl">
              <span className="font-semibold text-[#FFF8C4]">Host’s Confidential Note:</span>{' '}
              The murder mystery is a surprise to Whitney until the very last minute leading up to
              the dinner by the Host—please keep it under wraps.
            </div>

            {/* Compact 2x2 Key Event Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0D2B22]/55 px-4 py-3">
                <span className="text-[11px] font-medium text-[#B8AE90]">Venue</span>
                <p className="font-display font-bold text-base text-[#FFF8C4] mt-0.5">
                  Ida Claire
                </p>
                <p className="text-xs text-[#D8CFAF]">
                  7300 Jones Maltsberger Rd, San Antonio, TX
                </p>
              </div>

              <div className="rounded-xl border border-[#D4AF37]/25 bg-[#0D2B22]/55 px-4 py-3">
                <span className="text-[11px] font-medium text-[#B8AE90]">Dress Code</span>
                <p className="font-display font-bold text-base text-[#F5B800] mt-0.5">
                  Vintage Southern Prep &amp; Faculty Chic
                </p>
                <p className="text-xs text-[#FFF8C4]">Accented in Yellow</p>
              </div>
            </div>

            {/* Real-time Countdown */}
            <CountdownStrip />

            {/* Touch-Friendly Single-Screen Actions (min 44px height) */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={downloadCalendarInvite}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#D4AF37] via-[#F5B800] to-[#D4AF37] text-[#060908] text-xs sm:text-sm font-bold hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF8C4]"
              >
                <CalendarPlus className="w-4 h-4" />
                <span>Add to Calendar</span>
              </button>

              <a
                href="https://maps.google.com/?q=7300+Jones+Maltsberger+Rd,+San+Antonio,+TX"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/35 bg-[#0D2B22]/75 text-xs sm:text-sm font-medium text-[#FFF8C4] hover:border-[#F5B800]/70 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
              >
                <MapPin className="w-4 h-4 text-[#F5B800]" />
                <span>Directions</span>
              </a>

              <button
                type="button"
                onClick={handleCopyAddress}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D4AF37]/30 bg-[#060908]/60 text-xs sm:text-sm font-medium text-[#D8CFAF] hover:border-[#F5B800]/60 hover:text-[#FFF8C4] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F5B800]"
              >
                {copiedAddress ? (
                  <>
                    <Check className="w-4 h-4 text-[#F5B800]" />
                    <span>Address Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#D4AF37]" />
                    <span>Copy Address</span>
                  </>
                )}
              </button>

              <PWAInstallButton />
            </div>
          </div>
        </div>
      </main>

      {/* Compact Floating Gold-and-Emerald Audio Control Bar (shown once Live) */}
      <SoundtrackPlayer
        ref={soundtrackRef}
        isLive={isLive}
        isPlaying={musicPlaying}
        onPlayingChange={setMusicPlaying}
      />
    </div>
  );
}
