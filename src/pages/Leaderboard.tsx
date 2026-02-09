import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@/hooks/useUser';
import { User } from '@/types/propBets';
import { Trophy, Medal, Award, ExternalLink, Sparkles, Music } from 'lucide-react';
import bettingSlipBackground from '@/assets/betting-slip-background.png';
import seahawksLogo from '@/assets/seahawks.svg';
import patriotsLogo from '@/assets/patriots.svg';
import badBunnyShrek from '@/assets/bad-bunny-shrek.png';

const SUPER_BOWL_WINNER_QUESTION_ID = 'fff25da1-74d4-4381-90f7-35d06ff97726';

const getTeamIcon = (answer: string | undefined) => {
  if (!answer) return null;
  
  const normalizedAnswer = answer.toLowerCase().trim();
  if (normalizedAnswer.includes('seahawk')) {
    return <img src={seahawksLogo} alt="Seahawks" className="w-10 h-10 object-contain" />;
  } else if (normalizedAnswer.includes('patriot')) {
    return <img src={patriotsLogo} alt="Patriots" className="w-10 h-10 object-contain" />;
  } else if (normalizedAnswer.includes('bad bunny') || normalizedAnswer.includes('bunny')) {
    return <img src={badBunnyShrek} alt="Bad Bunny" className="w-10 h-10 object-contain" />;
  }
  return null;
};

export default function Leaderboard() {
  const { user, isLoading: userLoading } = useUser();
  const navigate = useNavigate();
  const [users, setUsers] = useState<User[]>([]);
  const [userPicks, setUserPicks] = useState<Record<string, string>>({});
  const [showGlobal, setShowGlobal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);
  const [hasSubmittedPicks, setHasSubmittedPicks] = useState<boolean | null>(null);

  // Check if user has submitted picks
  useEffect(() => {
    const checkUserPicks = async () => {
      if (!user) return;
      
      try {
        const { count, error } = await supabase
          .from('user_answers')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id);

        if (error) throw error;
        setHasSubmittedPicks((count || 0) > 0);
      } catch (error) {
        console.error('Error checking user picks:', error);
        setHasSubmittedPicks(false);
      }
    };

    if (user) {
      checkUserPicks();
    }
  }, [user]);

  // Redirect to betting slip if user hasn't submitted picks
  useEffect(() => {
    if (hasSubmittedPicks === false) {
      navigate('/betting-slip');
    }
  }, [hasSubmittedPicks, navigate]);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/');
    }
  }, [user, userLoading, navigate]);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data, error } = await supabase
          .from('users')
          .select('*')
          .order('total_score', { ascending: false });

        if (error) throw error;
        setUsers(data || []);
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
      } finally {
        setIsLoading(false);
      }
    };

    const fetchAppSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('app_settings')
          .select('submissions_locked')
          .eq('id', 'global')
          .single();

        if (error) throw error;
        setSubmissionsLocked(data?.submissions_locked || false);
      } catch (error) {
        console.error('Error fetching app settings:', error);
      }
    };

    const fetchSuperBowlPicks = async () => {
      try {
        const { data, error } = await supabase
          .from('user_answers')
          .select('user_id, answer')
          .eq('prop_bet_id', SUPER_BOWL_WINNER_QUESTION_ID);

        if (error) throw error;
        
        const picks: Record<string, string> = {};
        (data || []).forEach(row => {
          picks[row.user_id] = row.answer;
        });
        setUserPicks(picks);
      } catch (error) {
        console.error('Error fetching Super Bowl picks:', error);
      }
    };

    fetchUsers();
    fetchSuperBowlPicks();
    fetchAppSettings();

    // Subscribe to realtime updates
    const channel = supabase
      .channel('leaderboard')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users'
        },
        () => {
          fetchUsers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const filteredUsers = showGlobal
    ? users
    : users.filter(u => u.group_name === user?.group_name || !u.group_name);

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-primary" />;
      case 2:
        return <Medal className="w-6 h-6 text-muted-foreground" />;
      case 3:
        return <Award className="w-6 h-6 text-secondary" />;
      default:
        return <span className="w-6 text-center text-muted-foreground font-bold">{rank}</span>;
    }
  };

  if (userLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-foreground text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen p-4 bg-cover bg-center bg-fixed"
      style={{ backgroundImage: `url(${bettingSlipBackground})` }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Leaderboard</h1>
        {!submissionsLocked && (
          <Button
            size="sm"
            onClick={() => navigate('/betting-slip')}
            className="text-white rounded-lg"
            style={{ backgroundColor: '#1E3141' }}
          >
            Edit Picks
          </Button>
        )}
      </div>

      {/* Toggle */}
      <div className="glass-card rounded-xl p-4 mb-6 flex items-center justify-center gap-4">
        <Label 
          htmlFor="scope-toggle" 
          className={`font-semibold transition-colors ${!showGlobal ? 'text-primary' : 'text-muted-foreground'}`}
        >
          {user?.group_name || 'My Group'}
        </Label>
        <Switch
          id="scope-toggle"
          checked={showGlobal}
          onCheckedChange={setShowGlobal}
          className="data-[state=checked]:bg-accent data-[state=unchecked]:bg-primary"
        />
        <Label 
          htmlFor="scope-toggle" 
          className={`font-semibold transition-colors ${showGlobal ? 'text-primary' : 'text-muted-foreground'}`}
        >
          Worldwide
        </Label>
      </div>

      {/* Hidden Players Banner */}
      {!submissionsLocked && (
        <div className="glass-card rounded-xl p-4 mb-6 text-center">
          <p className="text-foreground font-medium text-sm">
            🔒 Players will be revealed when broadcast begins, until then read a bunch of Bad Bunny fun facts or learn some Bad Bunny Spanish!
          </p>
        </div>
      )}

      {/* Leaderboard List */}
      <div className="space-y-3">
        {filteredUsers.length === 0 ? (
          <div className="glass-card rounded-xl p-6 text-center text-muted-foreground">
            No players yet in this group
          </div>
        ) : (
          filteredUsers.map((u, index) => {
            const rank = index + 1;
            const isCurrentUser = u.id === user?.id;
            const shouldBlur = !submissionsLocked && !isCurrentUser;

            return (
              <div
                key={u.id}
                onClick={() => navigate(`/player/${u.id}`)}
                className={`glass-card rounded-xl p-4 flex items-center gap-4 transition-all relative overflow-hidden cursor-pointer hover:bg-accent/10 ${
                  isCurrentUser ? 'ring-2 ring-primary' : ''
                }`}
              >
                <div className="flex items-center justify-center w-8">
                  {getRankIcon(rank)}
                </div>
                
                <div className="flex-1 min-w-0 flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className={`font-bold truncate flex items-center ${isCurrentUser ? 'text-primary' : 'text-foreground'} ${shouldBlur ? 'blur-sm select-none' : ''}`}>
                      <span className="truncate">{u.name}</span>
                      {u.achievements?.includes('spanish_complete') && <span className="ml-1 flex-shrink-0">🇵🇷</span>}
                      {u.achievements?.includes('fun_facts_complete') && <span className="ml-1 flex-shrink-0">🧠</span>}
                      {isCurrentUser && <span className="ml-2 text-xs flex-shrink-0">(You)</span>}
                    </p>
                    {u.group_name && <p className={`text-sm text-muted-foreground truncate ${shouldBlur ? 'blur-sm select-none' : ''}`}>{u.group_name}</p>}
                  </div>
                  {submissionsLocked && getTeamIcon(userPicks[u.id])}
                </div>

                <div className="text-right">
                  <p className="text-2xl font-black text-primary">{u.total_score}</p>
                  <p className="text-xs text-muted-foreground">points</p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Fun Facts Button */}
      <div className="mt-6">
        <Button
          onClick={() => navigate('/fun-facts')}
          className="w-full py-3 px-4 rounded-xl text-white font-semibold text-sm"
          style={{ backgroundColor: '#1E3141' }}
        >
          <Sparkles className="w-4 h-4 mr-2" />
          Bad Bunny Fun Facts
        </Button>
      </div>

      {/* Learn Español Button */}
      <div className="mt-3">
        <Button
          onClick={() => navigate('/learn-espanol')}
          className="w-full py-3 px-4 rounded-xl text-white font-semibold text-sm"
          style={{ backgroundColor: '#1E3141' }}
        >
          <Music className="w-4 h-4 mr-2" />
          Learn Español with Conejo Malo!
        </Button>
      </div>

      {/* Results Link */}
      <div className="mt-3">
        <a
          href="https://www.bovada.lv/sports/football/super-bowl-lx-specials/super-bowl-lx-specials/futures-odd"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-white font-semibold text-sm transition-opacity hover:opacity-90"
          style={{ backgroundColor: '#1E3141' }}
        >
          <ExternalLink className="w-4 h-4" />
          Results of Most Bets Can Be Found Here
        </a>
      </div>

    </div>
  );
}
