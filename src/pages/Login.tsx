import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@/hooks/useUser';
import { GROUP_OPTIONS, GroupName } from '@/types/propBets';
import { toast } from 'sonner';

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
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Logo / Title */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-primary mb-2">🏈</h1>
          <h2 className="text-3xl font-bold text-foreground">Super Bowl 60</h2>
          <p className="text-lg text-primary font-semibold mt-1">Prop Bet Party</p>
        </div>

        {/* Login Card */}
        <div className="glass-card rounded-2xl p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-foreground font-semibold">
                Player Name
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 text-lg bg-input border-accent/30 text-foreground placeholder:text-muted-foreground"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="group" className="text-foreground font-semibold">
                Your Group
              </Label>
              <Select value={group} onValueChange={(val) => setGroup(val as GroupName)}>
                <SelectTrigger className="h-12 text-lg bg-input border-accent/30 text-foreground">
                  <SelectValue placeholder="Select your group" />
                </SelectTrigger>
                <SelectContent className="bg-popover border-accent/30">
                  {GROUP_OPTIONS.map((g) => (
                    <SelectItem key={g} value={g} className="text-foreground hover:bg-accent/20">
                      {g}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-14 text-xl font-bold btn-gold rounded-xl animate-pulse-glow"
            >
              {isSubmitting ? 'Joining...' : "Let's Go! 🏈"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
