import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from "react-router-dom";
import { useUser } from "@/hooks/useUser";
import { LoadingScreen } from "@/components/AppScreen";
import Login from "./pages/Login";
import BettingSlip from "./pages/BettingSlip";
import Leaderboard from "./pages/Leaderboard";
import FunFacts from "./pages/FunFacts";
import LearnEspanol from "./pages/LearnEspanol";
import PlayerPicks from "./pages/PlayerPicks";
import Admin from "./pages/Admin";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

// The static showcase build (lantern/) sets VITE_DEMO=true: it runs on an
// in-memory demo backend and uses hash routing so it works from any sub-path.
const IS_DEMO = import.meta.env.VITE_DEMO === "true";
const Router = IS_DEMO ? HashRouter : BrowserRouter;
const DemoBar = IS_DEMO ? lazy(() => import("./demo/DemoBar")) : null;
// Linked games (no server): join / picks / results links and the host's dashboard.
// Gated on the build-time flag so the real app build drops them entirely.
const pick = (name: "Root" | "HostNew" | "HostDashboard" | "JoinLink" | "PicksLink" | "ResultsLink") =>
  lazy(() => import("./demo/LinkScreens").then((m) => ({ default: m[name] })));
const DemoRoot = IS_DEMO ? pick("Root") : null;
const demoScreens = IS_DEMO
  ? {
      "/host/new": pick("HostNew"),
      "/host": pick("HostDashboard"),
      "/j/:data": pick("JoinLink"),
      "/p/:data": pick("PicksLink"),
      "/r/:data": pick("ResultsLink"),
    }
  : {};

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
      <Router>
        <Routes>
          <Route
            path="/"
            element={DemoRoot ? <Suspense fallback={<LoadingScreen />}><DemoRoot /></Suspense> : <Login />}
          />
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
          {Object.entries(demoScreens).map(([path, Screen]) => (
            <Route key={path} path={path} element={<Suspense fallback={<LoadingScreen />}><Screen /></Suspense>} />
          ))}
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
        {DemoBar && (
          <Suspense fallback={null}>
            <DemoBar />
          </Suspense>
        )}
      </Router>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
