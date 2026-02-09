import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@/hooks/useUser';
import { PropBet, User, getOptionsArray } from '@/types/propBets';
import { ArrowLeft, Check, X, Minus } from 'lucide-react';
import bettingSlipBackground from '@/assets/betting-slip-background.png';
import coquiGif from '@/assets/coqui-reference.gif';

const COQUI_QUESTION_ID = 'c69a06a5-bc78-4148-9028-02c85e6468ff';

interface UserAnswer {
  prop_bet_id: string;
  answer: string;
  is_correct: boolean | null;
}

export default function PlayerPicks() {
  const { userId } = useParams<{ userId: string }>();
  const { user, isLoading: userLoading } = useUser();
  const navigate = useNavigate();
  const [player, setPlayer] = useState<User | null>(null);
  const [propBets, setPropBets] = useState<PropBet[]>([]);
  const [answers, setAnswers] = useState<Record<string, UserAnswer>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/');
    }
  }, [user, userLoading, navigate]);

  useEffect(() => {
    const fetchData = async () => {
      if (!userId) return;

      try {
        // Fetch the player's info
        const { data: playerData, error: playerError } = await supabase
          .from('users')
          .select('*')
          .eq('id', userId)
          .single();

        if (playerError) throw playerError;
        setPlayer(playerData);

        // Fetch all prop bets
        const { data: bets, error: betsError } = await supabase
          .from('prop_bets')
          .select('*')
          .order('sort_order');

        if (betsError) throw betsError;
        setPropBets(bets || []);

        // Fetch the player's answers
        const { data: playerAnswers, error: answersError } = await supabase
          .from('user_answers')
          .select('prop_bet_id, answer, is_correct')
          .eq('user_id', userId);

        if (answersError) throw answersError;

        const answersMap: Record<string, UserAnswer> = {};
        (playerAnswers || []).forEach((a) => {
          answersMap[a.prop_bet_id] = a;
        });
        setAnswers(answersMap);
      } catch (error) {
        console.error('Error fetching player data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [userId]);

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

  const getCorrectIcon = (isCorrect: boolean | null) => {
    if (isCorrect === true) return <Check className="w-5 h-5 text-green-500" />;
    if (isCorrect === false) return <X className="w-5 h-5 text-red-500" />;
    return <Minus className="w-5 h-5 text-muted-foreground" />;
  };

  if (userLoading || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-foreground text-xl">Loading...</div>
      </div>
    );
  }

  if (!player) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-foreground text-xl">Player not found</div>
      </div>
    );
  }

  const isOwnPicks = user?.id === userId;

  return (
    <div 
      className="min-h-screen pb-8 bg-cover bg-center bg-fixed"
      style={{ backgroundImage: `url(${bettingSlipBackground})` }}
    >
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-accent/30 p-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate('/leaderboard')}
            className="text-foreground"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">
              {isOwnPicks ? 'Your Picks' : `${player.name}'s Picks`}
            </h1>
            <p className="text-sm text-muted-foreground">{player.group_name} • {player.total_score} points</p>
          </div>
        </div>
      </div>

      {/* Picks by Category */}
      <div className="p-4 space-y-8">
        {categoryOrder.map(category => {
          const bets = groupedBets[category];
          if (!bets) return null;

          return (
            <div key={category}>
              <h2 className="category-header">{category}</h2>
              <div className="space-y-4">
                {bets.map((bet) => {
                  const userAnswer = answers[bet.id];
                  const hasAnswer = !!userAnswer;

                  return (
                    <div key={bet.id} className="glass-card rounded-xl p-4">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-foreground font-medium mb-3 flex-1">
                          <span className="text-primary mr-2">{bet.sort_order}.</span>
                          {bet.question_text}
                        </p>
                        {hasAnswer && getCorrectIcon(userAnswer.is_correct)}
                      </div>
                      
                      {/* Show Coqui GIF for the Coqui question */}
                      {bet.id === COQUI_QUESTION_ID && (
                        <img 
                          src={coquiGif} 
                          alt="Coqui reference" 
                          className="w-32 h-auto rounded-lg mb-3"
                        />
                      )}
                      
                      {bet.is_text_input ? (
                        <div className="bg-muted/50 rounded-lg px-3 py-2 text-foreground">
                          {userAnswer?.answer || <span className="text-muted-foreground italic">No answer</span>}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {getOptionsArray(bet.options).map((option) => (
                            <div
                              key={option}
                              className={`pill-option ${
                                userAnswer?.answer === option ? 'pill-option-selected' : 'opacity-50'
                              }`}
                            >
                              {option}
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Show correct answer if graded */}
                      {bet.correct_answer && userAnswer?.is_correct === false && (
                        <p className="text-sm text-green-500 mt-2">
                          Correct answer: {bet.correct_answer}
                        </p>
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
