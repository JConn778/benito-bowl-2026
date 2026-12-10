import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useUser } from '@/hooks/useUser';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { backend } from '@/game/store';
import { AppScreen, LoadingScreen } from '@/components/AppScreen';
import { content } from '@/content/party';

const FUN_FACTS = content.facts.items;
const STORAGE_KEY = `${content.storagePrefix}-seen-facts`;

export default function FunFacts() {
  const { user, isLoading: userLoading } = useUser();
  const navigate = useNavigate();
  const [currentFact, setCurrentFact] = useState<string>('');
  const [seenIndices, setSeenIndices] = useState<number[]>([]);

  useEffect(() => {
    if (!userLoading && !user) {
      navigate('/');
    }
  }, [user, userLoading, navigate]);

  useEffect(() => {
    // Load seen facts from localStorage (may be unavailable or corrupt)
    let seen: number[] = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (Array.isArray(parsed)) seen = parsed.filter((n) => Number.isInteger(n) && n >= 0 && n < FUN_FACTS.length);
    } catch {
      seen = [];
    }
    setSeenIndices(seen);
    
    // Get next unseen fact
    showNextFact(seen);
  }, []);

  const showNextFact = async (seen: number[]) => {
    // Find unseen indices
    let unseenIndices = FUN_FACTS.map((_, i) => i).filter(i => !seen.includes(i));
    
    // If all facts have been seen, unlock achievement then reset
    if (unseenIndices.length === 0) {
      // Unlock achievement
      if (user) {
        try {
          await backend.functions.invoke('unlock-achievement', {
            body: { user_id: user.id, achievement: 'fun_facts_complete' }
          });
        } catch (error) {
          console.error('Failed to unlock achievement:', error);
        }
      }
      
      unseenIndices = FUN_FACTS.map((_, i) => i);
      seen = [];
      try { localStorage.setItem(STORAGE_KEY, '[]'); } catch { /* storage unavailable */ }
      setSeenIndices([]);
    }
    
    // Pick a random unseen fact
    const randomIndex = unseenIndices[Math.floor(Math.random() * unseenIndices.length)];
    setCurrentFact(FUN_FACTS[randomIndex]);
    
    // Mark as seen
    const newSeen = [...seen, randomIndex];
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(newSeen)); } catch { /* storage unavailable */ }
    setSeenIndices(newSeen);
  };

  const handleNextFact = () => {
    showNextFact(seenIndices);
  };

  if (userLoading) return <LoadingScreen />;

  return (
    <AppScreen className="p-4">
      {/* Header */}
      <header className="flex items-center justify-between mb-6 gap-2">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" />
          {content.facts.title}
        </h1>
        <Button
          size="sm"
          onClick={() => navigate('/leaderboard')}
          className="text-white rounded-lg"
          style={{ backgroundColor: '#1E3141' }}
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Leaderboard
        </Button>
      </header>

      {/* Fun Fact Card */}
      <div 
        className="rounded-xl p-6 mb-6 shadow-2xl"
        style={{ backgroundColor: '#1E3141' }}
      >
        <p className="text-white text-lg leading-relaxed" aria-live="polite">
          {currentFact}
        </p>
      </div>

      {/* Progress indicator */}
      <p className="text-center text-white text-sm mb-4">
        {seenIndices.length} of {FUN_FACTS.length} {content.facts.unit} discovered
      </p>

      {/* Action Button */}
      <Button
        onClick={handleNextFact}
        className="w-full py-6 text-lg font-bold rounded-xl text-white"
        style={{ backgroundColor: '#1E3141' }}
      >
        <Sparkles className="w-5 h-5 mr-2" />
        {content.facts.nextLabel}
      </Button>
    </AppScreen>
  );
}
