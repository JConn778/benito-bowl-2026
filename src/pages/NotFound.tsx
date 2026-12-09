import { Link } from "react-router-dom";
import { AppScreen } from "@/components/AppScreen";

const NotFound = () => (
  <AppScreen>
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="glass-card rounded-xl p-8 text-center space-y-3">
        <h1 className="text-4xl font-black text-primary">404</h1>
        <p className="text-foreground text-lg">That play isn't in the book.</p>
        <Link to="/" className="inline-block text-primary underline hover:text-primary/90">
          Back to the start
        </Link>
      </div>
    </main>
  </AppScreen>
);

export default NotFound;
