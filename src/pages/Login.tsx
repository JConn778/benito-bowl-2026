import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { backend } from '@/game/store';
import { useUser } from '@/hooks/useUser';
import { MAX_GROUP_LENGTH, MAX_NAME_LENGTH } from '@/types/propBets';
import { toast } from 'sonner';
import loginBackground from '@/assets/login-background.png';
import { content } from '@/content/party';

const NEW_GROUP = '__new__';

const fieldClass =
  'h-14 text-lg bg-white/95 border-0 text-[#423F3D] placeholder:text-[#6B665C] rounded-xl shadow-lg font-medium';

export default function Login() {
  const [name, setName] = useState('');
  const [groups, setGroups] = useState<string[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>('');
  const [newGroup, setNewGroup] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const { user, saveUser, clearUser } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const [{ data: settings }, { data: groupRows }] = await Promise.all([
          backend.from('app_settings').select('submissions_locked').eq('id', 'global').single(),
          backend.from('users').select('group_name'),
        ]);
        setSubmissionsLocked(settings?.submissions_locked || false);

        // Most popular groups first
        const counts = new Map<string, number>();
        (groupRows || []).forEach((r: { group_name: string | null }) => {
          const g = r.group_name?.trim();
          if (g) counts.set(g, (counts.get(g) || 0) + 1);
        });
        const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);
        setGroups(sorted);
        if (sorted.length === 0) setSelectedGroup(NEW_GROUP);
      } catch (error) {
        console.error('Error loading game settings:', error);
        setSelectedGroup(NEW_GROUP);
      } finally {
        setIsChecking(false);
      }
    };
    load();
  }, []);

  const groupName = selectedGroup === NEW_GROUP ? newGroup.trim() : selectedGroup;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Enter your name to join');
      return;
    }
    if (!groupName) {
      toast.error(selectedGroup === NEW_GROUP ? 'Give your new group a name' : 'Pick a group to join');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await backend.functions.invoke('user-auth', {
        body: { name: name.trim(), group_name: groupName },
      });
      if (error) throw error;

      const { user: joined, isNew } = data;
      saveUser(joined);
      toast.success(isNew ? `Welcome, ${joined.name}! Time to make your picks.` : `Welcome back, ${joined.name}!`);
      navigate('/betting-slip');
    } catch (error) {
      console.error('Error joining:', error);
      toast.error("Couldn't join right now. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    // On wide screens the poster art sits in a phone-width column
    <div className="min-h-screen" style={{ background: 'linear-gradient(180deg, #16283a, #1d1a18)' }}>
    <main
      className="min-h-screen flex flex-col items-center justify-start relative mx-auto w-full max-w-[480px] sm:shadow-2xl"
      style={{
        backgroundImage: `url(${loginBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundRepeat: 'no-repeat',
        backgroundColor: '#1E3141',
      }}
    >
      <h1 className="sr-only">{content.appName}: {content.tagline}</h1>
      {/* Form sits between the goalposts of the background art */}
      <div className="w-full max-w-[300px] px-4 mt-[34vh] pb-10">
        {isChecking ? null : user ? (
          <div className="space-y-3 text-center">
            <p className="text-white font-semibold text-lg drop-shadow-lg">
              Playing as {user.name}
              <span className="block text-sm font-normal opacity-90">{user.group_name}</span>
            </p>
            <Button
              onClick={() => navigate(submissionsLocked ? '/leaderboard' : '/betting-slip')}
              className="w-full h-14 text-lg font-bold text-white rounded-xl shadow-lg"
              style={{ backgroundColor: '#1E3141' }}
            >
              {submissionsLocked ? 'View Leaderboard' : 'Continue'}
            </Button>
            <button
              type="button"
              onClick={clearUser}
              className="text-white/90 underline text-sm drop-shadow"
            >
              Not you? Switch player
            </button>
          </div>
        ) : submissionsLocked ? (
          <div className="space-y-3">
            <p className="text-white text-center font-semibold text-lg mb-4 drop-shadow-lg">
              Picks are locked. The game is on!
            </p>
            <Button
              onClick={() => navigate('/leaderboard')}
              className="w-full h-14 text-lg font-bold text-white rounded-xl shadow-lg"
              style={{ backgroundColor: '#1E3141' }}
            >
              View Leaderboard
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <label htmlFor="player-name" className="sr-only">Your name</label>
            <Input
              id="player-name"
              type="text"
              placeholder="Your name"
              autoComplete="given-name"
              maxLength={MAX_NAME_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={fieldClass}
            />

            <fieldset className="space-y-2">
              <legend className="text-white text-sm font-semibold drop-shadow mb-2">
                {groups.length ? 'Join a group' : 'Start a group for your party'}
              </legend>
              {groups.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {groups.slice(0, 8).map((g) => (
                    <button
                      key={g}
                      type="button"
                      aria-pressed={selectedGroup === g}
                      onClick={() => setSelectedGroup(g)}
                      className={`pill-option text-sm ${selectedGroup === g ? 'pill-option-selected' : ''}`}
                    >
                      {g}
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-pressed={selectedGroup === NEW_GROUP}
                    onClick={() => setSelectedGroup(NEW_GROUP)}
                    className={`pill-option text-sm inline-flex items-center gap-1 ${selectedGroup === NEW_GROUP ? 'pill-option-selected' : ''}`}
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" /> New group
                  </button>
                </div>
              )}
              {selectedGroup === NEW_GROUP && (
                <>
                  <label htmlFor="new-group" className="sr-only">New group name</label>
                  <Input
                    id="new-group"
                    type="text"
                    placeholder="Group name, e.g. Office Pool"
                    maxLength={MAX_GROUP_LENGTH}
                    value={newGroup}
                    onChange={(e) => setNewGroup(e.target.value)}
                    className={fieldClass}
                  />
                </>
              )}
            </fieldset>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 text-lg font-bold text-white rounded-xl shadow-lg mt-4"
              style={{ backgroundColor: '#1E3141' }}
            >
              {isSubmitting ? 'Joining…' : content.joinCta}
            </Button>
            <p className="text-white/90 text-xs text-center drop-shadow">
              Already played? Use the same name and group to pick up where you left off.
            </p>
          </form>
        )}
      </div>
    </main>
    </div>
  );
}
