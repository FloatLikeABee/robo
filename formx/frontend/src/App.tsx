import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { ConfirmProvider } from './context/ConfirmContext';
import { Layout } from './components/Layout';
import { PublicForm } from './pages/PublicForm';
import { PublicEventInfoSubmit } from './pages/PublicEventInfoSubmit';
import { EventsInfo } from './pages/EventsInfo';
import { StudyNotebook } from './pages/StudyNotebook';
import { PublicAISheet } from './pages/PublicAISheet';
import { Login } from './pages/Login';
import { getAuthToken, AUTH_EXPIRED_EVENT } from './lib/api';

function AuthExpiredRedirect() {
  const navigate = useNavigate();
  useEffect(() => {
    const handler = () => navigate('/login', { replace: true });
    window.addEventListener(AUTH_EXPIRED_EVENT, handler);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handler);
  }, [navigate]);
  return null;
}

function RequireAuth({ children }: { children: ReactNode }) {
  if (!getAuthToken()) return <Navigate to="/login" replace />;
  return children;
}

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

export default function App() {
  return (
    <BrowserRouter basename={routerBasename}>
      <AuthExpiredRedirect />
      <ConfirmProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<RequireAuth><Layout /></RequireAuth>}>
          <Route index element={<Navigate to="/study-notebook" replace />} />
          <Route path="forms" element={<Navigate to="/events-info" replace />} />
          <Route path="events-info" element={<EventsInfo />} />
          <Route path="study-notebook" element={<StudyNotebook />} />
          <Route path="survey-bot" element={<Navigate to="/events-info" replace />} />
          <Route path="settings" element={<Navigate to="/events-info" replace />} />
          <Route path="forms/new" element={<Navigate to="/events-info" replace />} />
          <Route path="forms/:id/edit" element={<Navigate to="/events-info" replace />} />
          <Route path="forms/:id/results" element={<Navigate to="/events-info" replace />} />
          <Route path="*" element={<Navigate to="/events-info" replace />} />
        </Route>
        <Route path="f/:slug" element={<PublicForm />} />
        <Route path="s/:slug" element={<PublicAISheet />} />
        <Route path="events-info/submit" element={<PublicEventInfoSubmit />} />
      </Routes>
      </ConfirmProvider>
    </BrowserRouter>
  );
}
