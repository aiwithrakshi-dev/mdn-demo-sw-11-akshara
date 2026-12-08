// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { APP_NAME } from "../../shared/learning/constants";

// Public pages
import LandingPage from "./pages/LandingPage";
import { ForgotPasswordPage, InviteAcceptPage, LoginPage, ResetPasswordPage, SignupPage } from "./pages/AuthPages";
import PublicConsentPage from "./pages/PublicConsentPage";
import { PrivacyPage, TermsPage } from "./pages/LegalPages";

// Child Mode pages
import ProfilePickerPage from "./pages/play/ProfilePickerPage";
import { HomePathPage, PlacementPage, SessionEndPage } from "./pages/play/HomePathPage";
import { LettersPlayPage, ReviewPlayPage, TracePlayPage, WordsPlayPage } from "./pages/play/LiteracyPlayPages";
import { ReadingCheckPage, StoryTogetherPage } from "./pages/play/StoryTogetherPage";
import NumbersPlayPage from "./pages/play/NumbersPlayPage";

// Adult & Admin pages
import AdultHomePage from "./pages/adult/AdultHomePage";
import { ConsentManagePage, OnboardingPage } from "./pages/adult/OnboardingConsentPages";
import ChildDetailPage from "./pages/adult/ChildDetailPage";
import ClassDetailPage from "./pages/adult/ClassDetailPage";
import {
  ActivityLogPage,
  ChecksHubPage,
  ReportsHubPage,
  ReviewQueuePage,
  SettingsPage,
  StoryLibraryPage,
} from "./pages/adult/LibraryReviewReportsPages";
import DesignSystemPage from "./pages/adult/DesignSystemPage";
import {
  AdminCurriculumPage,
  AdminOrgsPage,
  AdminOverviewPage,
  AdminSystemJobsPage,
  AdminUsersPage,
} from "./pages/adult/AdminPages";

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || "Unexpected error" };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div
          className="flex min-h-screen flex-col items-center justify-center p-6 text-center"
          style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}
        >
          <h1 className="type-h1">Something paused in {APP_NAME}</h1>
          <p className="type-body-sm mt-2 max-w-md text-ink-2">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.assign("/")}
            className="mt-5 h-11 rounded-md px-5 text-sm font-semibold"
            style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
          >
            Return home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function RequireAuth({
  children,
  adminOnly = false,
}: {
  children: React.ReactNode;
  adminOnly?: boolean;
}) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ backgroundColor: "var(--paper)", color: "var(--ink-2)" }}>
        Loading {APP_NAME}…
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.platformRole !== "platform_admin") return <Navigate to="/app" replace />;
  return <>{children}</>;
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center" style={{ backgroundColor: "var(--paper)", color: "var(--ink)" }}>
      <h1 className="type-h1">Page not found</h1>
      <p className="type-body-sm mt-2 text-ink-2">The page you asked for is not here.</p>
      <a
        href="/"
        className="mt-5 inline-flex h-11 items-center rounded-md px-5 text-sm font-semibold"
        style={{ backgroundColor: "var(--primary)", color: "var(--on-primary)" }}
      >
        Go to {APP_NAME} home
      </a>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/invite/:token" element={<InviteAcceptPage />} />
            <Route path="/consent/:token" element={<PublicConsentPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />

            {/* Child Mode (authenticated adult device handed to child) */}
            <Route path="/play" element={<RequireAuth><ProfilePickerPage /></RequireAuth>} />
            <Route path="/play/:childId" element={<RequireAuth><HomePathPage /></RequireAuth>} />
            <Route path="/play/:childId/placement" element={<RequireAuth><PlacementPage /></RequireAuth>} />
            <Route path="/play/:childId/letters" element={<RequireAuth><LettersPlayPage /></RequireAuth>} />
            <Route path="/play/:childId/trace/:skillId" element={<RequireAuth><TracePlayPage /></RequireAuth>} />
            <Route path="/play/:childId/words" element={<RequireAuth><WordsPlayPage /></RequireAuth>} />
            <Route path="/play/:childId/review" element={<RequireAuth><ReviewPlayPage /></RequireAuth>} />
            <Route path="/play/:childId/stories/:storyId" element={<RequireAuth><StoryTogetherPage /></RequireAuth>} />
            <Route path="/play/:childId/check" element={<RequireAuth><ReadingCheckPage /></RequireAuth>} />
            <Route path="/play/:childId/numbers/:gameId" element={<RequireAuth><NumbersPlayPage /></RequireAuth>} />
            <Route path="/play/:childId/done" element={<RequireAuth><SessionEndPage /></RequireAuth>} />

            {/* Adult App */}
            <Route path="/app" element={<RequireAuth><AdultHomePage /></RequireAuth>} />
            <Route path="/app/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
            <Route path="/app/consent" element={<RequireAuth><ConsentManagePage /></RequireAuth>} />
            <Route path="/app/children/:id" element={<RequireAuth><ChildDetailPage /></RequireAuth>} />
            <Route path="/app/classes/:id" element={<RequireAuth><ClassDetailPage /></RequireAuth>} />
            <Route path="/app/checks" element={<RequireAuth><ChecksHubPage /></RequireAuth>} />
            <Route path="/app/library" element={<RequireAuth><StoryLibraryPage /></RequireAuth>} />
            <Route path="/app/review" element={<RequireAuth><ReviewQueuePage /></RequireAuth>} />
            <Route path="/app/reports" element={<RequireAuth><ReportsHubPage /></RequireAuth>} />
            <Route path="/app/activity" element={<RequireAuth><ActivityLogPage /></RequireAuth>} />
            <Route path="/app/settings" element={<RequireAuth><SettingsPage /></RequireAuth>} />
            <Route path="/app/design-system" element={<RequireAuth><DesignSystemPage /></RequireAuth>} />

            {/* Platform Admin (zero child records) */}
            <Route path="/admin" element={<RequireAuth adminOnly><AdminOverviewPage /></RequireAuth>} />
            <Route path="/admin/organizations" element={<RequireAuth adminOnly><AdminOrgsPage /></RequireAuth>} />
            <Route path="/admin/users" element={<RequireAuth adminOnly><AdminUsersPage /></RequireAuth>} />
            <Route path="/admin/curriculum" element={<RequireAuth adminOnly><AdminCurriculumPage /></RequireAuth>} />
            <Route path="/admin/system" element={<RequireAuth adminOnly><AdminSystemJobsPage /></RequireAuth>} />

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </AppErrorBoundary>
  );
}
