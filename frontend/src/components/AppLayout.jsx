import React from 'react';
import { Box, Drawer, Toolbar } from '@mui/material';
import Header from './Header';
import Sidebar from './Sidebar';
import { SIDEBAR_WIDTH } from '../theme';
import { useLanguage } from '../i18n/LanguageContext';

/**
 * Shared authenticated page layout.
 * Works correctly for both RTL (fa) and LTR (en).
 * Uses explicit width calculation instead of margin tricks.
 */
export default function AppLayout({
  title,
  user,
  navigate,
  children,
  mobileOpen,
  onMenuClick,
  headerActions,
  mainSx = {},
  rootSx = {},
}) {
  const { direction } = useLanguage();
  const drawerAnchor = direction === 'rtl' ? 'right' : 'left';

  const drawerContent = <Sidebar user={user} />;

  const drawerPaperSx = {
    width: SIDEBAR_WIDTH,
    boxSizing: 'border-box',
    border: 'none',
    backgroundImage: 'none',
    top: 0,
  };

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        bgcolor: 'background.default',
        // Do NOT set direction here — let children handle their own direction
        ...rootSx,
      }}
    >
      <Header
        title={title}
        user={user}
        navigate={navigate}
        onMenuClick={onMenuClick}
        actions={headerActions}
      />

      {/* Desktop permanent sidebar */}
      <Drawer
        variant="permanent"
        anchor={drawerAnchor}
        sx={{
          width: { sm: SIDEBAR_WIDTH },
          flexShrink: 0,
          display: { xs: 'none', sm: 'flex' },
          [`& .MuiDrawer-paper`]: drawerPaperSx,
        }}
        open
      >
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }} />
        {drawerContent}
      </Drawer>

      {/* Mobile temporary sidebar */}
      <Drawer
        variant="temporary"
        anchor={drawerAnchor}
        open={mobileOpen}
        onClose={onMenuClick}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'flex', sm: 'none' },
          [`& .MuiDrawer-paper`]: drawerPaperSx,
        }}
      >
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }} />
        {drawerContent}
      </Drawer>

      {/* Main content — always takes remaining width */}
      <Box
        component="main"
        className="page-enter"
        sx={{
          flexGrow: 1,
          width: { sm: `calc(100% - ${SIDEBAR_WIDTH}px)` },
          minWidth: 0,           // prevent flex overflow
          minHeight: '100vh',
          pt: { xs: 7, sm: 8 }, // offset for fixed AppBar
          px: { xs: 2, sm: 3 },
          pb: 3,
          boxSizing: 'border-box',
          overflow: 'auto',
          bgcolor: 'background.default',
          color: 'text.primary',
          direction, // apply direction only to content area
          ...mainSx,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
