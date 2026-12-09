import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useUser } from '@/hooks/useUser';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { AppScreen, LoadingScreen } from '@/components/AppScreen';

const FUN_FACTS = [
  "Before the global tours, Benito was balancing life as a student and a grocery bagger at Econo; Bad Bunny actually found out the music was blowing up while still bagging groceries for neighbors in Puerto Rico!",
  "The \"Bad Bunny\" persona was born from a hilarious childhood memory where Benito was forced to wear a white rabbit costume to school and looked absolutely miserable in the photo.",
  "At the 2026 Grammys, Bad Bunny became the first artist in the 68-year history of the Grammy Awards to win Album of the Year for an all-Spanish language record with the masterpiece Debí Tirar Más Fotos.",
  "Proving Benito is a true artist, Bad Bunny didn't just study music—the singer actually majored in Audiovisual Communication at the University of Puerto Rico at Arecibo to understand the technical side of the industry.",
  "The very first performance for Benito wasn't at a club or a stadium, but in a church choir; Bad Bunny sang there until age 13 before deciding to pivot into the trap and reggaeton world.",
  "Bad Bunny made history in 2023 by pulling \"double duty\" as both the host and the musical guest for the same episode, becoming one of the few Latin artists to ever lead the show in both roles!",
  "Bad Bunny is a massive professional wrestling nerd and lived out a childhood dream by winning the WWE 24/7 Championship and even competing in a high-profile match at WrestleMania.",
  "In a historic moment for Latin music, the album Un Verano Sin Ti made Bad Bunny the first-ever artist to have a Spanish-language album nominated for the \"Album of the Year\" Grammy in the main category.",
  "Benito is not just a musician; the star is a sports mogul who co-founded Rimas Sports, a dedicated agency that helps Latin American baseball players navigate the Major Leagues.",
  "Benito is a high-fashion trailblazer who made history as the first male Latin artist to appear on the cover of American Vogue, proving the influence of Bad Bunny stretches far beyond the recording studio.",
  "To protest government corruption in Puerto Rico, Benito didn't just tweet—Bad Bunny hopped on a trailer truck in the middle of a massive crowd and performed for the protesters in the streets of San Juan.",
  "Benito has a heart for the island; the Good Bunny Foundation hosts a massive annual event in Puerto Rico where Bad Bunny gives away thousands of toys, instruments, and art supplies to kids.",
  "Bad Bunny is a record-breaking king of the digital age, holding the title of Spotify's most-streamed artist globally for three consecutive years (2020, 2021, and 2022).",
  "For the \"Yo Perreo Sola\" video, Benito spent over three hours in a makeup chair to transform into full drag, using the platform of Bad Bunny to advocate for trans rights and women's safety.",
  "Benito has a quirky obsession with luxury cars but famously drove a 1964 Pontiac GTO in music videos and even brought a Bugatti to a wrestling match just for the \"vibe.\"",
  "Benito is a huge fan of the legendary astrologer Walter Mercado; Bad Bunny even included a tribute to the late icon in the \"Antes Que Se Acabe\" music video.",
  "Benito actually started a career on SoundCloud, and it was the song \"Diles\" that caught the attention of producers who signed Bad Bunny and launched the project into the mainstream.",
  "Bad Bunny broke the internet with a Crocs collaboration; the \"Glow-in-the-Dark\" clogs Benito designed featured Jibbitz charms inspired by personal logos and sold out in less than 16 minutes.",
  "During the pandemic, Benito entertained millions with a three-hour Instagram Live \"party\" where Bad Bunny drank beer, sang along to unreleased tracks, and chatted with over 300,000 fans.",
  "Bad Bunny is the first artist to headline the Coachella Valley Music and Arts Festival while performing a set almost entirely in Spanish.",
  "Benito once surprised fans by performing a full concert on top of a moving bus through the streets of New York City, turning the Bronx into a giant block party for Bad Bunny fans.",
  "Despite the \"Bad\" name, Benito is incredibly close with family and often brings brothers, Bernie and Bysael, along on tour to keep Bad Bunny grounded."
];

const STORAGE_KEY = 'badBunnySeenFacts';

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
          await supabase.functions.invoke('unlock-achievement', {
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
          Bad Bunny Fun Facts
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
        {seenIndices.length} of {FUN_FACTS.length} facts discovered
      </p>

      {/* Action Button */}
      <Button
        onClick={handleNextFact}
        className="w-full py-6 text-lg font-bold rounded-xl text-white"
        style={{ backgroundColor: '#1E3141' }}
      >
        <Sparkles className="w-5 h-5 mr-2" />
        Another Fun Fact!
      </Button>
    </AppScreen>
  );
}
