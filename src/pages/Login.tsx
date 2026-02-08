import { useState } from 'react';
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
  const { saveUser } = useUser();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim() || !group) {
      toast.error('Please enter your name and select a group');
      return;
    }

    setIsSubmitting(true);

    try {
      // Check if user already exists
      const { data: existingUser } = await supabase
        .from('users')
        .select('*')
        .eq('name', name.trim())
        .eq('group_name', group)
        .single();

      if (existingUser) {
        // User exists, log them in
        saveUser(existingUser);
        toast.success(`Welcome back, ${existingUser.name}!`);
        navigate('/betting-slip');
      } else {
        // Create new user
        const { data: newUser, error } = await supabase
          .from('users')
          .insert({ name: name.trim(), group_name: group })
          .select()
          .single();

        if (error) throw error;

        saveUser(newUser);
        toast.success(`Welcome, ${newUser.name}! Let's make some picks!`);
        navigate('/betting-slip');
      }
    } catch (error) {
      console.error('Error:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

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
            className="w-full h-14 text-lg font-bold bg-[#B38D60] hover:bg-[#C1A378] text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 mt-4"
          >
            {isSubmitting ? 'Joining...' : "Let's Go!"}
          </Button>
        </form>
      </div>
    </div>
  );
}
