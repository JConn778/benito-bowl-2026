import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Copy, Share2, Check, Lock, Unlock, ListChecks, Trophy, UserPlus, Link2, Loader2, PartyPopper, Play, Users } from 'lucide-react';
import Login from '@/pages/Login';
import loginBackground from '@/assets/login-background.png';
import { content } from '@/content/party';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AppScreen, ErrorScreen, LoadingScreen } from '@/components/AppScreen';
import qrcode from './vendor/qrcode';
import { decodePayload, extractData, validateGame, validatePicks, validateResults, LIMITS } from './linkCodec';
import { game } from './store';
import { useGameVersion } from './useGameVersion';

const navy = { backgroundColor: '#1E3141' };

// ---------- QR + share ----------

const QR_MAX_URL = 1800;

function QrCode({ text, label }: { text: string; label: string }) {
  const path = useMemo(() => {
    try {
      const qr = qrcode(0, 'L');
      qr.addData(text);
      qr.make();
      const n = qr.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c + 4} ${r + 4}h1v1h-1z`;
      return { d, size: n + 8 };
    } catch {
      return null;
    }
  }, [text]);
  if (!path) return null;
  return (
    <svg viewBox={`0 0 ${path.size} ${path.size}`} role="img" aria-label={label} className="w-full max-w-[220px] mx-auto rounded-lg bg-white" shapeRendering="crispEdges">
      <rect width={path.size} height={path.size} fill="#fff" />
      <path d={path.d} fill="#14212c" />
    </svg>
  );
}

export function SharePanel({ url, title, text, qrLabel }: { url: string | null; title: string; text: string; qrLabel: string }) {
  const [copied, setCopied] = useState(false);
  if (!url) {
    return (
      <div className="flex justify-center py-6" role="status">
        <Loader2 className="w-6 h-6 animate-spin text-primary" aria-label="Making link" />
      </div>
    );
  }
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    toast.success('Link copied');
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="space-y-3">
      {url.length <= QR_MAX_URL ? (
        <QrCode text={url} label={qrLabel} />
      ) : (
        <p className="text-xs text-muted-foreground text-center">This link is too long for a QR code. Share or copy it instead.</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {canShare && (
          <Button
            type="button"
            className="btn-gold"
            onClick={() => navigator.share({ title, text, url }).catch(() => undefined)}
          >
            <Share2 className="w-4 h-4 mr-1" aria-hidden="true" /> Share
          </Button>
        )}
        <Button type="button" onClick={copy} className={`text-white ${canShare ? '' : 'col-span-2'}`} style={navy}>
          {copied ? <Check className="w-4 h-4 mr-1" aria-hidden="true" /> : <Copy className="w-4 h-4 mr-1" aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy link'}
        </Button>
      </div>
    </div>
  );
}

function Card({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section className="glass-card rounded-xl p-4 space-y-3">
      <h2 className="flex items-center gap-2 text-foreground font-bold">{icon}{title}</h2>
      {children}
    </section>
  );
}

// ---------- start screen ----------

const reloadTo = (hash: string) => {
  window.location.hash = hash;
  window.location.reload();
};

const forgetPlayer = () => {
  try {
    localStorage.removeItem(content.userKey);
  } catch {
    /* ignore */
  }
};

function StartScreen() {
  const navigate = useNavigate();
  const hosted = game.hostedGame();
  const joined = game.joinedGame();
  const big = 'w-full h-14 text-lg font-bold rounded-xl shadow-lg';
  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(180deg, #16283a, #1d1a18)' }}>
    <main
      className="min-h-screen flex flex-col items-center mx-auto w-full max-w-[480px] sm:shadow-2xl"
      style={{ backgroundImage: `url(${loginBackground})`, backgroundSize: 'cover', backgroundPosition: 'center top', backgroundColor: '#1E3141' }}
    >
      <h1 className="sr-only">{content.appName}: {content.tagline}</h1>
      <div className="w-full max-w-[320px] px-4 mt-[30vh] pb-10 space-y-3">
        <Button className={`${big} btn-gold`} onClick={() => navigate('/host/new')}>
          <PartyPopper className="w-5 h-5 mr-2" aria-hidden="true" /> Host a game
        </Button>
        {hosted && (
          <Button className={`${big} text-white`} style={navy} onClick={() => { game.resumeHostedGame(); forgetPlayer(); reloadTo('#/host'); }}>
            <Play className="w-5 h-5 mr-2" aria-hidden="true" /> <span className="truncate">Resume “{hosted.title}”</span>
          </Button>
        )}
        {joined && (
          <Button className={`${big} text-white`} style={navy} onClick={() => { game.resumeJoinedGame(); reloadTo(joined.hasResults ? '#/leaderboard' : '#/'); }}>
            <Users className="w-5 h-5 mr-2" aria-hidden="true" /> <span className="truncate">Back to “{joined.title}”</span>
          </Button>
        )}
        <p className="text-white text-center text-sm drop-shadow pt-1">Got an invite? Open the link your host sent you.</p>

        <details className="glass-card rounded-xl p-4 text-sm text-foreground mt-4">
          <summary className="font-semibold cursor-pointer">How it works</summary>
          <ol className="list-decimal pl-5 space-y-1.5 mt-3 text-muted-foreground">
            <li>The host creates a game and shares the invite link or QR code.</li>
            <li>Everyone makes picks on their own phone and sends them back with their own link. Or pass one phone around.</li>
            <li>The host locks picks at kickoff and taps the right answers as the game goes.</li>
            <li>The host shares a results link so everyone sees the leaderboard and their graded picks.</li>
          </ol>
          <p className="mt-3 text-muted-foreground">
            No accounts and no server. Games are saved in this browser, and the leaderboard lives on the host's phone.
          </p>
        </details>
        <button
          type="button"
          className="w-full text-white/90 underline text-sm drop-shadow pt-2"
          onClick={() => { game.toSample(true); forgetPlayer(); reloadTo('#/'); }}
        >
          Try it with sample players
        </button>
      </div>
    </main>
    </div>
  );
}

/** "/" shows the start screen until this device has a game, then the join screen. */
export function Root() {
  useGameVersion();
  return game.mode() === 'none' ? <StartScreen /> : <Login />;
}

// ---------- host: create ----------

export function HostNew() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('Game day');
  const [groups, setGroups] = useState('');
  const [lockAt, setLockAt] = useState('');

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const when = lockAt ? Math.floor(new Date(lockAt).getTime() / 1000) : null;
    if (when && when * 1000 < Date.now()) {
      toast.error('Pick a kickoff time in the future, or leave it empty');
      return;
    }
    game.createHostGame({ title, groups: groups.split(','), lockAt: when });
    navigate('/host', { replace: true });
  };

  return (
    <AppScreen className="p-4">
      <form onSubmit={create} className="glass-card rounded-xl p-5 space-y-4 mt-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Host a game</h1>
          <p className="text-sm text-muted-foreground mt-1">
            This phone becomes the host. Players join from a link you share, and send their picks back the same way. No accounts, no
            server.
          </p>
        </div>
        <div className="space-y-1">
          <Label htmlFor="g-title" className="text-foreground">Game name</Label>
          <Input id="g-title" value={title} maxLength={LIMITS.title} onChange={(e) => setTitle(e.target.value)} className="bg-input border-accent/30 text-foreground" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="g-groups" className="text-foreground">Groups (optional, comma-separated)</Label>
          <Input id="g-groups" value={groups} placeholder="Couch, Kitchen, Patio" onChange={(e) => setGroups(e.target.value)} className="bg-input border-accent/30 text-foreground" />
        </div>
        <div className="space-y-1">
          <Label htmlFor="g-lock" className="text-foreground">Picks close at (optional)</Label>
          <Input id="g-lock" type="datetime-local" value={lockAt} onChange={(e) => setLockAt(e.target.value)} className="bg-input border-accent/30 text-foreground" />
          <p className="text-xs text-muted-foreground">Or lock picks yourself at kickoff.</p>
        </div>
        <p className="text-xs text-muted-foreground">
          Starts with 25 ready-made questions. You can edit, reorder, add or import your own (CSV) in the host panel; do that before you
          share the invite. To play on one phone, make picks here and tap “switch player” to pass it on.
        </p>
        <Button type="submit" className="w-full h-12 btn-gold text-base">Create game</Button>
        <button type="button" onClick={() => navigate(-1)} className="w-full text-sm text-muted-foreground underline">Cancel</button>
      </form>
    </AppScreen>
  );
}

// ---------- host: dashboard ----------

export function HostDashboard() {
  const navigate = useNavigate();
  const version = useGameVersion();
  const meta = game.meta();
  const isHost = meta.mode === 'host';
  const [joinUrl, setJoinUrl] = useState<string | null>(null);
  const [resultsUrl, setResultsUrl] = useState<string | null>(null);
  const [paste, setPaste] = useState('');
  const locked = isHost && game.isLocked();
  const graded = isHost && game.isGraded();

  useEffect(() => {
    if (!isHost) return;
    game.joinLink().then(setJoinUrl);
    if (graded) game.resultsLink().then(setResultsUrl);
    else setResultsUrl(null);
  }, [isHost, graded, version]);

  if (!isHost) {
    return (
      <ErrorScreen message="This phone isn't hosting a game.">
        <Button className="w-full btn-gold" onClick={() => navigate('/host/new')}>Host a game</Button>
      </ErrorScreen>
    );
  }

  const players = game.players().filter((p) => p.picks > 0);

  const addPasted = async () => {
    const data = extractData(paste, 'p');
    if (!data) {
      toast.error("That doesn't look like a picks link");
      return;
    }
    try {
      const p = validatePicks(await decodePayload(data));
      if (!p) throw new Error('invalid');
      if (p.i !== meta.gameId) {
        toast.error('That link is for a different game');
        return;
      }
      const r = game.acceptPicks(p);
      if (r.ok) {
        toast.success(r.replaced ? `Updated ${r.name}'s picks` : `Added ${r.name}`);
        setPaste('');
      } else toast.error(r.reason === 'locked' ? 'Picks are locked, so new picks are refused' : 'This phone is not hosting that game');
    } catch {
      toast.error("Couldn't read that link");
    }
  };

  return (
    <AppScreen className="p-4 pb-10 space-y-4">
      <header className="pt-2">
        <p className="text-xs uppercase tracking-widest text-primary font-bold">You're hosting</p>
        <h1 className="text-2xl font-bold text-white">{meta.title}</h1>
        <p className="text-sm text-white/80">
          Game code {meta.gameId} · {locked ? 'picks locked' : meta.lockAt ? `picks close ${new Date(meta.lockAt * 1000).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : 'picks open'}
        </p>
      </header>

      <Card icon={<UserPlus className="w-5 h-5 text-primary" />} title="1. Invite players">
        <p className="text-sm text-muted-foreground">Players scan this or open the link on their own phone, make their picks, then send them back to you.</p>
        <SharePanel url={joinUrl} title={meta.title} text={`Join "${meta.title}" and make your picks`} qrLabel="QR code for the join link" />
        <Button variant="link" className="text-primary px-0" onClick={() => navigate('/')}>Make your own picks on this phone</Button>
      </Card>

      <Card icon={<Link2 className="w-5 h-5 text-primary" />} title={`2. Collect picks (${players.length})`}>
        <p className="text-sm text-muted-foreground">
          Open each player's "send to host" link on this phone, in this browser (scanning their QR code with the camera works). Or
          paste it here:
        </p>
        <div className="flex gap-2">
          <Label htmlFor="paste" className="sr-only">Paste a picks link</Label>
          <Input id="paste" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste a picks link" className="bg-input border-accent/30 text-foreground" />
          <Button type="button" onClick={addPasted} className="btn-gold" disabled={!paste.trim()}>Add</Button>
        </div>
        {players.length > 0 ? (
          <ul className="text-sm text-foreground divide-y divide-white/10">
            {players.map((p) => (
              <li key={p.name} className="py-1.5 flex justify-between gap-2">
                <span className="truncate">{p.name}</span>
                <span className="text-muted-foreground truncate">{p.group}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground italic">No picks yet.</p>
        )}
      </Card>

      <Card icon={locked ? <Lock className="w-5 h-5 text-primary" /> : <Unlock className="w-5 h-5 text-primary" />} title="3. Kick off">
        <p className="text-sm text-muted-foreground">
          {locked ? 'Picks are locked. Links that arrive now are refused.' : 'Lock picks when the game starts. After that, everyone can see everyone’s picks.'}
        </p>
        <Button
          type="button"
          className={locked ? 'w-full text-white' : 'w-full btn-gold'}
          style={locked ? navy : undefined}
          onClick={() => {
            game.setLocked(!locked);
            toast.success(locked ? 'Picks reopened' : 'Picks locked');
          }}
        >
          {locked ? 'Reopen picks' : 'Lock picks now'}
        </Button>
      </Card>

      <Card icon={<ListChecks className="w-5 h-5 text-primary" />} title="4. Call the game">
        <p className="text-sm text-muted-foreground">Tap the right answer for each question as it happens. Scores update on the leaderboard.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" className="btn-gold" onClick={() => navigate('/admin')}>Enter answers</Button>
          <Button type="button" className="text-white" style={navy} onClick={() => navigate('/leaderboard')}>Leaderboard</Button>
        </div>
      </Card>

      <Card icon={<Trophy className="w-5 h-5 text-primary" />} title="5. Share the results">
        {graded ? (
          <>
            <p className="text-sm text-muted-foreground">
              The standings live on this phone. Send this link so everyone can see the leaderboard and their graded picks. Share it
              again after you enter more answers.
            </p>
            <SharePanel url={resultsUrl} title={`${meta.title}: results`} text={`Results for "${meta.title}"`} qrLabel="QR code for the results link" />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Enter at least one answer to make a results link.</p>
        )}
      </Card>

      <p className="text-xs text-white/80 text-center px-4">
        Everything is stored in this browser on this phone. The leaderboard lives here, so keep this phone for the whole game.
      </p>
    </AppScreen>
  );
}

// ---------- link handlers ----------

function useDecoded<T>(validate: (raw: unknown) => T | null) {
  const { data = '' } = useParams<{ data: string }>();
  const [state, setState] = useState<{ value: T | null; error: boolean }>({ value: null, error: false });
  useEffect(() => {
    let alive = true;
    decodePayload(data)
      .then((raw) => {
        const v = validate(raw);
        if (alive) setState({ value: v, error: !v });
      })
      .catch(() => alive && setState({ value: null, error: true }));
    return () => {
      alive = false;
    };
  }, [data, validate]);
  return state;
}

const forget = () => {
  try {
    localStorage.removeItem(content.userKey);
  } catch {
    /* ignore */
  }
};

export function JoinLink() {
  const navigate = useNavigate();
  const { value, error } = useDecoded(validateGame);
  useEffect(() => {
    if (!value) return;
    const before = game.meta();
    const role = game.joinFromLink(value);
    // A different game on this phone means a different player
    if (before.gameId !== value.i) forget();
    navigate(role === 'host' ? '/host' : '/', { replace: true });
  }, [value, navigate]);
  if (error) return <ErrorScreen message="This join link is broken or incomplete. Ask the host to send it again." />;
  return <LoadingScreen label="Opening the game…" />;
}

export function PicksLink() {
  const navigate = useNavigate();
  const { value, error } = useDecoded(validatePicks);
  const [result, setResult] = useState<ReturnType<typeof game.acceptPicks> | null>(null);
  useEffect(() => {
    if (value) setResult(game.acceptPicks(value));
  }, [value]);
  if (error) return <ErrorScreen message="This picks link is broken or incomplete. Ask the player to send it again." />;
  if (!result) return <LoadingScreen label="Adding picks…" />;
  if (!result.ok) {
    return (
      <ErrorScreen
        message={
          result.reason === 'locked'
            ? `Picks are locked, so ${value?.n}'s picks weren't added.`
            : "This is a player's picks for a game this phone isn't hosting. Open it on the host's phone, in the browser they created the game in."
        }
      >
        {result.reason === 'locked' && <Button className="w-full btn-gold" onClick={() => navigate('/host')}>Back to your game</Button>}
      </ErrorScreen>
    );
  }
  return (
    <AppScreen>
      <main className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card rounded-xl p-6 text-center space-y-3 w-full max-w-sm" role="status">
          <Check className="w-10 h-10 text-primary mx-auto" aria-hidden="true" />
          <p className="text-foreground text-lg font-semibold">
            {result.replaced ? `Updated ${result.name}'s picks` : `${result.name} is in!`}
          </p>
          <p className="text-muted-foreground text-sm">{result.players} {result.players === 1 ? 'player has' : 'players have'} sent picks.</p>
          <Button className="w-full btn-gold" onClick={() => navigate('/host', { replace: true })}>Back to your game</Button>
        </div>
      </main>
    </AppScreen>
  );
}

export function ResultsLink() {
  const navigate = useNavigate();
  const { value, error } = useDecoded(validateResults);
  useEffect(() => {
    if (!value) return;
    const role = game.applyResults(value);
    if (role === 'host') toast("That's your own results link. Your game is on this phone already.");
    navigate('/leaderboard', { replace: true });
  }, [value, navigate]);
  if (error) return <ErrorScreen message="This results link is broken or incomplete. Ask the host to send it again." />;
  return <LoadingScreen label="Loading results…" />;
}
