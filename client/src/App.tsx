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
import OracyHub from "@/pages/oracy";
import ReadingHub from "@/pages/reading";
import ClassJobs from "@/pages/class-jobs";
import HandwritingToolkit from "@/pages/handwriting";
import ClassExpectations from "@/pages/expectations";
import LineUpShuffle from "@/pages/lineup";
import CheckIn from "@/pages/checkin";
import CheckInDashboard from "@/pages/checkin-dashboard";
import LiteracyCheckIn from "@/pages/literacy";
import LiteracyDashboard from "@/pages/literacy-dashboard";
import MathsMillionaire from "@/pages/maths-millionaire";
import MorningMeeting from "@/pages/morning-meeting";
import SpellingWheel from "@/pages/spelling-wheel";
import SubwayPupil from "@/pages/subway-pupil";
import SubwayDashboard from "@/pages/subway-dashboard";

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
      <Route path="/oracy" component={OracyHub} />
      <Route path="/reading" component={ReadingHub} />
      <Route path="/class-jobs" component={ClassJobs} />
      <Route path="/handwriting" component={HandwritingToolkit} />
      <Route path="/expectations" component={ClassExpectations} />
      <Route path="/lineup" component={LineUpShuffle} />
      <Route path="/checkin" component={CheckIn} />
      <Route path="/checkin-dashboard" component={CheckInDashboard} />
      <Route path="/literacy" component={LiteracyCheckIn} />
      <Route path="/literacy-dashboard" component={LiteracyDashboard} />
      <Route path="/maths-millionaire" component={MathsMillionaire} />
      <Route path="/morning-meeting" component={MorningMeeting} />
      <Route path="/spelling-wheel" component={SpellingWheel} />
      <Route path="/subway" component={SubwayPupil} />
      <Route path="/subway-dashboard" component={SubwayDashboard} />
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
