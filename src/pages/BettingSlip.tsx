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
import coquiGif from '@/assets/coqui-reference.gif';

// Question ID that needs the Coqui GIF reference
const COQUI_QUESTION_ID = 'c69a06a5-bc78-4148-9028-02c85e6468ff';

export default function BettingSlip() {
  const { user, isLoading: userLoading } = useUser();
  const navigate = useNavigate();
  const [propBets, setPropBets] = useState<PropBet[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);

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

        // Fetch user's own answers directly (SELECT is now public)
        const { data: existingAnswers, error: answersError } = await supabase
          .from('user_answers')
          .select('*')
          .eq('user_id', user.id);

        if (answersError) throw answersError;

        if (existingAnswers && existingAnswers.length > 0) {
          setHasSubmitted(true);
          const answersMap: Record<string, string> = {};
          existingAnswers.forEach((a) => {
            answersMap[a.prop_bet_id] = a.answer;
          });
          setAnswers(answersMap);
        }

        // Check if submissions are locked
        const { data: settings } = await supabase
          .from('app_settings')
          .select('submissions_locked')
          .eq('id', 'global')
          .single();
        
        setSubmissionsLocked(settings?.submissions_locked || false);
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
    setAnswers(prev => {
      // Toggle off if same value clicked again
      if (prev[betId] === value) {
        const { [betId]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [betId]: value };
    });
  };

  const handleSubmit = async () => {
    if (!user) return;

    if (submissionsLocked) {
      toast.error('Submissions are now closed!');
      return;
    }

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
                    
                    {/* Show Coqui GIF for the Coqui question */}
                    {bet.id === COQUI_QUESTION_ID && (
                      <img 
                        src={coquiGif} 
                        alt="Coqui reference" 
                        className="w-32 h-auto rounded-lg mb-3"
                      />
                    )}
                    
                    {bet.is_text_input ? (
                      <Input
                        placeholder="Your answer..."
                        value={answers[bet.id] || ''}
                        onChange={(e) => handleAnswerChange(bet.id, e.target.value)}
                        className="bg-input border-accent/30 text-foreground"
                        disabled={submissionsLocked}
                      />
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {getOptionsArray(bet.options).map((option) => (
                          <button
                            key={option}
                            onClick={() => !submissionsLocked && handleAnswerChange(bet.id, option)}
                            disabled={submissionsLocked}
                            className={`pill-option ${
                              answers[bet.id] === option ? 'pill-option-selected' : ''
                            } ${submissionsLocked ? 'opacity-70 cursor-not-allowed' : ''}`}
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
        {submissionsLocked ? (
          <div className="space-y-2">
            <p className="text-center text-sm text-muted-foreground">Submissions are now closed</p>
            <Button
              onClick={() => navigate('/leaderboard')}
              className="w-full h-14 text-lg font-bold rounded-xl text-white"
              style={{ backgroundColor: '#1E3141' }}
            >
              View Leaderboard
            </Button>
          </div>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={isSubmitting || answeredCount < totalQuestions}
            className="w-full h-14 text-lg font-bold rounded-xl disabled:opacity-50 text-white"
            style={{ backgroundColor: '#1E3141' }}
          >
            {isSubmitting ? 'Submitting...' : hasSubmitted ? `Update Picks (${answeredCount}/${totalQuestions})` : `Submit Picks (${answeredCount}/${totalQuestions})`}
          </Button>
        )}
      </div>
    </div>
  );
}
