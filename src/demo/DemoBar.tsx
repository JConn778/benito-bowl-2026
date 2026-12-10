import { useEffect, useState } from 'react';
import { Settings2, X, Lock, Unlock, Flag, RotateCcw, Shield, PartyPopper } from 'lucide-react';
import { demo, DEMO_ADMIN_PASSWORD } from './supabaseDemo';

/** Floating "host controls" for the showcase build, so a visitor can play
 * both sides: join as a guest, then kick off and grade the game. */
export default function DemoBar() {
  const [open, setOpen] = useState(false);
  const [, force] = useState(0);

  useEffect(() => {
    const onChange = () => force((n) => n + 1);
    window.addEventListener('benito-demo-change', onChange);
    return () => window.removeEventListener('benito-demo-change', onChange);
  }, []);

  const go = (hash: string) => {
    window.location.hash = hash;
    window.location.reload();
  };

  const clearLocal = () => {
    try {
      localStorage.removeItem('sb60_user');
      localStorage.removeItem('badBunnySeenFacts');
    } catch {
      /* ignore */
    }
  };

  const locked = demo.isLocked();
  const sample = demo.hasSamplePlayers();
  const graded = demo.isGraded();
  const btn =
    'w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1A378]';

  return (
    <div className={`fixed z-50 ${open ? 'right-3' : 'right-0'}`} style={{ top: '45%' }}>
      {open ? (
        <div
          role="dialog"
          aria-label="Demo host controls"
          className="w-[17rem] rounded-xl border border-[#C1A378]/50 bg-[#14212c]/95 backdrop-blur p-3 shadow-2xl text-[#F2EADF]"
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <p className="text-xs leading-snug opacity-90">
              <strong className="block text-sm text-[#E9C989]">{sample ? 'Sample game' : 'Your game'}</strong>
              {sample
                ? 'Join as a guest against sample players, then play host:'
                : 'Saved on this device. Pass the phone around, then run the game:'}
            </p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close host controls" className="p-1 rounded hover:bg-white/10">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            <button
              type="button"
              className={`${btn} bg-white/10 hover:bg-white/15`}
              onClick={() => {
                demo.setLocked(!locked);
                go('#/leaderboard');
              }}
            >
              {locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              {locked ? 'Reopen picks' : '1. Kick off (lock picks)'}
            </button>
            {sample && <button
              type="button"
              className={`${btn} bg-[#C1A378] text-[#14212c] hover:bg-[#d4b88c]`}
              onClick={() => {
                demo.gradeWithSampleKey();
                go('#/leaderboard');
              }}
            >
              <Flag className="w-4 h-4" />
              {graded ? 'Re-grade with sample answers' : '2. Final whistle (grade)'}
            </button>}
            <a href="#/admin" className={`${btn} bg-white/10 hover:bg-white/15`} onClick={() => setOpen(false)}>
              <Shield className="w-4 h-4" />
              {sample ? 'Host panel' : 'Host panel: set answers'} <span className="ml-auto text-xs opacity-80">password: {DEMO_ADMIN_PASSWORD}</span>
            </a>
            <button
              type="button"
              className={`${btn} bg-white/10 hover:bg-white/15`}
              onClick={() => {
                if (!sample && !confirm('Start a new game? Players and picks on this device are cleared.')) return;
                demo.startFresh();
                clearLocal();
                go('#/');
              }}
            >
              <PartyPopper className="w-4 h-4" />
              {sample ? 'Start a real game (no sample players)' : 'New game'}
            </button>
            <button
              type="button"
              className={`${btn} hover:bg-white/10 opacity-90`}
              onClick={() => {
                if (!sample && !confirm('Go back to the sample game? Your game on this device is cleared.')) return;
                demo.reset();
                clearLocal();
                go('#/');
              }}
            >
              <RotateCcw className="w-4 h-4" />
              {sample ? 'Reset sample game' : 'Back to the sample game'}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open demo host controls"
          className="flex flex-col items-center gap-1 rounded-l-lg border border-r-0 border-[#C1A378]/60 bg-[#14212c]/90 backdrop-blur px-1.5 py-2.5 text-[11px] font-semibold text-[#E9C989] shadow-xl hover:bg-[#1c2d3b]"
        >
          <Settings2 className="w-4 h-4" aria-hidden="true" />
          <span style={{ writingMode: 'vertical-rl' }}>Host</span>
        </button>
      )}
    </div>
  );
}
