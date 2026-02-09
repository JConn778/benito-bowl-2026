import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useUser } from "@/hooks/useUser";
import Login from "./pages/Login";
import BettingSlip from "./pages/BettingSlip";
import Leaderboard from "./pages/Leaderboard";
import FunFacts from "./pages/FunFacts";
import LearnEspanol from "./pages/LearnEspanol";
import PlayerPicks from "./pages/PlayerPicks";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useUser();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-foreground text-xl">Loading...</div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/betting-slip" element={
            <ProtectedRoute>
              <BettingSlip />
            </ProtectedRoute>
          } />
          <Route path="/leaderboard" element={
            <ProtectedRoute>
              <Leaderboard />
            </ProtectedRoute>
          } />
          <Route path="/fun-facts" element={
            <ProtectedRoute>
              <FunFacts />
            </ProtectedRoute>
          } />
          <Route path="/learn-espanol" element={
            <ProtectedRoute>
              <LearnEspanol />
            </ProtectedRoute>
          } />
          <Route path="/player/:userId" element={
            <ProtectedRoute>
              <PlayerPicks />
            </ProtectedRoute>
          } />
          <Route path="/admin" element={<Admin />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
