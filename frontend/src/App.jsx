import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';
import { AppLayout } from './components/AppLayout.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { SignupPage } from './pages/SignupPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { InterviewSetupPage } from './pages/InterviewSetupPage.jsx';
import { ActiveInterviewPage } from './pages/ActiveInterviewPage.jsx';
import { InterviewResultsPage } from './pages/InterviewResultsPage.jsx';
import { InterviewHistoryPage } from './pages/InterviewHistoryPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';

function ProtectedShell({ children }) {
  return (
    <ProtectedRoute>
      <AppLayout>{children}</AppLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/signup"
              element={
                <PublicOnlyRoute>
                  <SignupPage />
                </PublicOnlyRoute>
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedShell>
                  <DashboardPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/interview/setup"
              element={
                <ProtectedShell>
                  <InterviewSetupPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/interview/:id"
              element={
                <ProtectedShell>
                  <ActiveInterviewPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/interview/:id/results"
              element={
                <ProtectedShell>
                  <InterviewResultsPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/history"
              element={
                <ProtectedShell>
                  <InterviewHistoryPage />
                </ProtectedShell>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedShell>
                  <ProfilePage />
                </ProtectedShell>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
