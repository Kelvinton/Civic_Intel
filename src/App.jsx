import { lazy, Suspense, useEffect, useRef } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";

import ScrollToTop from "./components/ScrollToTop.jsx";

import Layout from "./components/layout/Layout.jsx";
import { useAuth } from "./context/AuthContext.jsx";

const Home = lazy(() => import("./pages/Home.jsx"));
const Health = lazy(() => import("./pages/Health.jsx"));
const Education = lazy(() => import("./pages/Education.jsx"));
const Governance = lazy(() => import("./pages/Governance.jsx"));
const States = lazy(() => import("./pages/States.jsx"));
const StateDetails = lazy(() => import("./pages/StatesDetail.jsx"));
const AuthPage = lazy(() => import("./pages/AuthPage.jsx"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail.jsx"));
const Explore = lazy(() => import("./pages/Explore.jsx"));
const CompareResults = lazy(() => import("./pages/CompareResults.jsx"));
const SourcesAndMethods = lazy(() => import("./pages/SourceAndMethods.jsx"));
const Media = lazy(() => import("./pages/Media.jsx"));
const MediaDetails = lazy(() => import("./pages/MediaDetails.jsx"));
const Account = lazy(() => import("./pages/Account.jsx"));
const FAQ = lazy(() => import("./pages/FAQ.jsx"));
const VoterEducation = lazy(() => import("./pages/VoterEducation.jsx"));

// Admin Imports
import AdminLayout from "./components/admin/AdminLayout.jsx";
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard.jsx"));
const AdminDataIngest = lazy(() => import("./pages/admin/AdminDataIngest.jsx"));
const AdminDatasetUpload = lazy(() => import("./pages/admin/AdminDatasetUpload.jsx"));
const AdminDatasetMetadata = lazy(() => import("./pages/admin/AdminDatasetMetadata.jsx"));
const AdminDatasetPreview = lazy(() => import("./pages/admin/AdminDatasetPreview.jsx"));
const AdminDatasetVerification = lazy(() => import("./pages/admin/AdminDatasetVerification.jsx"));
const AdminDatasetQA = lazy(() => import("./pages/admin/AdminDatasetQA.jsx"));
const AdminDatasetPublish = lazy(() => import("./pages/admin/AdminDatasetPublish.jsx"));
const AdminPublishQueue = lazy(() => import("./pages/admin/AdminPublishQueue.jsx"));
const AdminConflicts = lazy(() => import("./pages/admin/AdminConflicts.jsx"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics.jsx"));
const AdminPolls = lazy(() => import("./pages/admin/AdminPolls.jsx"));
const AdminContent = lazy(() => import("./pages/admin/AdminContent.jsx"));
const AdminSettings = lazy(() => import("./pages/admin/AdminSettings.jsx"));

//Super Admin Imports
import SuperAdminLayout from "./components/superadmin/SuperAdminLayout.jsx";
const SuperAdminDashboard = lazy(() => import("./pages/superadmin/SuperAdminDashboard.jsx"));
const SuperAdminAdmins = lazy(() => import("./pages/superadmin/SuperAdminAdmins.jsx"));
const SuperAdminUsers = lazy(() => import("./pages/superadmin/SuperAdminUsers.jsx"));
const SuperAdminApprovals = lazy(() => import("./pages/superadmin/SuperAdminApprovals.jsx"));
const SuperAdminSecurity = lazy(() => import("./pages/superadmin/SuperAdminSecurity"));
const SuperAdminDataGovernance = lazy(() => import("./pages/superadmin/SuperAdminDataGovernance.jsx"));
const SuperAdminQualityAssurance = lazy(() => import("./pages/superadmin/SuperAdminQualityAssurance.jsx"));
const SuperAdminMedia = lazy(() => import("./pages/superadmin/SuperAdminMedia.jsx"));
const SuperAdminAnalytics = lazy(() => import("./pages/superadmin/SuperAdminAnalytics.jsx"));
const SuperAdminAudit = lazy(() => import("./pages/superadmin/SuperAdminAudit.jsx"));
const SuperAdminSettings = lazy(() => import("./pages/superadmin/SuperAdminSettings.jsx"));

// Protect only routes that require authentication.
function RequireAuth() {
  const { isLoggedIn, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[#0B3C5D]">
        Checking your session...
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
          message: "Please log in to use this feature.",
        }}
      />
    );
  }

  return <Outlet />;
}

// Protect routes that require administrator access.
function RequireAdmin() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[#0B3C5D]">
        Checking administrator access...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/login" replace state={{ from: location }} />
    );
  }

  if (user.role !== "admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

// Protect routes that require super administrator access.
function RequireSuperAdmin() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-[#0B3C5D]">
        Checking super administrator access...
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate to="/login" replace state={{ from: location }} />
    );
  }

  if (user.role !== "super_admin") {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

function AppContent() {
  const { isLoggedIn, login, signup, logout } = useAuth();
  const location = useLocation();

  const previousPath = useRef(location.pathname);

  useEffect(() => {
    const previous = previousPath.current;

    if (previous === "/health" && location.pathname !== "/health") {
      sessionStorage.removeItem("civicintel_health_filters");
    }

    if (
      previous === "/education" &&
      location.pathname !== "/education"
    ) {
      sessionStorage.removeItem("civicintel_education_filters");
    }

    if (
      previous === "/governance" &&
      location.pathname !== "/governance"
    ) {
      sessionStorage.removeItem("civicintel_governance_filters");
    }

    previousPath.current = location.pathname;
  }, [location.pathname]);

  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-[#0B3C5D]">
          Loading page...
        </div>
      }
    >

      <Routes>
        {/* Authentication pages */}
        <Route path="/login"
          element={
            <AuthPage
              mode="login"
              isLoggedIn={isLoggedIn}
              onLogin={login}
              onSignup={signup}
            />
          }
        />

        <Route
          path="/signup"
          element={
            <AuthPage
              mode="signup"
              isLoggedIn={isLoggedIn}
              onLogin={login}
              onSignup={signup}
            />
          }
        />

        <Route
          path="/verify-email"
          element={<VerifyEmail />}
        />

        <Route
          path="/forgot-password"
          element={<Navigate to="/login" replace />}
        />

        {/* Public platform pages */}
        <Route
          element={
            <Layout
              isLoggedIn={isLoggedIn}
              onLogout={logout}
            />
          }
        >

          <Route path="/" element={<Home />} />
          <Route path="/profile" element={<Account />} />
          <Route path="/health" element={<Health />} />
          <Route path="/education" element={<Education />} />
          <Route path="/states" element={<States />} />
          <Route path="/states/:stateSlug" element={<StateDetails />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/compare-results" element={<CompareResults />} />
          <Route path="/sources-and-methods" element={<SourcesAndMethods />} />
          <Route path="/governance" element={<Governance />} />
          <Route path="/media" element={<Media />} />
          <Route path="/faq" element={<FAQ />} />
          <Route path="/voter-education" element={<VoterEducation />} />
          <Route path="/media/:mediaId" element={<MediaDetails />} />

        </Route>


        {/* Administration Preview Routes */}
        <Route element={<RequireAdmin />}>
          <Route path="/admin-preview" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="data" element={<AdminDataIngest />} />
            <Route path="upload" element={<AdminDatasetUpload />} />
            <Route path="upload/metadata" element={<AdminDatasetMetadata />} />
            <Route path="upload/preview" element={<AdminDatasetPreview />} />
            <Route path="upload/verification" element={<AdminDatasetVerification />} />
            <Route path="upload/qa" element={<AdminDatasetQA />} />
            <Route path="upload/publish" element={<AdminDatasetPublish />} />
            <Route path="publishing" element={<AdminPublishQueue />} />
            <Route path="conflicts" element={<AdminConflicts />} />
            <Route path="analytics" element={<AdminAnalytics />} />
            <Route path="polls" element={<AdminPolls />} />
            <Route path="content" element={<AdminContent />} />
            <Route path="settings" element={<AdminSettings />} />

          </Route>
        </Route>

        {/* Administration Routes */}
        <Route element={<RequireAdmin />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="upload" element={<AdminDatasetUpload />} />
              <Route path="upload/metadata" element={<AdminDatasetMetadata />} />
              <Route path="upload/preview" element={<AdminDatasetPreview />} />
              <Route path="upload/verification" element={<AdminDatasetVerification />} />
              <Route path="upload/qa" element={<AdminDatasetQA />} />
              <Route path="data" element={<AdminDataIngest />} />
              <Route path="publishing" element={<AdminPublishQueue />} />
              <Route path="conflicts" element={<AdminConflicts />} />
              <Route path="analytics" element={<AdminAnalytics />} />
              <Route path="polls" element={<AdminPolls />} />
              <Route path="content" element={<AdminContent />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>
        </Route>

        {/* Super Admin Preview Routes */}
        <Route element={<RequireSuperAdmin />}>
            <Route
              path="/superadmin-preview"
              element={<SuperAdminLayout />}
            >
              <Route index element={<SuperAdminDashboard />} />
              <Route path="admins" element={<SuperAdminAdmins />} />
              <Route path="users" element={<SuperAdminUsers />} />
              <Route path="approvals" element={<SuperAdminApprovals />} />
              <Route path="security" element={<SuperAdminSecurity /> }/>
              <Route path="data" element={<SuperAdminDataGovernance />}/>
              <Route path="quality" element={<SuperAdminQualityAssurance />}/>
              <Route path="media" element={<SuperAdminMedia />} />
              <Route path="analytics" element={<SuperAdminAnalytics />} />
              <Route path="audit" element={<SuperAdminAudit />} />
              <Route path="settings" element={<SuperAdminSettings />} />
            </Route>
        </Route>

        {/* Super Admin Routes */}
        <Route element={<RequireSuperAdmin />}>
            <Route path="/superadmin" element={<SuperAdminLayout />} >
              <Route index element={<SuperAdminDashboard />} />
              <Route path="admins" element={<SuperAdminAdmins />} />
              <Route path="users" element={<SuperAdminUsers />} />
              <Route path="approvals" element={<SuperAdminApprovals />} />
              <Route path="security" element={<SuperAdminSecurity /> }/>
              <Route path="data" element={<SuperAdminDataGovernance />}/>
              <Route path="quality" element={<SuperAdminQualityAssurance />}/>
              <Route path="media" element={<SuperAdminMedia />} />
              <Route path="analytics" element={<SuperAdminAnalytics />} />
              <Route path="audit" element={<SuperAdminAudit />} />
              <Route path="settings" element={<SuperAdminSettings />} />
            </Route>
        </Route>


        <Route
        path="*"
        element={<Navigate to="/" replace />}
        />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppContent />
    </BrowserRouter>
  );
}
