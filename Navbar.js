import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AppBar, Toolbar, Typography, Button, Box, IconButton, Stack, useTheme, useMediaQuery, Drawer, List, ListItem, ListItemText, Divider } from '@mui/material';
import { School, EmojiEvents, Logout, VideoCall, AdminPanelSettings, Menu as MenuIcon, Close as CloseIcon } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { darkMode } = useThemeMode();
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  // Hide navbar on login and register pages if needed, 
  // but usually it's better to show it with minimal links.
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';
  
  if (isAuthPage && !user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    { label: 'Courses', path: '/courses' },
    { label: 'Wishlist', path: '/wishlist' },
    { label: 'Exams', path: '/exams' },
    { label: 'Leaderboard', path: '/leaderboard', icon: <EmojiEvents /> },
    { label: 'Meetings', path: '/meetings', icon: <VideoCall /> },
    { label: 'Certificates', path: '/certificates' },
    { label: 'Profile', path: '/profile' },
  ];

  const renderNavButtons = () => (
    <Stack direction="row" spacing={1} alignItems="center">
      {navLinks.map((link) => (
        <Button 
          key={link.path}
          color="inherit" 
          onClick={() => navigate(link.path)}
          startIcon={link.icon}
          sx={{ 
            textTransform: 'none', 
            fontWeight: location.pathname === link.path ? 700 : 500,
            opacity: location.pathname === link.path ? 1 : 0.85,
            borderBottom: location.pathname === link.path ? '2px solid white' : 'none',
            borderRadius: 0,
            pb: 0.5
          }}
        >
          {link.label}
        </Button>
      ))}
      <NotificationBell />
      {user?.role === 'TEACHER' && (
        <Button 
          variant="contained" 
          onClick={() => navigate('/teacher/dashboard')}
          sx={{ 
            background: 'rgba(255,255,255,0.2)', 
            backdropFilter: 'blur(10px)',
            fontWeight: 700,
            textTransform: 'none',
            '&:hover': { background: 'rgba(255,255,255,0.3)' }
          }}
        >
          Teacher
        </Button>
      )}
      {user && (user.role === 'ADMIN' || user.role === 'ROLE_ADMIN' || (typeof user.role === 'string' && user.role.toUpperCase() === 'ADMIN')) && (
        <Button 
          variant="contained" 
          startIcon={<AdminPanelSettings />}
          onClick={() => navigate('/admin/dashboard')}
          sx={{ 
            background: 'rgba(255,255,255,0.2)', 
            backdropFilter: 'blur(10px)',
            fontWeight: 700,
            textTransform: 'none',
            '&:hover': { background: 'rgba(255,255,255,0.3)' }
          }}
        >
          Admin
        </Button>
      )}
      <IconButton color="inherit" onClick={handleLogout} title="Logout">
        <Logout />
      </IconButton>
    </Stack>
  );

  return (
    <AppBar position="sticky" sx={{
      background: (user?.role === 'ADMIN' || user?.role === 'ROLE_ADMIN' || (typeof user?.role === 'string' && user?.role.toUpperCase() === 'ADMIN'))
        ? 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)' // Admin theme
        : user?.role === 'TEACHER' || user?.role === 'ROLE_TEACHER'
          ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' // Teacher theme
          : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', // Student theme
      boxShadow: '0 4px 20px 0 rgba(0, 0, 0, 0.1)',
      zIndex: 1100
    }}>
      <Toolbar>
        <Box 
          display="flex" 
          alignItems="center" 
          sx={{ cursor: 'pointer', flexGrow: 1 }} 
          onClick={() => navigate(user ? '/dashboard' : '/')}
        >
          <School sx={{ mr: 1.5 }} />
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.5px' }}>
            E-Learning Platform
          </Typography>
        </Box>

        {user ? (
          isMobile ? (
            <>
              <NotificationBell />
              <IconButton color="inherit" onClick={() => setMobileMenuOpen(true)}>
                <MenuIcon />
              </IconButton>
            </>
          ) : (
            renderNavButtons()
          )
        ) : (
          <Stack direction="row" spacing={2}>
            <Button color="inherit" onClick={() => navigate('/login')}>Login</Button>
            <Button 
                variant="contained" 
                onClick={() => navigate('/register')}
                sx={{ background: 'white', color: '#4facfe', fontWeight: 700 }}
            >
                Join Free
            </Button>
          </Stack>
        )}
      </Toolbar>

      <Drawer anchor="right" open={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)}>
        <Box sx={{ width: 280, p: 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6" fontWeight={700}>Menu</Typography>
            <IconButton onClick={() => setMobileMenuOpen(false)}><CloseIcon /></IconButton>
          </Box>
          <Divider sx={{ mb: 2 }} />
          <List>
            <ListItem button onClick={() => { navigate('/dashboard'); setMobileMenuOpen(false); }}>
              <ListItemText primary="Dashboard" />
            </ListItem>
            {navLinks.map((link) => (
              <ListItem button key={link.path} onClick={() => { navigate(link.path); setMobileMenuOpen(false); }}>
                <ListItemText primary={link.label} />
              </ListItem>
            ))}
            <Divider sx={{ my: 2 }} />
            {user?.role === 'TEACHER' && (
              <ListItem button onClick={() => { navigate('/teacher/dashboard'); setMobileMenuOpen(false); }}>
                <ListItemText primary="Teacher Dashboard" sx={{ color: '#764ba2', fontWeight: 700 }} />
              </ListItem>
            )}
            {user && (user.role === 'ADMIN' || user.role === 'ROLE_ADMIN' || (typeof user.role === 'string' && user.role.toUpperCase() === 'ADMIN')) && (
              <ListItem button onClick={() => { navigate('/admin/dashboard'); setMobileMenuOpen(false); }}>
                <ListItemText primary="Admin Dashboard" sx={{ color: '#ee5a6f', fontWeight: 700 }} />
              </ListItem>
            )}
            <ListItem button onClick={handleLogout}>
              <ListItemText primary="Logout" sx={{ color: 'error.main' }} />
            </ListItem>
          </List>
        </Box>
      </Drawer>
    </AppBar>
  );
};

export default Navbar;
