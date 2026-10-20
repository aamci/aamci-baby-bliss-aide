import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Onboarding from "./pages/Onboarding";
import Home from "./pages/Home";

const PublicOrHome = () => {
  const { session, loading } = useAuth();
  if (loading) return null;
  if (session) return <Navigate to="/home" replace />;
  return <Onboarding />;
};
import Assistant from "./pages/Assistant";
import Contents from "./pages/Contents";
import Tracking from "./pages/Tracking";
import Profile from "./pages/Profile";
import ArticleDetail from "./pages/ArticleDetail";
import Notifications from "./pages/Notifications";
import Documents from "./pages/Documents";
import ChildProfile from "./pages/ChildProfile";
import NotificationSettings from "./pages/NotificationSettings";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ResetPassword from "./pages/ResetPassword";
import CoParenting from "./pages/CoParenting";
import SavedContents from "./pages/SavedContents";
import Teleconsultation from "./pages/Teleconsultation";
import Appointments from "./pages/Appointments";
import MyAppointments from "./pages/MyAppointments";
import Dashboard from "./pages/Dashboard";
import DocumentAudit from "./pages/DocumentAudit";
import AcceptInvite from "./pages/AcceptInvite";
import News from "./pages/News";
import Messages from "./pages/Messages";
import MedicalCalendar from "./pages/MedicalCalendar";
import Cgu from "./pages/legal/Cgu";
import MentionsLegales from "./pages/legal/MentionsLegales";
import Confidentialite from "./pages/legal/Confidentialite";
import Rgpd from "./pages/legal/Rgpd";
import CookieBanner from "./components/legal/CookieBanner";
import AppLayout from "./components/AppLayout";
import NotFound from "./pages/NotFound";
import AnalyticsTracker from "./components/AnalyticsTracker";
import Reminders from "./pages/Reminders";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <AnalyticsTracker />
          <Routes>
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/legal/cgu" element={<Cgu />} />
            <Route path="/legal/mentions-legales" element={<MentionsLegales />} />
            <Route path="/legal/confidentialite" element={<Confidentialite />} />
            <Route path="/legal/rgpd" element={<ProtectedRoute><Rgpd /></ProtectedRoute>} />
            <Route path="/" element={<PublicOrHome />} />
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/home" element={<Home />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/reminders" element={<Reminders />} />
              <Route path="/contents" element={<Contents />} />
              <Route path="/tracking" element={<Tracking />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/my-appointments" element={<MyAppointments />} />
              <Route path="/calendar" element={<MedicalCalendar />} />
              <Route path="/news" element={<News />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/assistant" element={<Assistant />} />
            </Route>
            <Route path="/article/:slug" element={<ProtectedRoute><ArticleDetail /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
            <Route path="/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
            <Route path="/child-profile" element={<ProtectedRoute><ChildProfile /></ProtectedRoute>} />
            <Route path="/notification-settings" element={<ProtectedRoute><NotificationSettings /></ProtectedRoute>} />
            <Route path="/coparenting" element={<ProtectedRoute><CoParenting /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
            <Route path="/coparenting/accept" element={<AcceptInvite />} />
            <Route path="/saved-contents" element={<ProtectedRoute><SavedContents /></ProtectedRoute>} />
            <Route path="/teleconsultation" element={<ProtectedRoute><Teleconsultation /></ProtectedRoute>} />
            <Route path="/document-audit" element={<ProtectedRoute><DocumentAudit /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <CookieBanner />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
