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
import halftimeBanner from '@/assets/halftime-banner.jpg';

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
    <div className="min-h-screen flex flex-col bg-[hsl(200,85%,75%)]">
      {/* Banner Image */}
      <div className="w-full">
        <img 
          src={halftimeBanner} 
          alt="Halftime Show" 
          className="w-full h-auto object-cover"
        />
      </div>

      {/* Login Form */}
      <div className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md">
          {/* Login Card */}
          <div className="bg-white/20 backdrop-blur-xl border border-white/30 shadow-2xl rounded-2xl p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name" className="text-white font-semibold text-lg">
                  Player Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 text-lg bg-white/90 border-white/50 text-gray-800 placeholder:text-gray-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="group" className="text-white font-semibold text-lg">
                  Your Group
                </Label>
                <Select value={group} onValueChange={(val) => setGroup(val as GroupName)}>
                  <SelectTrigger className="h-12 text-lg bg-white/90 border-white/50 text-gray-800">
                    <SelectValue placeholder="Select your group" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border-gray-200">
                    {GROUP_OPTIONS.map((g) => (
                      <SelectItem key={g} value={g} className="text-gray-800 hover:bg-gray-100">
                        {g}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-14 text-xl font-bold bg-gradient-to-r from-orange-500 to-yellow-500 hover:from-orange-600 hover:to-yellow-600 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300"
              >
                {isSubmitting ? 'Joining...' : "Let's Go!"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
