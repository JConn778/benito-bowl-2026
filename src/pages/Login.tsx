import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@/hooks/useUser';
import { GROUP_OPTIONS, GroupName } from '@/types/propBets';
import { toast } from 'sonner';
import loginBackground from '@/assets/login-background.png';

export default function Login() {
  const [name, setName] = useState('');
  const [group, setGroup] = useState<GroupName | ''>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionsLocked, setSubmissionsLocked] = useState(false);
  const [isCheckingLock, setIsCheckingLock] = useState(true);
  const { saveUser } = useUser();
  const navigate = useNavigate();

  useEffect(() => {
    const checkLockStatus = async () => {
      try {
        const { data } = await supabase
          .from('app_settings')
          .select('submissions_locked')
          .eq('id', 'global')
          .single();
        
        setSubmissionsLocked(data?.submissions_locked || false);
      } catch (error) {
        console.error('Error checking lock status:', error);
      } finally {
        setIsCheckingLock(false);
      }
    };

    checkLockStatus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !group) {
      toast.error('Please enter your name and select a group');
      return;
    }

    setIsSubmitting(true);

    try {
      // Use Edge Function for secure user auth
      const { data, error } = await supabase.functions.invoke('user-auth', {
        body: { name: name.trim(), group_name: group }
      });

      if (error) throw error;

      const { user, isNew } = data;
      saveUser(user);
      
      if (isNew) {
        toast.success(`Welcome, ${user.name}! Let's make some picks!`);
      } else {
        toast.success(`Welcome back, ${user.name}!`);
      }
      navigate('/betting-slip');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isCheckingLock) {
    return (
      <div 
        className="min-h-screen flex items-center justify-center"
        style={{
          backgroundImage: `url(${loginBackground})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center top',
          backgroundRepeat: 'no-repeat',
        }}
      />
    );
  }

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-start relative"
      style={{
        backgroundImage: `url(${loginBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center top',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Form positioned between the goalposts - adjust top margin to align */}
      <div className="w-full max-w-[280px] px-4 mt-[38vh]">
        {submissionsLocked ? (
          <div className="space-y-3">
            <p className="text-white text-center font-semibold text-lg mb-4 drop-shadow-lg">
              Submissions are closed!
            </p>
            <Button
              onClick={() => navigate('/leaderboard')}
              className="w-full h-14 text-lg font-bold text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:opacity-90"
              style={{ backgroundColor: '#1E3141' }}
            >
              View Leaderboard
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Name Input - White rounded field */}
            <Input
              type="text"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-14 text-lg bg-white/95 border-0 text-[#423F3D] placeholder:text-[#847E70] rounded-xl shadow-lg font-medium"
            />

            {/* Group Select - White card style */}
            <Select value={group} onValueChange={(val) => setGroup(val as GroupName)}>
              <SelectTrigger className="h-14 text-lg bg-white/95 border-0 text-[#423F3D] rounded-xl shadow-lg font-bold">
                <SelectValue placeholder="Group" />
              </SelectTrigger>
              <SelectContent className="bg-white/95 backdrop-blur border-0 rounded-xl shadow-xl">
                {GROUP_OPTIONS.map((g) => (
                  <SelectItem 
                    key={g} 
                    value={g} 
                    className="text-[#423F3D] hover:bg-[#C1A378]/20 py-3 text-base font-medium cursor-pointer"
                  >
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 text-lg font-bold text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:opacity-90 mt-4"
              style={{ backgroundColor: '#1E3141' }}
            >
              {isSubmitting ? 'Joining...' : "¡VAMOS!"}
            </Button>
          </form>
        )}

        {/* DEV: Quick bypass for testing */}
        <Button
          variant="ghost"
          size="sm"
          onClick={async () => {
            const { data } = await supabase
              .from('users')
              .select('*')
              .eq('name', 'Test Player Alpha')
              .single();
            if (data) {
              saveUser(data);
              navigate('/leaderboard');
            }
          }}
          className="mt-8 text-white/50 hover:text-white text-xs"
        >
          [DEV] Skip to Leaderboard
        </Button>
      </div>

    </div>
  );
}
