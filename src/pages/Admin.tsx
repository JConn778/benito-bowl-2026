import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { PropBet, User, UserAnswer, getOptionsArray } from '@/types/propBets';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { CheckCircle, Circle, Trash2, Users, Lock, Unlock, Loader2, X, Eye, ChevronDown, ChevronUp } from 'lucide-react';
import bettingSlipBackground from '@/assets/betting-slip-background.png';

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [propBets, setPropBets] = useState<PropBet[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({ totalUsers: 0, answeredUsers: 0 });
  const [users, setUsers] = useState<User[]>([]);
  const [userAnswers, setUserAnswers] = useState<UserAnswer[]>([]);
  const [showPlayers, setShowPlayers] = useState(false);
  const [showPlayerAnswers, setShowPlayerAnswers] = useState(false);
  const [expandedPlayer, setExpandedPlayer] = useState<string | null>(null);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);
  const [isTogglingLock, setIsTogglingLock] = useState(false);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate password server-side by attempting to fetch admin data
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'get_admin_data' },
        headers: { 'x-admin-password': passwordInput }
      });

      if (error || !data) {
        setPasswordInput('');
        toast.error('Invalid password');
        return;
      }

      // Password validated server-side, store for future requests
      setAdminPassword(passwordInput);
      setIsAuthenticated(true);
      
      setPropBets(data.propBets || []);
      setStats(data.stats);
      setUsers(data.users || []);
      setUserAnswers(data.userAnswers || []);
      setSubmissionsLocked(data.submissionsLocked || false);

      // Set current answers
      const currentAnswers: Record<string, string> = {};
      (data.propBets || []).forEach((bet: PropBet) => {
        if (bet.correct_answer) {
          currentAnswers[bet.id] = bet.correct_answer;
        }
      });
      setAnswers(currentAnswers);
    } catch (error) {
      console.error('Auth error:', error);
      setPasswordInput('');
      toast.error('Authentication failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleLock = async () => {
    setIsTogglingLock(true);
    try {
      const { error } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'toggle_submissions_lock', locked: !submissionsLocked },
        headers: { 'x-admin-password': adminPassword }
      });

      if (error) throw error;

      setSubmissionsLocked(!submissionsLocked);
      toast.success(submissionsLocked ? 'Submissions unlocked!' : 'Submissions locked!');
    } catch (error) {
      console.error('Error toggling lock:', error);
      toast.error('Failed to toggle lock');
    } finally {
      setIsTogglingLock(false);
    }
  };

  const [savingBetId, setSavingBetId] = useState<string | null>(null);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [clearingBetId, setClearingBetId] = useState<string | null>(null);

  const handleAnswerChange = async (betId: string, value: string) => {
    // Update local state immediately for responsive UI
    const newAnswers = { ...answers, [betId]: value };
    setAnswers(newAnswers);
    
    // Auto-save this single answer
    setSavingBetId(betId);
    try {
      const { error } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'save_and_grade', answers: newAnswers },
        headers: { 'x-admin-password': adminPassword }
      });

      if (error) throw error;
      toast.success('Answer saved & graded!');
      
      // Refresh user scores in background
      const { data } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'get_admin_data' },
        headers: { 'x-admin-password': adminPassword }
      });
      if (data) {
        setUsers(data.users || []);
        setUserAnswers(data.userAnswers || []);
      }
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Failed to save answer');
    } finally {
      setSavingBetId(null);
    }
  };

  const handleClearAnswer = async (betId: string) => {
    if (!confirm('Clear this answer?')) return;
    
    setClearingBetId(betId);
    try {
      const { error } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'clear_answer', bet_id: betId },
        headers: { 'x-admin-password': adminPassword }
      });

      if (error) throw error;
      
      // Update local state
      setAnswers(prev => {
        const newAnswers = { ...prev };
        delete newAnswers[betId];
        return newAnswers;
      });
      
      // Refresh user scores
      const { data } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'get_admin_data' },
        headers: { 'x-admin-password': adminPassword }
      });
      if (data) {
        setUsers(data.users || []);
        setUserAnswers(data.userAnswers || []);
      }
      
      toast.success('Answer cleared!');
    } catch (error) {
      console.error('Error clearing answer:', error);
      toast.error('Failed to clear answer');
    } finally {
      setClearingBetId(null);
    }
  };

  const handleClearAllAnswers = async () => {
    if (!confirm('Clear all answers?')) return;
    
    setIsClearingAll(true);
    try {
      const { error } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'clear_all_answers' },
        headers: { 'x-admin-password': adminPassword }
      });

      if (error) throw error;
      
      setAnswers({});
      
      // Refresh data
      const { data } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'get_admin_data' },
        headers: { 'x-admin-password': adminPassword }
      });
      if (data) {
        setPropBets(data.propBets || []);
        setUsers(data.users || []);
        setUserAnswers(data.userAnswers || []);
      }
      
      toast.success('All answers cleared!');
    } catch (error) {
      console.error('Error clearing all answers:', error);
      toast.error('Failed to clear all answers');
    } finally {
      setIsClearingAll(false);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Delete ${userName}?`)) {
      return;
    }

    try {
      const { error } = await supabase.functions.invoke('admin-operations', {
        body: { action: 'delete_user', user_id: userId },
        headers: { 'x-admin-password': adminPassword }
      });

      if (error) throw error;

      // Update local state
      setUsers(prev => prev.filter(u => u.id !== userId));
      setStats(prev => ({ ...prev, totalUsers: prev.totalUsers - 1 }));
      
      toast.success(`${userName} has been removed`);
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Failed to delete user');
    }
  };

  const categoryOrder = ['Pre-Game Props', 'Commercial Props', 'First Half Props', 'Apple Music Super Bowl Halftime Show ft. Bad Bunny Props', 'Second Half Props', 'Post-Game Props'];

  const groupedBets = propBets.reduce((acc, bet) => {
    if (!acc[bet.category]) acc[bet.category] = [];
    acc[bet.category].push(bet);
    return acc;
  }, {} as Record<string, PropBet[]>);

  // Get answers for a specific user
  const getPlayerAnswers = (userId: string) => {
    return userAnswers.filter(a => a.user_id === userId);
  };

  // Get question text by prop_bet_id
  const getQuestionText = (propBetId: string) => {
    const bet = propBets.find(b => b.id === propBetId);
    return bet ? `${bet.sort_order}. ${bet.question_text}` : 'Unknown question';
  };

  // Get users who have submitted answers
  const usersWithSubmissions = users.filter(user => 
    userAnswers.some(a => a.user_id === user.id)
  );

  const answeredQuestions = Object.values(answers).filter(a => a?.trim()).length;

  // Password gate
  if (!isAuthenticated) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center p-4 bg-cover bg-center bg-fixed"
        style={{ backgroundImage: `url(${bettingSlipBackground})` }}
      >
        <form onSubmit={handlePasswordSubmit} className="w-full max-w-xs">
          <Input
            type="password"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            className="bg-input border-accent/30 text-foreground text-center"
            autoFocus
            disabled={isLoading}
          />
        </form>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-foreground text-xl">Loading admin panel...</div>
      </div>
    );
  }

  return (
    <div 
      className="min-h-screen pb-8 p-4 bg-cover bg-center bg-fixed"
      style={{ backgroundImage: `url(${bettingSlipBackground})` }}
    >
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground mb-2">Admin Panel</h1>
        <p className="text-muted-foreground">Set correct answers and grade submissions</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="glass-card rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-primary">{stats.totalUsers}</p>
          <p className="text-sm text-muted-foreground">Total Players</p>
        </div>
        <div className="glass-card rounded-xl p-4 text-center">
          <p className="text-3xl font-black text-accent">{stats.answeredUsers}</p>
          <p className="text-sm text-muted-foreground">Submitted Picks</p>
        </div>
      </div>

      {/* Submissions Lock Toggle */}
      <div className="glass-card rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {submissionsLocked ? (
              <Lock className="w-5 h-5 text-destructive" />
            ) : (
              <Unlock className="w-5 h-5 text-primary" />
            )}
            <div>
              <p className="text-foreground font-medium">
                {submissionsLocked ? 'Submissions Locked' : 'Submissions Open'}
              </p>
              <p className="text-sm text-muted-foreground">
                {submissionsLocked ? 'Players cannot submit new picks' : 'Players can submit picks'}
              </p>
            </div>
          </div>
          <Button
            onClick={handleToggleLock}
            disabled={isTogglingLock}
            variant={submissionsLocked ? "default" : "destructive"}
            size="sm"
          >
            {isTogglingLock ? '...' : submissionsLocked ? 'Unlock' : 'Lock'}
          </Button>
        </div>
      </div>

      {/* Manage Players Section */}
      <div className="glass-card rounded-xl p-4 mb-6">
        <button
          onClick={() => setShowPlayers(!showPlayers)}
          className="w-full flex items-center justify-between text-foreground font-medium"
        >
          <span className="flex items-center gap-2">
            <Users className="w-5 h-5 text-primary" />
            Manage Players ({users.length})
          </span>
          <span className="text-muted-foreground">{showPlayers ? '▲' : '▼'}</span>
        </button>
        
        {showPlayers && (
          <div className="mt-4 space-y-2 max-h-64 overflow-y-auto">
            {users.map(user => (
              <div key={user.id} className="flex items-center justify-between p-3 bg-background/50 rounded-lg">
                <div>
                  <p className="text-foreground font-medium">{user.name}</p>
                  <p className="text-sm text-muted-foreground">{user.group_name} • {user.total_score} pts</p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDeleteUser(user.id, user.name)}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
            {users.length === 0 && (
              <p className="text-muted-foreground text-center py-4">No players yet</p>
            )}
          </div>
        )}
      </div>

      {/* Progress & Clear All */}
      <div className="glass-card rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-foreground font-medium">Answers Set</span>
            <span className="text-primary font-bold ml-2">{answeredQuestions}/{propBets.length}</span>
      </div>

      {/* View Player Answers Section */}
      <div className="glass-card rounded-xl p-4 mb-6">
        <button
          onClick={() => setShowPlayerAnswers(!showPlayerAnswers)}
          className="w-full flex items-center justify-between text-foreground font-medium"
        >
          <span className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-accent" />
            View Player Answers ({usersWithSubmissions.length} submitted)
          </span>
          <span className="text-muted-foreground">{showPlayerAnswers ? '▲' : '▼'}</span>
        </button>
        
        {showPlayerAnswers && (
          <div className="mt-4 space-y-2 max-h-96 overflow-y-auto">
            {usersWithSubmissions.length === 0 ? (
              <p className="text-muted-foreground text-center py-4">No submissions yet</p>
            ) : (
              usersWithSubmissions.map(user => {
                const playerAnswers = getPlayerAnswers(user.id);
                const isExpanded = expandedPlayer === user.id;
                
                return (
                  <div key={user.id} className="bg-background/50 rounded-lg overflow-hidden">
                    <button
                      onClick={() => setExpandedPlayer(isExpanded ? null : user.id)}
                      className="w-full flex items-center justify-between p-3 hover:bg-background/70 transition-colors"
                    >
                      <div className="text-left">
                        <p className="text-foreground font-medium">{user.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {user.group_name} • {playerAnswers.length} answers • {user.total_score} pts
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-muted-foreground" />
                      )}
                    </button>
                    
                    {isExpanded && (
                      <div className="px-3 pb-3 space-y-2">
                        {playerAnswers
                          .sort((a, b) => {
                            const betA = propBets.find(p => p.id === a.prop_bet_id);
                            const betB = propBets.find(p => p.id === b.prop_bet_id);
                            return (betA?.sort_order || 0) - (betB?.sort_order || 0);
                          })
                          .map(answer => {
                            const bet = propBets.find(b => b.id === answer.prop_bet_id);
                            return (
                              <div 
                                key={answer.id} 
                                className={`p-2 rounded text-sm ${
                                  answer.is_correct === true 
                                    ? 'bg-primary/20 border border-primary/30' 
                                    : answer.is_correct === false 
                                    ? 'bg-destructive/20 border border-destructive/30'
                                    : 'bg-muted/30'
                                }`}
                              >
                                <p className="text-muted-foreground text-xs mb-1">
                                  {bet?.sort_order}. {bet?.question_text?.substring(0, 60)}...
                                </p>
                                <p className="text-foreground font-medium flex items-center gap-2">
                                  {answer.answer}
                                  {answer.is_correct === true && (
                                    <CheckCircle className="w-4 h-4 text-primary" />
                                  )}
                                  {answer.is_correct === false && (
                                    <X className="w-4 h-4 text-destructive" />
                                  )}
                                </p>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
          {answeredQuestions > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAllAnswers}
              disabled={isClearingAll}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              {isClearingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4 mr-1" />}
              Clear All
            </Button>
          )}
        </div>
      </div>

      {/* Questions by Category */}
      <div className="space-y-8">
        {categoryOrder.map(category => {
          const bets = groupedBets[category];
          if (!bets) return null;

          return (
            <div key={category}>
              <h2 className="category-header">{category}</h2>
              <div className="space-y-4">
                {bets.map((bet) => {
                  const hasAnswer = !!answers[bet.id]?.trim();

                  return (
                    <div key={bet.id} className="glass-card rounded-xl p-4">
                      <div className="flex items-start gap-3 mb-3">
                        {hasAnswer ? (
                          <CheckCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                        )}
                        <p className="text-foreground font-medium flex-1">
                          <span className="text-primary mr-2">{bet.sort_order}.</span>
                          {bet.question_text}
                        </p>
                        {hasAnswer && (
                          <button
                            onClick={() => handleClearAnswer(bet.id)}
                            disabled={clearingBetId === bet.id}
                            className="text-destructive hover:text-destructive/80 p-1"
                            title="Clear answer"
                          >
                            {clearingBetId === bet.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <X className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </div>

                      {bet.is_text_input ? (
                        <Input
                          placeholder="Enter correct answer..."
                          value={answers[bet.id] || ''}
                          onChange={(e) => handleAnswerChange(bet.id, e.target.value)}
                          className="bg-input border-accent/30 text-foreground"
                        />
                      ) : (
                        <div className="flex flex-wrap gap-2 relative">
                          {savingBetId === bet.id && (
                            <div className="absolute inset-0 flex items-center justify-center bg-background/50 rounded-lg z-10">
                              <Loader2 className="w-5 h-5 animate-spin text-primary" />
                            </div>
                          )}
                          {getOptionsArray(bet.options).map((option) => (
                            <button
                              key={String(option)}
                              onClick={() => handleAnswerChange(bet.id, String(option))}
                              disabled={savingBetId !== null}
                              className={`pill-option ${
                                answers[bet.id] === String(option) ? 'pill-option-selected' : ''
                              } ${savingBetId !== null ? 'opacity-50' : ''}`}
                            >
                              {String(option)}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
