import React from 'react';
import {
  Breadcrumbs,
  Link,
  Typography,
  Box,
  Paper,
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import HomeIcon from '@mui/icons-material/Home';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';

const BreadcrumbNav = ({
  items = [],
  showHome = true,
  projectName = null,
  sectionName = null,
  projectId = null,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const getDefaultBreadcrumbs = () => {
    const pathSegments = location.pathname.split('/').filter(Boolean);
    const breadcrumbs = [];

    if (showHome) {
      breadcrumbs.push({
        label: t('breadcrumb.home'),
        path: '/dashboard',
        icon: <HomeIcon sx={{ fontSize: 16 }} />,
      });
    }

    const routeLabels = {
      dashboard: t('breadcrumb.dashboard'),
      projects: t('breadcrumb.projects'),
      users: t('breadcrumb.users'),
      profile: t('breadcrumb.profile'),
      notifications: t('breadcrumb.notifications'),
      sections: t('breadcrumb.sections'),
      chat: t('breadcrumb.chat'),
      details: t('breadcrumb.details'),
      tasks: t('breadcrumb.tasks'),
    };

    let currentPath = '';
    let detectedProjectId = null;
    let detectedSectionId = null;

    for (let i = 0; i < pathSegments.length; i++) {
      const segment = pathSegments[i];
      currentPath += `/${segment}`;

      if (segment === 'projects') {
        breadcrumbs.push({
          label: routeLabels[segment] || segment,
          path: currentPath,
          isLast: false,
        });
        continue;
      }

      if (pathSegments[i - 1] === 'projects' && segment) {
        detectedProjectId = segment;
        continue;
      }

      if (segment === 'sections' && detectedProjectId) {
        breadcrumbs.push({
          label: routeLabels[segment] || segment,
          path: currentPath,
          isLast: false,
        });
        continue;
      }

      if (segment === 'chat' && detectedProjectId) {
        breadcrumbs.push({
          label: routeLabels[segment] || segment,
          path: currentPath,
          isLast: true,
        });
        continue;
      }

      if (segment === 'details' && detectedProjectId) {
        breadcrumbs.push({
          label: routeLabels[segment] || segment,
          path: currentPath,
          isLast: true,
        });
        continue;
      }

      if (segment === 'sections' && !detectedProjectId) {
        if (projectName && projectId) {
          breadcrumbs.push({
            label: routeLabels.projects,
            path: '/projects',
            isLast: false,
          });
          breadcrumbs.push({
            label: projectName,
            path: `/projects/${projectId}/sections`,
            isLast: false,
          });
        } else {
          breadcrumbs.push({
            label: routeLabels[segment] || segment,
            path: currentPath,
            isLast: false,
          });
        }
        continue;
      }

      if (pathSegments[i - 1] === 'sections' && segment && !detectedProjectId) {
        detectedSectionId = segment;
        if (!projectName || !projectId) {
          const label = sectionName || `${t('breadcrumb.sections')} ${detectedSectionId}`;
          breadcrumbs.push({ label, path: currentPath, isLast: false });
        }
        continue;
      }

      if (segment === 'tasks' && detectedSectionId) {
        breadcrumbs.push({
          label: routeLabels[segment] || segment,
          path: currentPath,
          isLast: true,
        });
        continue;
      }

      if (!isNaN(segment) && i > 0 && !detectedProjectId && !detectedSectionId) {
        continue;
      }

      const label = routeLabels[segment] || segment;
      if (label && !breadcrumbs.some((b) => b.label === label)) {
        breadcrumbs.push({
          label,
          path: currentPath,
          isLast: i === pathSegments.length - 1,
        });
      }
    }

    return breadcrumbs;
  };

  const breadcrumbItems = items.length > 0 ? items : getDefaultBreadcrumbs();

  const handleBreadcrumbClick = (path, isLast) => {
    if (!isLast && path !== location.pathname) {
      navigate(path);
    }
  };

  if (breadcrumbItems.length <= 1) return null;

  return (
    <Paper
      elevation={0}
      sx={{
        p: 1.5,
        mb: 2,
        borderRadius: 2,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Breadcrumbs
        aria-label="breadcrumb"
        separator={<NavigateNextIcon fontSize="small" />}
        sx={{ color: 'text.secondary' }}
      >
        {breadcrumbItems.map((item, index) => {
          const isLast = index === breadcrumbItems.length - 1;

          return isLast ? (
            <Typography
              key={item.path}
              color="primary.main"
              sx={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 0.5 }}
            >
              {item.icon}
              {item.label}
            </Typography>
          ) : (
            <Link
              key={item.path}
              underline="hover"
              color="inherit"
              onClick={() => handleBreadcrumbClick(item.path, isLast)}
              sx={{
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 0.5,
                '&:hover': { color: 'primary.main' },
              }}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </Breadcrumbs>
    </Paper>
  );
};

export default BreadcrumbNav;
