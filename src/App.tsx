import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { useUser } from "@/hooks/useUser";
import { LoadingScreen } from "@/components/AppScreen";
import BettingSlip from "./pages/BettingSlip";
import Leaderboard from "./pages/Leaderboard";
import FunFacts from "./pages/FunFacts";
import LearnEspanol from "./pages/LearnEspanol";
import PlayerPicks from "./pages/PlayerPicks";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";
import GameMenu from "./game/GameMenu";
import { Root, HostNew, HostDashboard, JoinLink, PicksLink, ResultsLink } from "./game/LinkScreens";

const queryClient = new QueryClient();

// No server: games live in this browser and move between phones in links.
// Hash routing keeps the app working from any folder on any static host, and
// keeps link data in the #fragment, which is never sent to a server.

// Protected route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useUser();

  if (isLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/" replace />;

  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-center" />
      <HashRouter>
        <Routes>
          {/* Start screen until this device has a game, then the join screen */}
          <Route path="/" element={<Root />} />
          <Route path="/betting-slip" element={
            <ProtectedRoute>
              <BettingSlip />
            </ProtectedRoute>
          } />
          {/* Leaderboard is viewable without joining (e.g. after picks lock) */}
          <Route path="/leaderboard" element={<Leaderboard />} />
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
          <Route path="/player/:userId" element={<PlayerPicks />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/host/new" element={<HostNew />} />
          <Route path="/host" element={<HostDashboard />} />
          {/* Links: join (host -> players), picks (player -> host), results (host -> everyone) */}
          <Route path="/j/:data" element={<JoinLink />} />
          <Route path="/p/:data" element={<PicksLink />} />
          <Route path="/r/:data" element={<ResultsLink />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        <GameMenu />
      </HashRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
