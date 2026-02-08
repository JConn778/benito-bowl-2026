import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@/hooks/useUser';
import { PropBet, getOptionsArray } from '@/types/propBets';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import bettingSlipBackground from '@/assets/betting-slip-background.png';

export default function BettingSlip() {
  const { user, isLoading: userLoading } = useUser();
  const navigate = useNavigate();
  const [propBets, setPropBets] = useState<PropBet[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/');
    }
  }, [user, userLoading, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      try {
        // Fetch prop bets (still public read)
        const { data: bets, error: betsError } = await supabase
          .from('prop_bets')
          .select('*')
          .order('sort_order');

        if (betsError) throw betsError;
        
        setPropBets(bets || []);

        // Fetch user's own answers via Edge Function
        const { data, error: answersError } = await supabase.functions.invoke('get-user-answers', {
          body: null,
          method: 'GET',
          headers: {}
        });

        // Use query params approach instead
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-user-answers?user_id=${user.id}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'apikey': import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
            }
          }
        );
        
        if (!response.ok) throw new Error('Failed to fetch answers');
        
        const answersData = await response.json();

        if (answersData.answers && answersData.answers.length > 0) {
          setHasSubmitted(true);
          const answersMap: Record<string, string> = {};
          answersData.answers.forEach((a: { prop_bet_id: string; answer: string }) => {
            answersMap[a.prop_bet_id] = a.answer;
          });
          setAnswers(answersMap);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
        toast.error('Failed to load questions');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const groupedBets = useMemo(() => {
    const groups: Record<string, PropBet[]> = {};
    propBets.forEach(bet => {
      if (!groups[bet.category]) {
        groups[bet.category] = [];
      }
      groups[bet.category].push(bet);
    });
    return groups;
  }, [propBets]);

  const categoryOrder = ['Pre-Game Props', 'Commercial Props', 'First Half Props', 'Apple Music Super Bowl Halftime Show ft. Bad Bunny Props', 'Second Half Props', 'Post-Game Props'];
  
  const answeredCount = Object.keys(answers).filter(k => answers[k]?.trim()).length;
  const totalQuestions = propBets.length;
  const progressPercent = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  const handleAnswerChange = (betId: string, value: string) => {
    setAnswers(prev => ({ ...prev, [betId]: value }));
  };

  const handleSubmit = async () => {
    if (!user) return;

    const unanswered = propBets.filter(b => !answers[b.id]?.trim());
    if (unanswered.length > 0) {
      toast.error(`Please answer all ${unanswered.length} remaining questions!`);
      return;
    }

    setIsSubmitting(true);

    try {
      // Prepare answers for submission
      const answersToSubmit = propBets.map(bet => ({
        prop_bet_id: bet.id,
        answer: answers[bet.id].trim()
      }));

      // Use Edge Function to submit answers
      const { error } = await supabase.functions.invoke('submit-answers', {
        body: { user_id: user.id, answers: answersToSubmit }
      });

      if (error) throw error;

      toast.success('Your picks are locked in! 🏈');
      setHasSubmitted(true);
      navigate('/leaderboard');
    } catch (error) {
      console.error('Error submitting answers:', error);
      toast.error('Failed to submit picks. Please try again.');
    } finally {
      setIsSubmitting(false);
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
      className="min-h-screen pb-28 bg-cover bg-center bg-fixed"
      style={{ backgroundImage: `url(${bettingSlipBackground})` }}
    >
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-accent/30 p-4">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-xl font-bold text-foreground">Your Picks</h1>
          <span className="text-primary font-semibold">{answeredCount}/{totalQuestions}</span>
        </div>
        <Progress value={progressPercent} className="h-2 bg-muted" />
      </div>

      {/* Questions by Category */}
      <div className="p-4 space-y-8">
        {categoryOrder.map(category => {
          const bets = groupedBets[category];
          if (!bets) return null;

          return (
            <div key={category}>
              <h2 className="category-header">{category}</h2>
              <div className="space-y-4">
                {bets.map((bet, idx) => (
                  <div key={bet.id} className="glass-card rounded-xl p-4">
                    <p className="text-foreground font-medium mb-3">
                      <span className="text-primary mr-2">{bet.sort_order}.</span>
                      {bet.question_text}
                    </p>
                    
                    {bet.is_text_input ? (
                      <Input
                        placeholder="Your answer..."
                        value={answers[bet.id] || ''}
                        onChange={(e) => handleAnswerChange(bet.id, e.target.value)}
                        className="bg-input border-accent/30 text-foreground"
                        disabled={hasSubmitted}
                      />
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {getOptionsArray(bet.options).map((option) => (
                          <button
                            key={option}
                            onClick={() => !hasSubmitted && handleAnswerChange(bet.id, option)}
                            disabled={hasSubmitted}
                            className={`pill-option ${
                              answers[bet.id] === option ? 'pill-option-selected' : ''
                            } ${hasSubmitted ? 'opacity-70 cursor-not-allowed' : ''}`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Fixed Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-background/95 backdrop-blur-sm border-t border-accent/30">
        {hasSubmitted ? (
          <Button
            onClick={() => navigate('/leaderboard')}
            className="w-full h-14 text-lg font-bold rounded-xl text-white"
            style={{ backgroundColor: '#1E3141' }}
          >
            View Leaderboard
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || answeredCount < totalQuestions}
            className="w-full h-14 text-lg font-bold rounded-xl disabled:opacity-50 text-white"
            style={{ backgroundColor: '#1E3141' }}
          >
            {isSubmitting ? 'Submitting...' : `Submit Picks (${answeredCount}/${totalQuestions})`}
          </Button>
        )}
      </div>
    </div>
  );
}
