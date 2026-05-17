import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Box, Button, Typography, Paper } from '@mui/material';
import { JitsiMeeting } from '@jitsi/react-sdk';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';

const MeetingRoom = () => {
  const { roomName } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  
  return (
    <Box sx={{ 
      p: 2, 
      height: 'calc(100vh - 100px)', 
      display: 'flex', 
      flexDirection: 'column',
      background: darkMode ? '#121212' : '#f5f7fa'
    }}>
      <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Button 
          startIcon={<ArrowBackIcon />} 
          onClick={() => navigate('/meetings')}
          variant="outlined"
          sx={{ borderRadius: 2 }}
        >
          Back to Meetings
        </Button>
        <Typography variant="h6" fontWeight="bold">
          Live Class: {roomName.replace('ElearningClass-', '')}
        </Typography>
      </Box>
      
      <Paper elevation={3} sx={{ flex: 1, borderRadius: 3, overflow: 'hidden' }}>
        <JitsiMeeting
            domain="meet.jit.si"
            roomName={roomName}
            configOverwrite={{
                startWithAudioMuted: true,
                startWithVideoMuted: true
            }}
            userInfo={{
                displayName: user ? user.fullName : 'Guest Student',
                email: user ? user.email : ''
            }}
            getIFrameRef={(iframeRef) => { iframeRef.style.height = '100%'; iframeRef.style.width = '100%'; }}
        />
      </Paper>
    </Box>
  );
};

export default MeetingRoom;
