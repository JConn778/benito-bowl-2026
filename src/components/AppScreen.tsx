import { ReactNode } from 'react';
import { Loader2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import bettingSlipBackground from '@/assets/betting-slip-background.png';

/** Shared full-height page with the blurred stadium background. */
export function AppScreen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn('min-h-screen bg-cover bg-center bg-fixed', className)}
      style={{ backgroundImage: `url(${bettingSlipBackground})`, backgroundColor: '#1E3141' }}
    >
      <div className="mx-auto w-full max-w-xl">{children}</div>
    </div>
  );
}

export function LoadingScreen({ label = 'Loading…' }: { label?: string }) {
  return (
    <AppScreen>
      <div className="min-h-screen flex flex-col items-center justify-center gap-3" role="status" aria-live="polite">
        <Loader2 className="w-8 h-8 animate-spin text-primary" aria-hidden="true" />
        <p className="text-foreground text-lg">{label}</p>
      </div>
    </AppScreen>
  );
}

export function ErrorScreen({ message, onRetry, children }: { message: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <AppScreen>
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card rounded-xl p-6 text-center space-y-4 w-full max-w-sm" role="alert">
          <AlertTriangle className="w-8 h-8 text-primary mx-auto" aria-hidden="true" />
          <p className="text-foreground font-medium">{message}</p>
          {onRetry && (
            <Button onClick={onRetry} className="w-full text-white" style={{ backgroundColor: '#1E3141' }}>
              Try again
            </Button>
          )}
          {children}
        </div>
      </div>
    </AppScreen>
  );
}
