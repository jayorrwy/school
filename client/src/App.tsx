import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Index from "@/pages/index";
import MentalMaths from "@/pages/mental-maths";
import ComingSoon from "@/pages/coming-soon";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Index} />
      <Route path="/mental-maths" component={MentalMaths} />
      <Route path="/writing">
        <ComingSoon title="Writing Whiteboard" />
      </Route>
      <Route path="/flash-recall">
        <ComingSoon title="Flash & Recall" />
      </Route>
      <Route path="/spelling-wall">
        <ComingSoon title="Spelling Wall" />
      </Route>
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
