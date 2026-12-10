import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Sparkles, Music } from 'lucide-react';
import { backend } from '@/game/store';
import { useUser } from '@/hooks/useUser';
import { AppScreen } from '@/components/AppScreen';
import { content } from '@/content/party';

const SONG_LYRICS = content.cards.items;

export default function LearnEspanol() {
  const navigate = useNavigate();
  const { user } = useUser();
  const [currentIndex, setCurrentIndex] = useState(() => Math.floor(Math.random() * SONG_LYRICS.length));
  const [showTranslation, setShowTranslation] = useState(false);
  const [seenIndices, setSeenIndices] = useState<number[]>([currentIndex]);

  const currentLyric = SONG_LYRICS[currentIndex];

  const handleNextLyric = async () => {
    setShowTranslation(false);
    
    // Find unseen lyrics
    const unseenIndices = SONG_LYRICS.map((_, i) => i).filter(i => !seenIndices.includes(i));
    
    let nextIndex: number;
    if (unseenIndices.length > 0) {
      nextIndex = unseenIndices[Math.floor(Math.random() * unseenIndices.length)];
    } else {
      // All seen, unlock achievement then reset
      if (user) {
        try {
          await backend.functions.invoke('unlock-achievement', {
            body: { user_id: user.id, achievement: 'spanish_complete' }
          });
        } catch (error) {
          console.error('Failed to unlock achievement:', error);
        }
      }
      
      setSeenIndices([]);
      do {
        nextIndex = Math.floor(Math.random() * SONG_LYRICS.length);
      } while (nextIndex === currentIndex && SONG_LYRICS.length > 1);
    }
    
    setCurrentIndex(nextIndex);
    setSeenIndices(prev => [...prev, nextIndex]);
  };

  return (
    <AppScreen className="p-4">
      {/* Header */}
      <header className="flex items-center justify-between mb-6 gap-2">
        <h1 className="text-xl font-bold text-white">{content.cards.title}</h1>
        <Button
          size="sm"
          onClick={() => navigate('/leaderboard')}
          className="text-white rounded-lg"
          style={{ backgroundColor: '#1E3141' }}
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Leaderboard
        </Button>
      </header>

      {/* Song Card */}
      <div className="glass-card rounded-xl p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Music className="w-5 h-5 text-primary" />
          <span className="text-primary font-bold text-lg">{currentLyric.title}</span>
        </div>
        
        {/* Spanish Lyrics */}
        <div className="mb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">{content.cards.frontLabel}</p>
          <p className="text-foreground text-lg font-medium italic leading-relaxed">
            {currentLyric.front}
          </p>
        </div>

        {/* English Translation */}
        <div className="border-t border-border pt-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">{content.cards.backLabel}</p>
          {showTranslation ? (
            <p className="text-foreground text-lg leading-relaxed" aria-live="polite">
              {currentLyric.back}
            </p>
          ) : (
            <Button
              variant="outline"
              onClick={() => setShowTranslation(true)}
              className="text-sm"
            >
              {content.cards.revealLabel}
            </Button>
          )}
        </div>
      </div>

      {/* Progress */}
      <p className="text-center text-white text-sm mb-4">
        {seenIndices.length} of {SONG_LYRICS.length} {content.cards.unit} discovered
      </p>

      {/* Next Button */}
      <Button
        onClick={handleNextLyric}
        className="w-full py-6 text-lg font-bold rounded-xl text-white"
        style={{ backgroundColor: '#1E3141' }}
      >
        <Sparkles className="w-5 h-5 mr-2" />
        {content.cards.nextLabel}
      </Button>
    </AppScreen>
  );
}
