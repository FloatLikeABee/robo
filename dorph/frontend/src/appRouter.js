import React, { useLayoutEffect } from 'react';
import { createBrowserRouter, Navigate, Outlet, useLocation } from 'react-router-dom';
import { releaseStuckOverlays } from './utils/releaseStuckOverlays';
import App from './App';
import FormsApp from './components/Forms/FormsApp';
import AdminLayout from './AdminLayout';
import LegacyAdminRedirect from './LegacyAdminRedirect';
import LegacySchoolManagerRedirect from './LegacySchoolManagerRedirect';
import LegacySkoolzRedirect from './LegacySkoolzRedirect';
import ProtectedLayout from './components/ProtectedLayout';
import LoginPage from './pages/LoginPage';
import SkillsPage from './pages/SkillsPage';
import { agentNotesRoute } from './agentNotesRoute';
import { ADMIN_BASE_PATH } from './adminPaths';
import DistrictsSchools from './pages/admin/DistrictsSchools';
import CaseTasks from './pages/admin/CaseTasks';
import Timelines from './pages/admin/Timelines';
import ContentsAndData from './pages/admin/ContentsAndData';
import BigNotes from './pages/admin/BigNotes';
import Research from './pages/admin/Research';
import EmbeddedModule from './pages/admin/EmbeddedModule';
import DocumentBranding from './DocumentBranding';
import Documents from './pages/admin/Documents';

function LegacyAdminBaseRedirect() {
  const { pathname, search, hash } = useLocation();
  const rest = pathname.replace(/^\/morphdata/, '') || '/';
  return <Navigate to={`${ADMIN_BASE_PATH}${rest}${search}${hash}`} replace />;
}

function RootLayout() {
  const location = useLocation();

  useLayoutEffect(() => {
    releaseStuckOverlays();
  }, [location.pathname]);

  return (
    <>
      <DocumentBranding />
      <Outlet />
    </>
  );
}

/**
 * Login lives on Dorph AI. DorphNotes (/dorphdata) requires that session.
 * Legacy /forms redirects into DorphNotes and hits the same gate.
 */
export const appRoutes = [
  {
    element: <RootLayout />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/forms/*', element: <FormsApp /> },
      { path: '/transfinderx/*', element: <LegacyAdminRedirect /> },
      { path: '/schoolmanager/*', element: <LegacySchoolManagerRedirect /> },
      { path: '/skoolz/*', element: <LegacySkoolzRedirect /> },
      { path: '/morphdata/*', element: <LegacyAdminBaseRedirect /> },
      { path: '/morphdata', element: <LegacyAdminBaseRedirect /> },
      {
        path: ADMIN_BASE_PATH,
        element: <ProtectedLayout />,
        children: [
          {
            element: <AdminLayout />,
            children: [
          { index: true, element: <Navigate to="contents-data" replace /> },
          { path: 'assets', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'resources', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'people', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'members', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'students', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'employees', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'staff', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'places', element: <DistrictsSchools /> },
          { path: 'facilities', element: <Navigate to={`${ADMIN_BASE_PATH}/places`} replace /> },
          { path: 'districts-schools', element: <Navigate to={`${ADMIN_BASE_PATH}/places`} replace /> },
          { path: 'contacts', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'vehicles', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'activities', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'trips', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'contents-data', element: <ContentsAndData /> },
          { path: 'generic-data', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'case-tasks', element: <CaseTasks /> },
          { path: 'timelines', element: <Timelines /> },
          { path: 'stories', element: <Navigate to={`${ADMIN_BASE_PATH}/timelines`} replace /> },
          { path: 'story-board', element: <Navigate to={`${ADMIN_BASE_PATH}/timelines`} replace /> },
          { path: 'big-notes', element: <BigNotes /> },
          { path: 'research', element: <Research /> },
          { path: 'documents', element: <Documents /> },
          { path: 'event-logs', element: <EmbeddedModule id="event-logs" /> },
          { path: 'content-maker', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data?tab=publish`} replace /> },
          { path: 'project', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
          { path: 'quick-sheets/*', element: <Navigate to={`${ADMIN_BASE_PATH}/big-notes`} replace /> },
          {
            path: 'configuration',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          {
            path: 'settings',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          {
            path: 'settings/udfs',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          {
            path: 'settings/custom-attributes',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          {
            path: 'settings/disability-codes',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          {
            path: 'settings/ethnic-codes',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          {
            path: 'settings/grades',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          {
            path: 'settings/mailing',
            element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace />,
          },
          { path: 'user-settings', element: <Navigate to={`${ADMIN_BASE_PATH}/case-tasks`} replace /> },
          { path: '*', element: <Navigate to={`${ADMIN_BASE_PATH}/contents-data`} replace /> },
            ],
          },
        ],
      },
      {
        element: <ProtectedLayout />,
        children: [
          agentNotesRoute,
          { path: 'skills', element: <SkillsPage /> },
          { path: '*', element: <App /> },
        ],
      },
    ],
  },
];

const routerBasename = (process.env.PUBLIC_URL || '').replace(/\/$/, '') || undefined;

export const appRouter = createBrowserRouter(appRoutes, { basename: routerBasename });
