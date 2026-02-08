import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { PropBet, User, getOptionsArray } from '@/types/propBets';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { CheckCircle, Circle, Save, Trash2, Users } from 'lucide-react';
import bettingSlipBackground from '@/assets/betting-slip-background.png';

export default function Admin() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [propBets, setPropBets] = useState<PropBet[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [stats, setStats] = useState({ totalUsers: 0, answeredUsers: 0 });
  const [users, setUsers] = useState<User[]>([]);
  const [showPlayers, setShowPlayers] = useState(false);

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput === 'DtMF') {
      setIsAuthenticated(true);
    } else {
      setPasswordInput('');
    }
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch prop bets
        const { data: bets, error: betsError } = await supabase
          .from('prop_bets')
          .select('*')
          .order('sort_order');

        if (betsError) throw betsError;

        setPropBets(bets || []);

        // Set current answers
        const currentAnswers: Record<string, string> = {};
        (bets || []).forEach(bet => {
          if (bet.correct_answer) {
            currentAnswers[bet.id] = bet.correct_answer;
          }
        });
        setAnswers(currentAnswers);

        // Get stats
        const { count: totalUsers } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true });

        const { data: usersWithAnswers } = await supabase
          .from('user_answers')
          .select('user_id')
          .limit(1000);

        const uniqueUsers = new Set(usersWithAnswers?.map(a => a.user_id) || []);

        setStats({
          totalUsers: totalUsers || 0,
          answeredUsers: uniqueUsers.size
        });

        // Fetch all users for management
        const { data: allUsers } = await supabase
          .from('users')
          .select('*')
          .order('name');
        
        setUsers(allUsers || []);
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleAnswerChange = (betId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [betId]: value }));
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to delete ${userName}? This will remove all their answers.`)) {
      return;
    }

    try {
      // Delete user answers first
      await supabase
        .from('user_answers')
        .delete()
        .eq('user_id', userId);

      // Delete the user
      await supabase
        .from('users')
        .delete()
        .eq('id', userId);

      // Update local state
      setUsers(prev => prev.filter(u => u.id !== userId));
      setStats(prev => ({ ...prev, totalUsers: prev.totalUsers - 1 }));
      
      toast.success(`${userName} has been removed`);
    } catch (error) {
      console.error('Error deleting user:', error);
      toast.error('Failed to delete user');
    }
  };

  const handleSaveAndGrade = async () => {
    setIsSaving(true);

    try {
      // Update correct answers for all prop bets
      for (const bet of propBets) {
        const correctAnswer = answers[bet.id];
        if (correctAnswer !== undefined) {
          await supabase
            .from('prop_bets')
            .update({ correct_answer: correctAnswer || null })
            .eq('id', bet.id);
        }
      }

      // Grade all user answers
      const { data: allAnswers, error: answersError } = await supabase
        .from('user_answers')
        .select('*');

      if (answersError) throw answersError;

      // Update is_correct for each answer
      for (const answer of allAnswers || []) {
        const bet = propBets.find(b => b.id === answer.prop_bet_id);
        const correctAnswer = answers[answer.prop_bet_id];
        
        if (bet && correctAnswer) {
          const isCorrect = answer.answer.toLowerCase().trim() === correctAnswer.toLowerCase().trim();
          await supabase
            .from('user_answers')
            .update({ is_correct: isCorrect })
            .eq('id', answer.id);
        }
      }

      // Calculate and update scores for each user
      const { data: users } = await supabase.from('users').select('id');

      for (const user of users || []) {
        const { data: userAnswers } = await supabase
          .from('user_answers')
          .select('is_correct')
          .eq('user_id', user.id);

        const score = userAnswers?.filter(a => a.is_correct === true).length || 0;

        await supabase
          .from('users')
          .update({ total_score: score })
          .eq('id', user.id);
      }

      toast.success('Answers saved and scores updated!');
      
      // Refresh prop bets to show updated correct answers
      const { data: updatedBets } = await supabase
        .from('prop_bets')
        .select('*')
        .order('sort_order');

      if (updatedBets) {
        setPropBets(updatedBets);
      }
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Failed to save and grade');
    } finally {
      setIsSaving(false);
    }
  };

  const categoryOrder = ['Pre-Game Props', 'Commercial Props', 'First Half Props', 'Apple Music Super Bowl Halftime Show ft. Bad Bunny Props', 'Second Half Props', 'Post-Game Props'];

  const groupedBets = propBets.reduce((acc, bet) => {
    if (!acc[bet.category]) acc[bet.category] = [];
    acc[bet.category].push(bet);
    return acc;
  }, {} as Record<string, PropBet[]>);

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
      className="min-h-screen pb-28 p-4 bg-cover bg-center bg-fixed"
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

      {/* Progress */}
      <div className="glass-card rounded-xl p-4 mb-6">
        <div className="flex items-center justify-between">
          <span className="text-foreground font-medium">Answers Set</span>
          <span className="text-primary font-bold">{answeredQuestions}/{propBets.length}</span>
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
                        <p className="text-foreground font-medium">
                          <span className="text-primary mr-2">{bet.sort_order}.</span>
                          {bet.question_text}
                        </p>
                      </div>

                      {bet.is_text_input ? (
                        <Input
                          placeholder="Enter correct answer..."
                          value={answers[bet.id] || ''}
                          onChange={(e) => handleAnswerChange(bet.id, e.target.value)}
                          className="bg-input border-accent/30 text-foreground"
                        />
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {getOptionsArray(bet.options).map((option) => (
                            <button
                              key={String(option)}
                              onClick={() => handleAnswerChange(bet.id, String(option))}
                              className={`pill-option ${
                                answers[bet.id] === String(option) ? 'pill-option-selected' : ''
                              }`}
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

      {/* Fixed Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/95 backdrop-blur-sm border-t border-accent/30">
        <Button
          onClick={handleSaveAndGrade}
          disabled={isSaving}
          className="w-full h-14 text-lg font-bold rounded-xl text-white"
          style={{ backgroundColor: '#1E3141' }}
        >
          <Save className="w-5 h-5 mr-2" />
          {isSaving ? 'Saving & Grading...' : 'Save & Grade All'}
        </Button>
      </div>
    </div>
  );
}
