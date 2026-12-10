import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { backend } from '@/game/store';
import { useUser } from '@/hooks/useUser';
import { Json, User, findWinnerQuestion, getOptionsArray, rankWithTies } from '@/types/propBets';
import { Trophy, Medal, Award, Sparkles, Music, ChevronRight } from 'lucide-react';
import { AppScreen, ErrorScreen, LoadingScreen } from '@/components/AppScreen';
import { content } from '@/content/party';

const navyButton = { backgroundColor: '#1E3141' };

// A small badge for each player's pick to win: the team's initials, coloured
// by the team's position in the question's options.
const TEAM_COLOURS = ['#E3A86A', '#5B8DEF', '#B48AE0', '#7FC8A9'];
function TeamBadge({ pick, options }: { pick?: string; options: string[] }) {
  if (!pick) return null;
  const i = options.indexOf(pick);
  if (i < 0) return null;
  const words = pick.trim().split(/\s+/);
  const label = (words.length > 1 ? words.map((w) => w[0]).join('') : pick).slice(0, 3).toUpperCase();
  return (
    <span
      className="w-10 h-10 rounded-full flex items-center justify-center text-[11px] font-extrabold bg-[#0f2a44] flex-shrink-0"
      style={{ border: `2px solid ${TEAM_COLOURS[i % TEAM_COLOURS.length]}`, color: '#F2EADF' }}
      title={`Picked ${pick}`}
      aria-label={`Picked ${pick}`}
    >
      {label}
    </span>
  );
}

export default function Leaderboard() {
  const { user, isLoading: userLoading } = useUser();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [userPicks, setUserPicks] = useState<Record<string, string>>({});
  const [winnerOptions, setWinnerOptions] = useState<string[]>([]);
  const [showGlobal, setShowGlobal] = useState(!user);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);
  const [hasSubmittedPicks, setHasSubmittedPicks] = useState<boolean | null>(null);

  // Players who joined but haven't submitted are sent back to finish their slip
  useEffect(() => {
    if (!user) return;
    backend
      .from('user_answers')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .then(({ count, error }) => setHasSubmittedPicks(error ? true : (count || 0) > 0));
  }, [user]);

  useEffect(() => {
    if (hasSubmittedPicks === false && !submissionsLocked && !isLoading) {
      navigate('/betting-slip');
    }
  }, [hasSubmittedPicks, submissionsLocked, isLoading, navigate]);

  useEffect(() => {
    if (!userLoading && !user) setShowGlobal(true);
  }, [user, userLoading]);

  const loadAll = async () => {
    setLoadError(false);
    try {
      const [usersRes, settingsRes, betsRes] = await Promise.all([
        backend.from('users').select('*').order('total_score', { ascending: false }),
        backend.from('app_settings').select('submissions_locked').eq('id', 'global').single(),
        backend.from('prop_bets').select('id, question_text, options'),
      ]);
      if (usersRes.error) throw usersRes.error;
      setUsers(usersRes.data || []);
      setSubmissionsLocked(settingsRes.data?.submissions_locked || false);

      const winnerQ = findWinnerQuestion(betsRes.data || []);
      if (winnerQ) {
        setWinnerOptions(getOptionsArray((winnerQ as { options?: Json }).options ?? []));
        const { data } = await backend.from('user_answers').select('user_id, answer').eq('prop_bet_id', winnerQ.id);
        const picks: Record<string, string> = {};
        (data || []).forEach(row => {
          picks[row.user_id] = row.answer;
        });
        setUserPicks(picks);
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAll();

    const refreshUsers = async () => {
      const { data } = await backend.from('users').select('*').order('total_score', { ascending: false });
      if (data) setUsers(data);
    };

    // Live scores: the admin grading updates users.total_score
    const channel = backend
      .channel('leaderboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, refreshUsers)
      .subscribe();

    return () => {
      backend.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredUsers = useMemo(
    () => (showGlobal || !user ? users : users.filter(u => u.group_name === user.group_name || !u.group_name)),
    [showGlobal, users, user],
  );
  const ranks = useMemo(() => rankWithTies(filteredUsers.map(u => u.total_score)), [filteredUsers]);

  const anyScored = users.some(u => u.total_score > 0);

  const getRankIcon = (rank: number) => {
    // Before any answers are graded everyone is tied, so skip the trophies
    if (!anyScored) return <span className="w-6 text-center text-muted-foreground" aria-label="Not ranked yet">–</span>;
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-primary" aria-label="1st place" />;
      case 2:
        return <Medal className="w-6 h-6 text-muted-foreground" aria-label="2nd place" />;
      case 3:
        return <Award className="w-6 h-6 text-secondary" aria-label="3rd place" />;
      default:
        return <span className="w-6 text-center text-muted-foreground font-bold" aria-label={`Rank ${rank}`}>{rank}</span>;
    }
  };

  if (userLoading || isLoading) return <LoadingScreen label="Loading leaderboard…" />;
  if (loadError) return <ErrorScreen message="Couldn't load the leaderboard." onRetry={loadAll} />;

  return (
    <AppScreen className="p-4">
      {/* Header */}
      <header className="flex items-center justify-between mb-6 gap-2">
        <h1 className="text-2xl font-bold text-white">Leaderboard</h1>
        {user && !submissionsLocked && (
          <Button size="sm" onClick={() => navigate('/betting-slip')} className="text-white rounded-lg" style={navyButton}>
            Edit Picks
          </Button>
        )}
        {!user && !submissionsLocked && (
          <Button size="sm" onClick={() => navigate('/')} className="text-white rounded-lg" style={navyButton}>
            Join the game
          </Button>
        )}
      </header>

      {/* Group / everyone toggle */}
      {user && (
        <div className="glass-card rounded-xl p-4 mb-6 flex items-center justify-center gap-4">
          <Label
            htmlFor="scope-toggle"
            className={`font-semibold transition-colors truncate ${!showGlobal ? 'text-primary' : 'text-muted-foreground'}`}
          >
            {user.group_name || 'My Group'}
          </Label>
          <Switch
            id="scope-toggle"
            checked={showGlobal}
            onCheckedChange={setShowGlobal}
            aria-label={showGlobal ? 'Showing everyone' : `Showing ${user.group_name}`}
            className="data-[state=checked]:bg-accent data-[state=unchecked]:bg-primary flex-shrink-0"
          />
          <Label
            htmlFor="scope-toggle"
            className={`font-semibold transition-colors ${showGlobal ? 'text-primary' : 'text-muted-foreground'}`}
          >
            Everyone
          </Label>
        </div>
      )}

      {!submissionsLocked && (
        <div className="glass-card rounded-xl p-4 mb-6 text-center">
          <p className="text-foreground font-medium text-sm">
            {content.leaderboardHint}
          </p>
        </div>
      )}

      {/* Leaderboard List */}
      <ol className="space-y-3" aria-label="Players ranked by points">
        {filteredUsers.length === 0 ? (
          <li className="glass-card rounded-xl p-6 text-center text-muted-foreground">
            No players yet. Share the link to get your party in!
          </li>
        ) : (
          filteredUsers.map((u, index) => {
            const rank = ranks[index];
            const isCurrentUser = u.id === user?.id;
            const hidden = !submissionsLocked && !isCurrentUser;
            const canOpen = !hidden;

            const rowContent = (
              <>
                <div className="flex items-center justify-center w-8 flex-shrink-0">{getRankIcon(rank)}</div>

                <div className="flex-1 min-w-0 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-bold truncate flex items-center ${isCurrentUser ? 'text-primary' : 'text-foreground'} ${hidden ? 'blur-sm select-none' : ''}`}
                      aria-hidden={hidden}
                    >
                      <span className="truncate">{u.name}</span>
                      {u.achievements?.includes('spanish_complete') && (
                        <span className="ml-1 flex-shrink-0" title={content.badges.cards.label}>{content.badges.cards.emoji}</span>
                      )}
                      {u.achievements?.includes('fun_facts_complete') && (
                        <span className="ml-1 flex-shrink-0" title={content.badges.facts.label}>{content.badges.facts.emoji}</span>
                      )}
                      {isCurrentUser && <span className="ml-2 text-xs flex-shrink-0">(You)</span>}
                    </p>
                    {hidden && <span className="sr-only">Hidden player</span>}
                    {u.group_name && (
                      <p className={`text-sm text-muted-foreground truncate ${hidden ? 'blur-sm select-none' : ''}`} aria-hidden={hidden}>
                        {u.group_name}
                      </p>
                    )}
                  </div>
                  {submissionsLocked && <TeamBadge pick={userPicks[u.id]} options={winnerOptions} />}
                </div>

                <div className="text-right flex-shrink-0">
                  <p className="text-2xl font-black text-primary">{u.total_score}</p>
                  <p className="text-xs text-muted-foreground">{u.total_score === 1 ? 'point' : 'points'}</p>
                </div>
                {canOpen && <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" aria-hidden="true" />}
              </>
            );

            const rowClass = `glass-card rounded-xl p-4 flex items-center gap-4 w-full text-left ${
              isCurrentUser ? 'ring-2 ring-primary' : ''
            }`;

            return (
              <li key={u.id}>
                {canOpen ? (
                  <button
                    type="button"
                    onClick={() => navigate(`/player/${u.id}`)}
                    className={`${rowClass} transition-colors hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}
                    aria-label={`${isCurrentUser ? 'Your picks' : `${u.name}'s picks`}, ${u.total_score} points`}
                  >
                    {rowContent}
                  </button>
                ) : (
                  <div className={rowClass}>{rowContent}</div>
                )}
              </li>
            );
          })
        )}
      </ol>

      {user && (
        <div className="mt-6 space-y-3">
          <Button onClick={() => navigate('/fun-facts')} className="w-full py-3 rounded-xl text-white font-semibold text-sm" style={navyButton}>
            <Sparkles className="w-4 h-4 mr-2" aria-hidden="true" />
            {content.facts.menuLabel}
          </Button>
          <Button onClick={() => navigate('/learn-espanol')} className="w-full py-3 rounded-xl text-white font-semibold text-sm" style={navyButton}>
            <Music className="w-4 h-4 mr-2" aria-hidden="true" />
            {content.cards.menuLabel}
          </Button>
          <p className="text-center pt-2">
            <button type="button" onClick={() => navigate('/')} className="text-white/80 underline text-sm">
              Playing as {user.name} · switch player
            </button>
          </p>
        </div>
      )}
    </AppScreen>
  );
}
