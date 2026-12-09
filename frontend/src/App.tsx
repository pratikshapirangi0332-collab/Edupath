import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

// Layouts
import PublicLayout from './components/layout/PublicLayout';
import DashboardLayout from './components/layout/DashboardLayout';

// Auth guards
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/ProtectedRoute';

// Public / Student pages
import HomePage from './pages/HomePage';
import CoursesPage from './pages/CoursesPage';
import CourseDetailPage from './pages/CourseDetailPage';
import CreateCoursePage from './pages/CreateCoursePage';
import QuizzesPage from './pages/QuizzesPage';
import QuizPlayerPage from './pages/QuizPlayerPage';
import CodingArenaPage from './pages/CodingArenaPage';
import OpportunitiesPage from './pages/OpportunitiesPage';
import VTUPage from './pages/VTUPage';
import ResourcesPage from './pages/ResourcesPage';
import RoadmapsPage from './pages/RoadmapsPage';
import JourneyPage from './pages/JourneyPage';
import AboutPage from './pages/AboutPage';
import {
  PrivacyPolicyPage,
  TermsPage,
  HelpCenterPage,
  ForgotPasswordPage,
  ResetPasswordPage,
} from './pages/InfoPages';
import NotFoundPage from './pages/NotFoundPage';

// Auth pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

// Dashboard pages
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import {
  DashboardCoursesPage,
  DashboardQuizzesPage,
  DashboardOpportunitiesPage,
  DashboardVideosPage,
  DashboardTimetablePage,
  DashboardCertificatesPage,
  CertificateVerifyPage,
  DashboardProgressPage,
  DashboardSavedPage,
  DashboardNotificationsPage,
  DashboardSettingsPage,
} from './pages/DashboardSubPages';

export default function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--toast-bg, #1e293b)',
            color: 'var(--toast-color, #f1f5f9)',
            borderRadius: '12px',
            padding: '12px 16px',
            boxShadow: '0 4px 24px rgba(0,0,0,0.2)',
            fontSize: '14px',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />

      <Routes>
        {/* Public Home & Info Pages */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/home" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/help" element={<HelpCenterPage />} />
          <Route path="/certificates/verify/:id" element={<CertificateVerifyPage />} />
        </Route>

        {/* Auth routes */}
        <Route path="/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
        <Route path="/student/login" element={<PublicOnlyRoute><LoginPage /></PublicOnlyRoute>} />
        <Route path="/register" element={<PublicOnlyRoute><RegisterPage /></PublicOnlyRoute>} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

        {/* Separate Admin routes (not linked in student navigation) */}
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route path="/admin/dashboard" element={<ProtectedRoute requireRole="admin"><AdminDashboardPage /></ProtectedRoute>} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

        {/* Protected student pages */}
        <Route element={<ProtectedRoute requireRole="student"><PublicLayout /></ProtectedRoute>}>
          <Route path="/journey" element={<JourneyPage />} />
          <Route path="/courses" element={<CoursesPage />} />
          <Route path="/courses/create" element={<CreateCoursePage />} />
          <Route path="/courses/:id" element={<CourseDetailPage />} />
          <Route path="/quizzes" element={<QuizzesPage />} />
          <Route path="/quizzes/:id" element={<QuizPlayerPage />} />
          <Route path="/coding" element={<CodingArenaPage />} />
          <Route path="/opportunities" element={<OpportunitiesPage />} />
          <Route path="/vtu" element={<VTUPage />} />
          <Route path="/notes" element={<ResourcesPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/roadmaps" element={<RoadmapsPage />} />
          <Route path="/certificates" element={<div className="pt-24 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><DashboardCertificatesPage /></div>} />
          <Route path="/settings" element={<div className="pt-24 pb-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"><DashboardSettingsPage /></div>} />
        </Route>

        {/* Protected student dashboard routes */}
        <Route path="/student/dashboard" element={<ProtectedRoute requireRole="student"><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="courses" element={<DashboardCoursesPage />} />
          <Route path="quizzes" element={<DashboardQuizzesPage />} />
          <Route path="coding" element={<CodingArenaPage />} />
          <Route path="opportunities" element={<DashboardOpportunitiesPage />} />
          <Route path="resources" element={<ResourcesPage />} />
          <Route path="videos" element={<DashboardVideosPage />} />
          <Route path="roadmaps" element={<RoadmapsPage />} />
          <Route path="vtu" element={<VTUPage />} />
          <Route path="timetable" element={<DashboardTimetablePage />} />
          <Route path="certificates" element={<DashboardCertificatesPage />} />
          <Route path="progress" element={<DashboardProgressPage />} />
          <Route path="saved" element={<DashboardSavedPage />} />
          <Route path="notifications" element={<DashboardNotificationsPage />} />
          <Route path="settings" element={<DashboardSettingsPage />} />
        </Route>

        {/* Legacy /dashboard alias */}
        <Route path="/dashboard" element={<ProtectedRoute requireRole="student"><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardPage />} />
          <Route path="courses" element={<DashboardCoursesPage />} />
          <Route path="quizzes" element={<DashboardQuizzesPage />} />
          <Route path="coding" element={<CodingArenaPage />} />
          <Route path="opportunities" element={<DashboardOpportunitiesPage />} />
          <Route path="resources" element={<ResourcesPage />} />
          <Route path="videos" element={<DashboardVideosPage />} />
          <Route path="roadmaps" element={<RoadmapsPage />} />
          <Route path="vtu" element={<VTUPage />} />
          <Route path="timetable" element={<DashboardTimetablePage />} />
          <Route path="certificates" element={<DashboardCertificatesPage />} />
          <Route path="progress" element={<DashboardProgressPage />} />
          <Route path="saved" element={<DashboardSavedPage />} />
          <Route path="notifications" element={<DashboardNotificationsPage />} />
          <Route path="settings" element={<DashboardSettingsPage />} />
        </Route>

        {/* Profile */}
        <Route path="/profile" element={<ProtectedRoute requireRole="student"><ProfilePage /></ProtectedRoute>} />

        {/* Redirects */}
        <Route path="/notifications" element={<Navigate to="/dashboard/notifications" replace />} />

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </>
  );
}
