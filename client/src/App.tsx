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
import SpellingWallPage from "@/pages/spelling-wall/index";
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
import MorningMeeting from "@/pages/morning-meeting";
import SpellingWheel from "@/pages/spelling-wheel";
import QuickCheckPage from "@/pages/quick-check";
import ClassSetupPage from "@/pages/class-setup";
import ObservationsPage from "@/pages/observations";
import GuidedGroupsPage from "@/pages/guided-groups";
import PupilSnapshotPage from "@/pages/pupil-snapshot";
import PupilsDashboardPage from "@/pages/pupils-dashboard";
import MobileEmpirePage from "@/pages/mobile-empire";
import NewsroundPage from "@/pages/newsround";
import NewsroundDashboardPage from "@/pages/newsround-dashboard";
import NewsroundLivePage from "@/pages/newsround-live";
import NewsroundTeleprompterPage from "@/pages/newsround-teleprompter";
import InquiryDashboardPage from "@/pages/inquiry";
import InquiryRunPage from "@/pages/inquiry-run";
import InquiryPupilPage from "@/pages/inquiry-pupil";
import InquiryReviewPage from "@/pages/inquiry-review";
import { HubSettingsProvider } from "@/modules/hub-settings/context";
import { TeacherGateProvider } from "@/modules/teacher-gate/context";
import { EconomyProvider } from "@/modules/economy/context";
import EconomyDashboard from "@/pages/economy";
import EconomyPupil from "@/pages/economy-pupil";
import PupilHub from "@/pages/pupil-hub";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Index} />
      <Route path="/mental-maths" component={MentalMaths} />
      <Route path="/writing" component={WritingWhiteboard} />
      <Route path="/flash-recall" component={FlashRecall} />
      <Route path="/spelling-wall" component={SpellingWallPage} />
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
      <Route path="/pupils-dashboard" component={PupilsDashboardPage} />
      <Route path="/morning-meeting" component={MorningMeeting} />
      <Route path="/spelling-wheel" component={SpellingWheel} />
      <Route path="/quick-check" component={QuickCheckPage} />
      <Route path="/class-setup" component={ClassSetupPage} />
      <Route path="/observations" component={ObservationsPage} />
      <Route path="/guided-groups" component={GuidedGroupsPage} />
      <Route path="/pupils/:id" component={PupilSnapshotPage} />
      <Route path="/mobile-empire" component={MobileEmpirePage} />
      <Route path="/newsround" component={NewsroundPage} />
      <Route path="/newsround/dashboard" component={NewsroundDashboardPage} />
      <Route path="/newsround/live" component={NewsroundLivePage} />
      <Route path="/newsround/teleprompter" component={NewsroundTeleprompterPage} />
      <Route path="/inquiry" component={InquiryDashboardPage} />
      <Route path="/inquiry/run/:sessionId" component={InquiryRunPage} />
      <Route path="/inquiry/pupil/:sessionId" component={InquiryPupilPage} />
      <Route path="/inquiry/review/:sessionId" component={InquiryReviewPage} />
      <Route path="/economy/pupil" component={EconomyPupil} />
      <Route path="/economy" component={EconomyDashboard} />
      <Route path="/pupil-hub" component={PupilHub} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <HubSettingsProvider>
        <TeacherGateProvider>
          <EconomyProvider>
            <TooltipProvider>
              <Toaster />
              <Router />
            </TooltipProvider>
          </EconomyProvider>
        </TeacherGateProvider>
      </HubSettingsProvider>
    </QueryClientProvider>
  );
}

export default App;
