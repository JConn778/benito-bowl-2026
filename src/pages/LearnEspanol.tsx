import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ChevronLeft, Sparkles, Music } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@/hooks/useUser';
import bettingSlipBackground from '@/assets/betting-slip-background.png';

interface SongLyric {
  song: string;
  spanish: string;
  english: string;
}

const SONG_LYRICS: SongLyric[] = [
  {
    song: "DtMF",
    spanish: "Debí tirar más fotos de cuando te tuve debí darte más besos y abrazos las veces que pude",
    english: "I should have taken more photos when I had you I should have given you more kisses and hugs the times that I could"
  },
  {
    song: "BAILE INoLVIDABLE",
    spanish: "No no te puedo olvidar no no te puedo borrar tú me enseñaste a querer me enseñaste a bailar",
    english: "No no I cannot forget you no no I cannot erase you you taught me how to love you taught me how to dance"
  },
  {
    song: "LA CANCIÓN",
    spanish: "Pensaba que te había olvidao pero pusieron la canción que cantamos bien borracho",
    english: "I thought I had forgotten you but they played the song we sang while we were really drunk"
  },
  {
    song: "DÁKITI",
    spanish: "Baby si a ti te gusta a mí me encanta tú ere la joya que mi cuello levanta",
    english: "Baby if you like it I love it you are the jewel that my neck shows off"
  },
  {
    song: "NUEVAYoL",
    spanish: "Sigo siendo el mismo desde el primer día el orgullo de la isla y de mi familia",
    english: "I am still the same since the first day the pride of the island and of my family"
  },
  {
    song: "Me Porto Bonito",
    spanish: "Tú no ere bebecita tú ere bebezo-t-a ey mami qué rico tú te ve",
    english: "You are not a little baby you are a big baby hey mommy you look so good"
  },
  {
    song: "EoO",
    spanish: "El mundo da vueltas y yo sigo arriba viviendo mi sueño gozando la vida",
    english: "The world goes round and I am still on top living my dream enjoying life"
  },
  {
    song: "Tití Me Preguntó",
    spanish: "Tití me preguntó si tengo muchas novia hoy tengo a una mañana otra ey",
    english: "Auntie asked me if I have many girlfriends today I have one tomorrow another hey"
  },
  {
    song: "Ojitos Lindos",
    spanish: "Y solo mírame con esos ojitos lindos que con eso yo me olvido de todo el mundo",
    english: "And just look at me with those pretty little eyes because with that I forget about everyone else"
  }
];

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
          await supabase.functions.invoke('unlock-achievement', {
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
    <div 
      className="min-h-screen p-4 bg-cover bg-center bg-fixed"
      style={{ backgroundImage: `url(${bettingSlipBackground})` }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-white">Learn Español 🐰</h1>
        <Button
          size="sm"
          onClick={() => navigate('/leaderboard')}
          className="text-white rounded-lg"
          style={{ backgroundColor: '#1E3141' }}
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Leaderboard
        </Button>
      </div>

      {/* Song Card */}
      <div className="glass-card rounded-xl p-6 mb-4">
        <div className="flex items-center gap-2 mb-4">
          <Music className="w-5 h-5 text-primary" />
          <span className="text-primary font-bold text-lg">{currentLyric.song}</span>
        </div>
        
        {/* Spanish Lyrics */}
        <div className="mb-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Español</p>
          <p className="text-foreground text-lg font-medium italic leading-relaxed">
            "{currentLyric.spanish}"
          </p>
        </div>

        {/* English Translation */}
        <div className="border-t border-border pt-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wide mb-2">English</p>
          {showTranslation ? (
            <p className="text-foreground text-lg leading-relaxed">
              "{currentLyric.english}"
            </p>
          ) : (
            <Button
              variant="outline"
              onClick={() => setShowTranslation(true)}
              className="text-sm"
            >
              Reveal Translation
            </Button>
          )}
        </div>
      </div>

      {/* Progress */}
      <p className="text-center text-white text-sm mb-4">
        {seenIndices.length} of {SONG_LYRICS.length} songs discovered
      </p>

      {/* Next Button */}
      <Button
        onClick={handleNextLyric}
        className="w-full py-6 text-lg font-bold rounded-xl text-white"
        style={{ backgroundColor: '#1E3141' }}
      >
        <Sparkles className="w-5 h-5 mr-2" />
        Another Song!
      </Button>
    </div>
  );
}
