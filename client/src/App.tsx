import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Index from "@/pages/index";
import MentalMaths from "@/pages/mental-maths";
import WritingWhiteboard from "@/pages/writing-whiteboard";
import FlashRecall from "@/pages/flash-recall";
import SpellingWall from "@/pages/spelling-wall";
import GrammarToolkit from "@/pages/grammar";
import GamesHub from "@/pages/games";
import NumeracyToolkit from "@/pages/numeracy";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Index} />
      <Route path="/mental-maths" component={MentalMaths} />
      <Route path="/writing" component={WritingWhiteboard} />
      <Route path="/flash-recall" component={FlashRecall} />
      <Route path="/spelling-wall" component={SpellingWall} />
      <Route path="/grammar" component={GrammarToolkit} />
      <Route path="/games" component={GamesHub} />
      <Route path="/numeracy" component={NumeracyToolkit} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
