import React, { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import Dashboard from './pages/Dashboard';
import ProjectDetailsPage from './pages/ProjectDetailsPage';
import ProjectReportPage from './pages/ProjectReportPage';
import ProjectChatPage from './pages/ProjectChatPage';
import SectionManagementPage from './pages/SectionManagementPage';
import SectionTaskManagerPageWrapper from './pages/SectionTaskManagerPageWrapper';
import ProjectsPage from './pages/ProjectsPage';
import UsersPage from './pages/UsersPage';
import NotificationsPage from './pages/NotificationsPage';
import UserProfilePage from './pages/UserProfilePage';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';
import CommandPalette from './components/CommandPalette';

function AppWithPalette() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [projects, setProjects] = useState([]);

  /* fetch projects for palette search */
  const fetchProjectsForPalette = useCallback(async () => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const url = user?.role === 'super_admin' || user?.username === 'su-admin'
        ? '/api/projects'
        : '/api/projects/my';
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setProjects(data.projects || data || []);
      }
    } catch (_) {}
  }, []);

  /* global Ctrl+K / Cmd+K */
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setPaletteOpen(p => {
          if (!p) fetchProjectsForPalette();
          return !p;
        });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fetchProjectsForPalette]);

  /* expose opener for Header search click */
  useEffect(() => {
    window.__openCommandPalette = () => {
      fetchProjectsForPalette();
      setPaletteOpen(true);
    };
    return () => { delete window.__openCommandPalette; };
  }, [fetchProjectsForPalette]);

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/dashboard" element={
          <ProtectedRoute><Dashboard /></ProtectedRoute>
        } />
        <Route path="/profile" element={
          <ProtectedRoute><UserProfilePage /></ProtectedRoute>
        } />
        <Route path="/projects/:id/details" element={
          <ProtectedRoute><ProjectDetailsPage /></ProtectedRoute>
        } />
        <Route path="/projects/:projectId/report" element={
          <ProtectedRoute><ProjectReportPage /></ProtectedRoute>
        } />
        <Route path="/projects/:projectId/chat" element={
          <ProtectedRoute><ProjectChatPage /></ProtectedRoute>
        } />
        <Route path="/projects/:id/sections" element={
          <ProtectedRoute><SectionManagementPage /></ProtectedRoute>
        } />
        <Route path="/sections/:sectionId/tasks" element={
          <ProtectedRoute><SectionTaskManagerPageWrapper /></ProtectedRoute>
        } />
        <Route path="/projects" element={
          <ProtectedRoute><ProjectsPage /></ProtectedRoute>
        } />
        <Route path="/users" element={
          <ProtectedRoute requireSuperAdmin={true}><UsersPage /></ProtectedRoute>
        } />
        <Route path="/notifications" element={
          <ProtectedRoute><NotificationsPage /></ProtectedRoute>
        } />
      </Routes>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        projects={projects}
      />
    </>
  );
}

function App() {
  return (
    <SocketProvider>
      <Router>
        <AppWithPalette />
      </Router>
    </SocketProvider>
  );
}

export default App;
