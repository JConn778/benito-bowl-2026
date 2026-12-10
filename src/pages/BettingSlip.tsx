import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { backend } from '@/game/store';
import { useUser } from '@/hooks/useUser';
import { PropBet, getOptionsArray, groupByCategory } from '@/types/propBets';
import { toast } from 'sonner';
import { Progress } from '@/components/ui/progress';
import { AppScreen, ErrorScreen, LoadingScreen } from '@/components/AppScreen';
import { content } from '@/content/party';

export default function BettingSlip() {
  const { user, isLoading: userLoading } = useUser();
  const navigate = useNavigate();
  const [propBets, setPropBets] = useState<PropBet[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    setLoadError(false);
    try {
      const [betsRes, answersRes, settingsRes] = await Promise.all([
        backend.from('prop_bets').select('*').order('sort_order'),
        backend.from('user_answers').select('*').eq('user_id', user.id),
        backend.from('app_settings').select('submissions_locked').eq('id', 'global').single(),
      ]);
      if (betsRes.error) throw betsRes.error;
      if (answersRes.error) throw answersRes.error;

      setPropBets(betsRes.data || []);
      const existing = answersRes.data || [];
      if (existing.length > 0) {
        setHasSubmitted(true);
        const answersMap: Record<string, string> = {};
        existing.forEach((a) => {
          answersMap[a.prop_bet_id] = a.answer;
        });
        setAnswers(answersMap);
      }
      setSubmissionsLocked(settingsRes.data?.submissions_locked || false);
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const grouped = useMemo(() => groupByCategory(propBets), [propBets]);

  const answeredCount = propBets.filter(b => answers[b.id]?.trim()).length;
  const totalQuestions = propBets.length;
  const progressPercent = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  const togglePill = (betId: string, value: string) => {
    setAnswers(prev => {
      if (prev[betId] === value) {
        const { [betId]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [betId]: value };
    });
  };

  const setText = (betId: string, value: string) => setAnswers(prev => ({ ...prev, [betId]: value }));

  const handleSubmit = async () => {
    if (!user) return;
    if (submissionsLocked) {
      toast.error('Picks are locked. The game has started!');
      return;
    }

    const unanswered = propBets.filter(b => !answers[b.id]?.trim());
    if (unanswered.length > 0) {
      toast.error(`${unanswered.length} question${unanswered.length === 1 ? '' : 's'} left to answer`);
      document.getElementById(`bet-${unanswered[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    setIsSubmitting(true);
    try {
      const answersToSubmit = propBets.map(bet => ({
        prop_bet_id: bet.id,
        answer: answers[bet.id].trim(),
      }));

      const { error } = await backend.functions.invoke('submit-answers', {
        body: { user_id: user.id, answers: answersToSubmit },
      });
      if (error) throw error;

      toast.success(hasSubmitted ? 'Picks updated! 🏈' : 'Your picks are locked in! 🏈');
      setHasSubmitted(true);
      navigate('/leaderboard');
    } catch (error) {
      console.error('Error submitting answers:', error);
      toast.error("Couldn't save your picks. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (userLoading || isLoading) return <LoadingScreen label="Loading questions…" />;
  if (loadError) return <ErrorScreen message="Couldn't load the questions." onRetry={fetchData} />;

  if (totalQuestions === 0) {
    return (
      <ErrorScreen message="The host hasn't added any questions yet. Check back soon!">
        <Button variant="link" className="text-primary" onClick={() => navigate('/leaderboard')}>
          See the leaderboard
        </Button>
      </ErrorScreen>
    );
  }

  return (
    <AppScreen className="pb-32">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-accent/30 p-4">
        <div className="flex items-center justify-between mb-2 gap-2">
          <h1 className="text-xl font-bold text-foreground">Your Picks</h1>
          <div className="flex items-center gap-3">
            {hasSubmitted && (
              <Button variant="ghost" size="sm" className="text-foreground" onClick={() => navigate('/leaderboard')}>
                Leaderboard
              </Button>
            )}
            <span className="text-primary font-semibold" aria-live="polite">
              {answeredCount}/{totalQuestions}
            </span>
          </div>
        </div>
        <Progress value={progressPercent} className="h-2 bg-muted" aria-label="Questions answered" />
      </header>

      {submissionsLocked && (
        <p className="m-4 glass-card rounded-xl p-3 text-center text-sm text-foreground">
          🔒 Picks are locked. Here's what you picked.
        </p>
      )}

      {/* Questions by Category */}
      <div className="p-4 space-y-8">
        {grouped.map(({ category, bets }) => (
          <section key={category} aria-labelledby={`cat-${category}`}>
            <h2 id={`cat-${category}`} className="category-header">{category}</h2>
            <div className="space-y-4">
              {bets.map((bet) => {
                const labelId = `q-${bet.id}`;
                return (
                  <div key={bet.id} id={`bet-${bet.id}`} className="glass-card rounded-xl p-4 scroll-mt-28">
                    <p id={labelId} className="text-foreground font-medium mb-3">
                      <span className="text-primary mr-2">{bet.sort_order}.</span>
                      {bet.question_text}
                    </p>

                    {content.questionPicture?.matches(bet.question_text) && (
                      <img src={content.questionPicture.src} alt={content.questionPicture.alt} className="w-32 h-auto rounded-lg mb-3" />
                    )}

                    {bet.is_text_input ? (
                      <Input
                        aria-labelledby={labelId}
                        placeholder="Your answer…"
                        maxLength={200}
                        value={answers[bet.id] || ''}
                        onChange={(e) => setText(bet.id, e.target.value)}
                        className="bg-input border-accent/30 text-foreground"
                        disabled={submissionsLocked}
                      />
                    ) : (
                      <div className="flex flex-wrap gap-2" role="group" aria-labelledby={labelId}>
                        {getOptionsArray(bet.options).map((option) => (
                          <button
                            key={option}
                            type="button"
                            aria-pressed={answers[bet.id] === option}
                            onClick={() => togglePill(bet.id, option)}
                            disabled={submissionsLocked}
                            className={`pill-option ${answers[bet.id] === option ? 'pill-option-selected' : ''} ${
                              submissionsLocked ? 'opacity-70 cursor-not-allowed' : ''
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Fixed Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-sm border-t border-accent/30">
        <div className="mx-auto max-w-xl p-4" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
          {submissionsLocked ? (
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
              disabled={isSubmitting}
              aria-disabled={answeredCount < totalQuestions}
              className={`w-full h-14 text-lg font-bold rounded-xl text-white ${answeredCount < totalQuestions ? 'opacity-60' : ''}`}
              style={{ backgroundColor: '#1E3141' }}
            >
              {isSubmitting
                ? 'Saving…'
                : answeredCount < totalQuestions
                  ? `${totalQuestions - answeredCount} left to answer`
                  : hasSubmitted
                    ? 'Update Picks'
                    : 'Submit Picks'}
            </Button>
          )}
        </div>
      </div>
    </AppScreen>
  );
}
