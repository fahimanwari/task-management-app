import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { logout } from '../utils/auth';
import { 
  Box, 
  Typography, 
  Paper, 
  AppBar, 
  Toolbar, 
  IconButton, 
  Button,
  Divider,
  Container,
  Drawer,
  useMediaQuery
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useSocket } from '../context/SocketContext';
import ChatBox from '../components/ChatBox';
import ChatSidebar from '../components/ChatSidebar';
import PinnedMessages from '../components/PinnedMessages';
import AuditLogModal from '../components/AuditLogModal';
import ChatSelector from '../components/ChatSelector';
import { useTheme } from '@mui/material/styles';
import AppLayout from '../components/AppLayout';
import BreadcrumbNav from '../components/BreadcrumbNav';
import { useTranslation } from 'react-i18next';
import { SIDEBAR_WIDTH } from '../theme';

const MIN_SIDEBAR_WIDTH = 220;
const MAX_SIDEBAR_WIDTH = 400;
const DEFAULT_SIDEBAR_WIDTH = 300;

const ProjectChatPage = () => {
  const { t, i18n } = useTranslation();
  const isFa = (i18n.language || 'fa').startsWith('fa');
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { connected } = useSocket();
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
  
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAuditLog, setShowAuditLog] = useState(false);
  const [showPinnedMessages, setShowPinnedMessages] = useState(false);
  const [showSidebar, setShowSidebar] = useState(isDesktop);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_SIDEBAR_WIDTH);
  const dragHandleRef = useRef(null);
  const dragging = useRef(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem('user'));

  useEffect(() => {
    fetchProjectDetails();
  }, [projectId]);

  useEffect(() => {
    setShowSidebar(isDesktop); // auto-show sidebar on desktop, hide on mobile
  }, [isDesktop]);

  // Drag-to-resize handlers
  useEffect(() => {
    if (!isDesktop) return;
    const handleMouseMove = (e) => {
      if (!dragging.current) return;
      const newWidth = Math.min(Math.max(window.innerWidth - e.clientX, MIN_SIDEBAR_WIDTH), MAX_SIDEBAR_WIDTH);
      setSidebarWidth(newWidth);
    };
    const handleMouseUp = () => {
      dragging.current = false;
      document.body.style.cursor = '';
    };
    if (dragging.current) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
    };
  }, [isDesktop]);

  const startDrag = (e) => {
    if (!isDesktop) return;
    dragging.current = true;
    e.preventDefault();
  };

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/projects/${projectId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch project details');
      }

      const data = await response.json();
      setProject(data);
    } catch (err) {
      setError(isFa ? 'خطا در دریافت اطلاعات پروژه' : 'Failed to load project details');
      console.error('Error fetching project:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDrawerToggle = () => setMobileOpen(!mobileOpen);

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <Typography>{isFa ? 'در حال بارگذاری...' : 'Loading...'}</Typography>
      </Box>
    );
  }

  if (error || !project) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography color="error">{error || t('projects.notFound')}</Typography>
        <Button onClick={() => navigate('/projects')} sx={{ mt: 2 }}>
          {t('common.back')}
        </Button>
      </Box>
    );
  }

  return (
    <AppLayout
      title={t('chat.title')}
      user={user}
      navigate={navigate}
      mobileOpen={mobileOpen}
      onMenuClick={handleDrawerToggle}
    >
        <BreadcrumbNav projectName={project?.name} />

        <Box sx={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 'calc(100vh - 140px)', borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
          {/* Chat Messages */}
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <ChatBox
              projectId={projectId}
              project={project}
              connected={connected}
              showSidebar={showSidebar}
              setShowSidebar={setShowSidebar}
              setShowPinnedMessages={setShowPinnedMessages}
              setShowAuditLog={setShowAuditLog}
            />
          </Box>
          
          {/* Chat Members Sidebar */}
          {isDesktop ? (
            showSidebar && (
              <>
                <div
                  ref={dragHandleRef}
                  onMouseDown={startDrag}
                  style={{
                    width: 8,
                    cursor: 'col-resize',
                    background: 'rgba(25, 118, 210, 0.08)',
                    zIndex: 2,
                    height: '100%',
                    position: 'relative',
                    transition: 'background 0.2s',
                    borderRadius: '4px',
                    '&:hover': {
                      background: 'rgba(25, 118, 210, 0.15)',
                    },
                  }}
                />
                <Box sx={{ 
                  width: sidebarWidth, 
                  borderLeft: 2, 
                  borderColor: 'divider', 
                  minWidth: MIN_SIDEBAR_WIDTH, 
                  maxWidth: MAX_SIDEBAR_WIDTH, 
                  bgcolor: 'background.paper', 
                  height: '100%',
                  borderRadius: '0 12px 12px 0',
                  boxShadow: '4px 0 20px rgba(0, 0, 0, 0.1)',
                  overflow: 'hidden',
                }}>
                  <ChatSidebar projectId={projectId} />
                </Box>
              </>
            )
          ) : (
            <Drawer
              anchor="right"
              open={showSidebar}
              onClose={() => setShowSidebar(false)}
              PaperProps={{ 
                sx: { 
                  width: DEFAULT_SIDEBAR_WIDTH, 
                  minWidth: MIN_SIDEBAR_WIDTH, 
                  maxWidth: '90vw',
                  borderRadius: '12px 0 0 12px',
                  boxShadow: '4px 0 20px rgba(0, 0, 0, 0.1)',
                } 
              }}
            >
              <ChatSidebar projectId={projectId} />
            </Drawer>
          )}
        </Box>
        
        {/* Modals */}
        <AuditLogModal
          open={showAuditLog}
          onClose={() => setShowAuditLog(false)}
          projectId={projectId}
          canView={true}
        />
        <PinnedMessages
          open={showPinnedMessages}
          onClose={() => setShowPinnedMessages(false)}
          projectId={projectId}
        />
    </AppLayout>
  );
};

export default ProjectChatPage; 