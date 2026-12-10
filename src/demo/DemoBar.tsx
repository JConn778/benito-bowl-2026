import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Settings2, X, Lock, Unlock, Flag, RotateCcw, Shield, PartyPopper, LayoutDashboard, Send, LogOut } from 'lucide-react';
import { game } from './supabaseDemo';
import { SharePanel } from './LinkScreens';
import { useGameVersion } from './useGameVersion';

const forgetPlayer = () => {
  try {
    localStorage.removeItem('sb60_user');
    localStorage.removeItem('badBunnySeenFacts');
  } catch {
    /* ignore */
  }
};

/** Reload into a route so every page re-reads the (switched) game. */
const reloadTo = (hash: string) => {
  window.location.hash = hash;
  window.location.reload();
};

/** "Send your picks to the host" sheet, shown on a player's phone after they submit. */
function SendPicksSheet({ onClose }: { onClose: () => void }) {
  const [url, setUrl] = useState<string | null>(null);
  const meta = game.meta();
  useEffect(() => {
    game.picksLink()?.then(setUrl);
  }, []);
  return (
    <div className="fixed inset-0 z-[60] bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="send-title"
        className="w-full max-w-sm glass-card rounded-2xl p-5 space-y-3 bg-[#14212c]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="send-title" className="text-xl font-bold text-foreground">Send your picks to the host</h2>
        <p className="text-sm text-muted-foreground">
          Your picks are only on this phone. Share this link with the host of “{meta.title}”, or let them scan the code. Changed your
          mind? Update your picks and send again before kickoff.
        </p>
        <SharePanel url={url} title={`My picks for ${meta.title}`} text="My picks, open this on the host's phone" qrLabel="QR code for your picks link" />
        <p className="text-xs text-muted-foreground">
          The leaderboard lives on the host's phone. When they share the results link, open it here to see the standings.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="w-full rounded-lg py-2.5 text-sm font-semibold text-[#14212c] bg-[#C1A378] hover:bg-[#d4b88c]"
        >
          Done
        </button>
      </div>
    </div>
  );
}

/** Floating game controls for the Lantern Bay build. */
export default function DemoBar() {
  const [open, setOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const { pathname } = useLocation();
  useGameVersion();
  const meta = game.meta();
  const mode = meta.mode;

  // Pop the send sheet as soon as a player submits picks
  useEffect(() => {
    if (mode === 'player' && meta.pendingShare) setSheet(true);
  }, [mode, meta.pendingShare]);

  const closeSheet = () => {
    setSheet(false);
    game.markShared();
  };

  const locked = game.isLocked();
  const graded = game.isGraded();
  const hosted = mode !== 'host' ? game.hostedGame() : null;
  const btn =
    'w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C1A378]';
  const plain = `${btn} bg-white/10 hover:bg-white/15`;
  const gold = `${btn} bg-[#C1A378] text-[#14212c] hover:bg-[#d4b88c]`;
  const quiet = `${btn} hover:bg-white/10 opacity-90`;
  const nav = (hash: string) => {
    setOpen(false);
    window.location.hash = hash;
  };

  const heading =
    mode === 'sample' ? 'Sample game' : mode === 'host' ? `Hosting: ${meta.title}` : meta.title;
  const blurb =
    mode === 'sample'
      ? 'Fictional players, one device. Join as a guest, then play host:'
      : mode === 'host'
        ? 'This phone holds the game and the leaderboard.'
        : meta.hasResults
          ? 'Showing the results the host shared.'
          : 'Make your picks, then send them to the host.';

  return (
    <>
      {sheet && <SendPicksSheet onClose={closeSheet} />}
      {mode !== 'sample' && pathname === '/' && (
        <p className="fixed top-3 left-1/2 -translate-x-1/2 z-40 max-w-[90vw] truncate rounded-full bg-[#14212c]/90 border border-[#C1A378]/50 px-4 py-1.5 text-sm font-semibold text-[#E9C989] shadow-lg">
          {mode === 'host' ? 'Your picks for' : 'Joining'} “{meta.title}”
        </p>
      )}
      <div className={`fixed z-50 ${open ? 'right-3' : 'right-0'}`} style={{ top: '45%' }}>
        {open ? (
          <div
            role="dialog"
            aria-label="Game controls"
            className="w-[17rem] rounded-xl border border-[#C1A378]/50 bg-[#14212c]/95 backdrop-blur p-3 shadow-2xl text-[#F2EADF]"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <p className="text-xs leading-snug opacity-90 min-w-0">
                <strong className="block text-sm text-[#E9C989] truncate">{heading}</strong>
                {blurb}
              </p>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close game controls" className="p-1 rounded hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              {mode === 'sample' && (
                <>
                  <button type="button" className={plain} onClick={() => { game.setLocked(!locked); reloadTo('#/leaderboard'); }}>
                    {locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    {locked ? 'Reopen picks' : '1. Kick off (lock picks)'}
                  </button>
                  <button type="button" className={gold} onClick={() => { game.gradeWithSampleKey(); reloadTo('#/leaderboard'); }}>
                    <Flag className="w-4 h-4" />
                    {graded ? 'Re-grade with sample answers' : '2. Final whistle (grade)'}
                  </button>
                  <button type="button" className={plain} onClick={() => nav('#/admin')}>
                    <Shield className="w-4 h-4" /> Host panel
                  </button>
                  <button type="button" className={plain} onClick={() => nav('#/host/new')}>
                    <PartyPopper className="w-4 h-4" /> Host a real game
                  </button>
                  {hosted && (
                    <button type="button" className={plain} onClick={() => { game.resumeHostedGame(); forgetPlayer(); reloadTo('#/host'); }}>
                      <LayoutDashboard className="w-4 h-4" /> <span className="truncate">Resume “{hosted.title}”</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className={quiet}
                    onClick={() => { game.toSample(true); forgetPlayer(); reloadTo('#/'); }}
                  >
                    <RotateCcw className="w-4 h-4" /> Reset sample game
                  </button>
                </>
              )}

              {mode === 'host' && (
                <>
                  <button type="button" className={gold} onClick={() => nav('#/host')}>
                    <LayoutDashboard className="w-4 h-4" /> Game dashboard
                  </button>
                  <button type="button" className={plain} onClick={() => { game.setLocked(!locked); setOpen(false); }}>
                    {locked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                    {locked ? 'Reopen picks' : 'Lock picks (kickoff)'}
                  </button>
                  <button type="button" className={plain} onClick={() => nav('#/admin')}>
                    <Shield className="w-4 h-4" /> Enter answers
                  </button>
                  <button type="button" className={quiet} onClick={() => { game.toSample(); forgetPlayer(); reloadTo('#/'); }}>
                    <LogOut className="w-4 h-4" /> Back to the sample game
                  </button>
                </>
              )}

              {mode === 'player' && (
                <>
                  {!meta.hasResults && meta.meId && (
                    <button type="button" className={gold} onClick={() => { setOpen(false); setSheet(true); }}>
                      <Send className="w-4 h-4" /> Send picks to host
                    </button>
                  )}
                  <button
                    type="button"
                    className={quiet}
                    onClick={() => {
                      if (!confirm('Leave this game? Your picks stay saved on this phone if you open the join link again.')) return;
                      game.toSample();
                      forgetPlayer();
                      reloadTo('#/');
                    }}
                  >
                    <LogOut className="w-4 h-4" /> Leave this game
                  </button>
                </>
              )}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open game controls"
            className="flex flex-col items-center gap-1 rounded-l-lg border border-r-0 border-[#C1A378]/60 bg-[#14212c]/90 backdrop-blur px-1.5 py-2.5 text-[11px] font-semibold text-[#E9C989] shadow-xl hover:bg-[#1c2d3b]"
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
            <span style={{ writingMode: 'vertical-rl' }}>{mode === 'player' ? 'Game' : 'Host'}</span>
          </button>
        )}
      </div>
    </>
  );
}
