import React, { useState, useEffect, useCallback } from 'react';
import {
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Grid,
  Chip,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { meetingAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const LiveSessions = ({ courseId, courseName }) => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const [sessions, setSessions] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    scheduledTime: '',
    durationMinutes: 60,
    meetingLink: '',
    targetRole: 'ALL',
  });

  const fetchSessions = useCallback(async () => {
    try {
      // Get all meetings and filter for this course
      const response = await meetingAPI.getAllMeetings();
      const courseMeetings = response.data.filter(m => m.courseId === courseId);
      setSessions(courseMeetings);
    } catch (error) {
      console.error('Error fetching sessions:', error);
    }
  }, [courseId]);

  useEffect(() => {
    if (courseId) {
      fetchSessions();
    }
  }, [courseId, fetchSessions]);

  const handleCreateSession = async () => {
    try {
      setError('');
      
      const data = {
        title: formData.title,
        description: formData.description,
        meetingLink: formData.meetingLink,
        scheduledTime: new Date(formData.scheduledTime).toISOString(),
        durationMinutes: parseInt(formData.durationMinutes),
        organizerId: user.id,
        organizerName: user.fullName,
        courseId: courseId,
        courseName: courseName,
        targetRole: formData.targetRole,
        targetCollegeIds: [],
        specificUserIds: [],
        isActive: true,
      };

      await meetingAPI.createMeeting(data);
      showSuccess('Course meeting scheduled successfully!');
      setDialogOpen(false);
      setFormData({
        title: '',
        description: '',
        scheduledTime: '',
        durationMinutes: 60,
        meetingLink: '',
        targetRole: 'ALL',
      });
      fetchSessions();
    } catch (error) {
      console.error('Error creating session:', error);
      const errorMsg = error.response?.data?.error || 'Error creating session';
      setError(errorMsg);
      if (errorMsg.includes('must be enrolled')) {
        showWarning('You must be enrolled in this course to create a meeting.');
      } else {
        showError(errorMsg);
      }
    }
  };

  const handleJoinSession = (meetingLink) => {
    if (meetingLink) {
      window.open(meetingLink, '_blank');
    } else {
      showWarning('Meeting link not available yet');
    }
  };

  const handleDeleteSession = async (sessionId) => {
    if (!window.confirm('Delete this session?')) return;

    try {
      await meetingAPI.deleteMeeting(sessionId);
      showSuccess('Session deleted!');
      fetchSessions();
    } catch (error) {
      showError('Error deleting session');
    }
  };

  const isTeacher = user?.role === 'TEACHER' || user?.role === 'ADMIN';
  const now = new Date();

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: darkMode ? '#fff' : 'inherit' }}>Live Sessions</Typography>
        {isTeacher && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setDialogOpen(true)}
          >
            Schedule Session
          </Button>
        )}
      </Box>

      <Grid container spacing={3}>
        {sessions.length === 0 && (
          <Grid item xs={12}>
            <Card sx={{ bgcolor: darkMode ? '#2a2a3d' : 'background.paper' }}>
              <CardContent>
                <Typography sx={{ color: darkMode ? '#aaa' : 'text.secondary' }} align="center">
                  No course meetings scheduled yet
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        )}

        {sessions.map((session) => {
          const sessionTime = new Date(session.scheduledTime);
          const isPast = sessionTime < now;
          const isUpcoming = sessionTime > now;
          
          return (
          <Grid item xs={12} md={6} key={session.id}>
            <Card sx={{ bgcolor: darkMode ? '#2a2a3d' : 'background.paper' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 2 }}>
                  <Typography variant="h6" sx={{ color: darkMode ? '#fff' : 'inherit' }}>{session.title}</Typography>
                  <Chip 
                    label={isPast ? 'Completed' : 'Upcoming'} 
                    color={isPast ? 'default' : 'primary'} 
                    size="small" 
                  />
                </Box>

                <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary', mb: 2 }}>
                  {session.description}
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                  <Typography variant="body2" sx={{ color: darkMode ? '#ddd' : 'inherit' }}>
                    📅 {sessionTime.toLocaleString()}
                  </Typography>
                  <Typography variant="body2" sx={{ color: darkMode ? '#ddd' : 'inherit' }}>
                    ⏱️ Duration: {session.durationMinutes} minutes
                  </Typography>
                  <Typography variant="body2" sx={{ color: darkMode ? '#ddd' : 'inherit' }}>
                    👤 Organizer: {session.organizerName}
                  </Typography>
                  <Typography variant="body2" sx={{ color: darkMode ? '#ddd' : 'inherit' }}>
                    🎯 Target: {session.targetRole}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {isUpcoming && (
                    <>
                      <Button
                        size="small"
                        variant="contained"
                        color="primary"
                        onClick={() => handleJoinSession(session.meetingLink)}
                      >
                        Join Meeting
                      </Button>
                      {isTeacher && session.organizerId === user.id && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={() => handleDeleteSession(session.id)}
                        >
                          Delete
                        </Button>
                      )}
                    </>
                  )}

                  {isPast && (
                    <Chip label="Meeting Ended" color="default" />
                  )}
                </Box>
              </CardContent>
            </Card>
          </Grid>
        )})}
      </Grid>

      {/* Create Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Schedule Course Meeting</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Title"
              fullWidth
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
            <TextField
              label="Scheduled Time"
              type="datetime-local"
              fullWidth
              InputLabelProps={{ shrink: true }}
              value={formData.scheduledTime}
              onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
              required
            />
            <TextField
              label="Duration (minutes)"
              type="number"
              fullWidth
              value={formData.durationMinutes}
              onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) })}
            />
            <TextField
              label="Meeting Link (Zoom, Google Meet, etc.)"
              fullWidth
              value={formData.meetingLink}
              onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
              placeholder="https://zoom.us/j/..."
              required
            />
            <TextField
              select
              label="Target Audience"
              fullWidth
              value={formData.targetRole}
              onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
              SelectProps={{ native: true }}
            >
              <option value="ALL">All (Students + Teachers)</option>
              <option value="STUDENTS">Students Only</option>
              <option value="TEACHERS">Teachers Only</option>
            </TextField>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateSession} variant="contained">
            Schedule
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default LiveSessions;
