import React, { useState, useEffect } from 'react';
import {
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Typography,
  Divider,
  List,
  ListItem,
  ListItemText,
  Box,
  Button,
} from '@mui/material';
import {
  Notifications as NotificationsIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import axios from 'axios';

const NotificationBell = () => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (user) {
      loadUnreadCount();
      // Poll for new notifications every 10 seconds for faster updates
      const interval = setInterval(loadUnreadCount, 10000);
      return () => clearInterval(interval);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadUnreadCount = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:8080/api/notifications/unread/count', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const newCount = response.data.count;
      
      console.log('=== NOTIFICATION CHECK ===');
      console.log('Current unread count:', unreadCount);
      console.log('New unread count:', newCount);
      console.log('User ID:', user?.id);
      console.log('Timestamp:', new Date().toLocaleTimeString());
      
      if (newCount !== unreadCount) {
        if (newCount > unreadCount) {
          console.log('🔔 NEW NOTIFICATIONS DETECTED!');
          console.log('Increased from', unreadCount, 'to', newCount);
        } else {
          console.log('Notifications decreased from', unreadCount, 'to', newCount);
        }
      }
      console.log('========================');
      
      setUnreadCount(newCount);
    } catch (error) {
      console.error('❌ Failed to load notification count', error);
      console.error('Error details:', error.response?.data);
    }
  };

  const loadNotifications = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:8080/api/notifications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('=== NOTIFICATIONS LOADED ===');
      console.log('Total notifications:', response.data.length);
      console.log('First 3 notifications:');
      response.data.slice(0, 3).forEach((notif, idx) => {
        console.log(`${idx + 1}.`, notif.title, '|', notif.message, '| Read:', notif.read);
      });
      console.log('==========================');
      
      setNotifications(response.data.slice(0, 10)); // Show latest 10
    } catch (error) {
      console.error('❌ Failed to load notifications', error);
      console.error('Error details:', error.response?.data);
    }
  };

  const handleClick = async (event) => {
    setAnchorEl(event.currentTarget);
    await loadNotifications();
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const markAsRead = async (notificationId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `http://localhost:8080/api/notifications/${notificationId}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await loadNotifications();
      await loadUnreadCount();
    } catch (error) {
      console.error('Failed to mark notification as read', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        'http://localhost:8080/api/notifications/mark-all-read',
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      await loadNotifications();
      await loadUnreadCount();
    } catch (error) {
      console.error('Failed to mark all as read', error);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'MEMBERSHIP_APPROVED':
        return <CheckCircleIcon color="success" fontSize="small" />;
      case 'MEMBERSHIP_REJECTED':
        return <CancelIcon color="error" fontSize="small" />;
      default:
        return <NotificationsIcon fontSize="small" />;
    }
  };

  const open = Boolean(anchorEl);

  if (!user) return null;

  return (
    <>
      <IconButton color="inherit" onClick={handleClick}>
        <Badge badgeContent={unreadCount} color="error">
          <NotificationsIcon />
        </Badge>
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        PaperProps={{
          style: { 
            maxHeight: 450, 
            width: 380,
            borderRadius: 16,
            boxShadow: darkMode ? '0 8px 32px rgba(0,0,0,0.4)' : '0 8px 32px rgba(0,0,0,0.15)',
            backgroundColor: darkMode ? '#1e1e2f' : '#ffffff'
          },
        }}
      >
        <Box px={3} py={2} sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white'
        }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Notifications</Typography>
            {unreadCount > 0 && (
              <Button 
                size="small" 
                onClick={markAllAsRead}
                sx={{
                  color: 'white',
                  background: 'rgba(255,255,255,0.2)',
                  borderRadius: 2,
                  px: 2,
                  fontWeight: 600,
                  '&:hover': {
                    background: 'rgba(255,255,255,0.3)'
                  }
                }}
              >
                Mark all read
              </Button>
            )}
          </Box>
        </Box>
        <Divider sx={{ borderColor: 'rgba(0,0,0,0.08)' }} />

        {notifications.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center', backgroundColor: darkMode ? '#1e1e2f' : 'transparent' }}>
            <NotificationsIcon sx={{ fontSize: 60, color: darkMode ? '#555' : '#e0e0e0', mb: 2 }} />
            <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
              No notifications
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0, backgroundColor: darkMode ? '#1e1e2f' : 'transparent' }}>
            {notifications.map((notification) => (
              <ListItem
                key={notification.id}
                button
                onClick={() => !notification.read && markAsRead(notification.id)}
                sx={{
                  backgroundColor: notification.read 
                    ? (darkMode ? '#1e1e2f' : 'transparent') 
                    : (darkMode ? '#2a2a3d' : '#f5f7ff'),
                  borderLeft: notification.read ? 'none' : '4px solid',
                  borderColor: '#667eea',
                  py: 2,
                  px: 2.5,
                  transition: 'all 0.2s',
                  '&:hover': {
                    backgroundColor: notification.read 
                      ? (darkMode ? '#252536' : '#fafafa') 
                      : (darkMode ? '#323248' : '#eef0ff')
                  }
                }}
              >
                <Box mr={1.5} sx={{
                  background: notification.read 
                    ? (darkMode ? '#333' : '#f5f5f5') 
                    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderRadius: '50%',
                  p: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  {React.cloneElement(getNotificationIcon(notification.type), {
                    sx: { color: notification.read ? (darkMode ? '#888' : '#999') : 'white', fontSize: 20 }
                  })}
                </Box>
                <ListItemText
                  primary={notification.title}
                  secondary={
                    <>
                      <Typography 
                        variant="body2" 
                        component="span" 
                        sx={{ 
                          display: 'block', 
                          mt: 0.5, 
                          mb: 1,
                          color: darkMode ? '#ccc' : 'inherit'
                        }}
                      >
                        {notification.message}
                      </Typography>
                      <Typography 
                        variant="caption" 
                        display="block" 
                        sx={{ 
                          fontSize: '0.75rem',
                          color: darkMode ? '#999' : 'text.secondary'
                        }}
                      >
                        {new Date(notification.createdAt).toLocaleString()}
                      </Typography>
                    </>
                  }
                  primaryTypographyProps={{
                    fontWeight: notification.read ? 500 : 700,
                    fontSize: '0.95rem',
                    sx: { color: darkMode ? '#fff' : 'inherit' }
                  }}
                />
              </ListItem>
            ))}
          </List>
        )}
      </Menu>
    </>
  );
};

export default NotificationBell;
