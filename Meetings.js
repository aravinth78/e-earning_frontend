import React, { useState, useEffect } from 'react';
import {
  Container,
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
  Paper,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Stack,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import VideoCallIcon from '@mui/icons-material/VideoCall';
import EventIcon from '@mui/icons-material/Event';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import PersonIcon from '@mui/icons-material/Person';
import GroupsIcon from '@mui/icons-material/Groups';
import DeleteIcon from '@mui/icons-material/Delete';
import { meetingAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const Meetings = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const [meetings, setMeetings] = useState([]);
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

  useEffect(() => {
    fetchMeetings();
  }, []);

  const fetchMeetings = async () => {
    try {
      // Get all meetings for current user (general meetings only - no courseId)
      const response = await meetingAPI.getMyMeetings();
      const generalMeetings = response.data.filter(m => !m.courseId);
      setMeetings(generalMeetings);
    } catch (error) {
      console.error('Error fetching meetings:', error);
    }
  };

  const handleCreateMeeting = async () => {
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
        courseId: null, // General meeting - not course-specific
        courseName: null,
        targetRole: formData.targetRole,
        targetCollegeIds: [],
        specificUserIds: [],
        isActive: true,
      };

      await meetingAPI.createMeeting(data);
      showSuccess('General meeting scheduled successfully!');
      setDialogOpen(false);
      setFormData({
        title: '',
        description: '',
        scheduledTime: '',
        durationMinutes: 60,
        meetingLink: '',
        targetRole: 'ALL',
      });
      fetchMeetings();
    } catch (error) {
      console.error('Error creating meeting:', error);
      const errorMsg = error.response?.data?.error || 'Error creating meeting';
      setError(errorMsg);
      showError(errorMsg);
    }
  };

  const handleJoinMeeting = (meetingLink) => {
    if (meetingLink) {
      if (meetingLink.includes('meet.jit.si/')) {
        const roomName = meetingLink.split('meet.jit.si/')[1];
        navigate(`/meeting/${roomName}`);
      } else {
        window.open(meetingLink, '_blank');
      }
    } else {
      showWarning('Meeting link not available yet');
    }
  };

  const handleDeleteMeeting = async (meetingId) => {
    if (!window.confirm('Delete this meeting?')) return;

    try {
      await meetingAPI.deleteMeeting(meetingId);
      showSuccess('Meeting deleted!');
      fetchMeetings();
    } catch (error) {
      showError('Error deleting meeting');
    }
  };

  const isTeacherOrAdmin = user?.role === 'TEACHER' || user?.role === 'ADMIN';
  const now = new Date();

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)'
    }}>
      {/* Gradient Header */}
      <Box sx={{
        background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 30px 30px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
      }}>
        <Container maxWidth="lg">
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" alignItems="center" gap={2}>
              <VideoCallIcon sx={{ fontSize: 60, color: 'white' }} />
              <Box>
                <Typography variant="h3" sx={{
                  fontWeight: 800,
                  color: 'white',
                  mb: 1
                }}>
                  General Meetings
                </Typography>
                <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                  Connect with your peers and instructors
                </Typography>
              </Box>
            </Box>
            {isTeacherOrAdmin && (
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => setDialogOpen(true)}
                sx={{
                  background: 'rgba(255,255,255,0.2)',
                  backdropFilter: 'blur(10px)',
                  color: 'white',
                  fontWeight: 700,
                  px: 4,
                  py: 1.5,
                  borderRadius: 3,
                  fontSize: '1rem',
                  '&:hover': {
                    background: 'rgba(255,255,255,0.3)'
                  }
                }}
              >
                Create Meeting
              </Button>
            )}
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ pb: 6 }}>
        <Grid container spacing={3}>
          {meetings.length === 0 && (
            <Grid item xs={12}>
              <Paper sx={{ 
                p: 6, 
                textAlign: 'center', 
                borderRadius: 4,
                background: 'rgba(255,255,255,0.95)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
              }}>
                <VideoCallIcon sx={{ fontSize: 80, color: '#4facfe', mb: 2, opacity: 0.5 }} />
                <Typography variant="h5" color="textSecondary" sx={{ fontWeight: 600 }}>
                  No general meetings scheduled yet
                </Typography>
                <Typography variant="body1" color="textSecondary" sx={{ mt: 1 }}>
                  {isTeacherOrAdmin ? 'Click "Create Meeting" to schedule one!' : 'Check back later for upcoming meetings.'}
                </Typography>
              </Paper>
            </Grid>
          )}

          {meetings.map((meeting) => {
            const meetingTime = new Date(meeting.scheduledTime);
            const isPast = meetingTime < now;
            const isUpcoming = meetingTime > now;
            const isOrganizer = meeting.organizerId === user.id;
            
            return (
              <Grid item xs={12} md={6} key={meeting.id}>
                <Card sx={{ 
                  height: '100%',
                  borderRadius: 4,
                  overflow: 'hidden',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                  border: isOrganizer ? '3px solid' : '2px solid transparent',
                  borderColor: isOrganizer ? '#4facfe' : 'transparent',
                  transition: 'all 0.3s ease',
                  '&:hover': {
                    transform: 'translateY(-5px)',
                    boxShadow: '0 12px 40px rgba(79, 172, 254, 0.3)'
                  }
                }}>
                  <Box sx={{
                    background: isPast 
                      ? 'linear-gradient(135deg, #636e72 0%, #b2bec3 100%)'
                      : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                    p: 2.5,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <Box sx={{ flex: 1 }}>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                        {meeting.title}
                      </Typography>
                      {isOrganizer && (
                        <Chip 
                          label="You are the organizer" 
                          size="small" 
                          sx={{ 
                            mt: 0.5, 
                            bgcolor: 'rgba(255,255,255,0.25)', 
                            color: 'white',
                            fontWeight: 600
                          }}
                        />
                      )}
                    </Box>
                    <Chip 
                      label={isPast ? 'Completed' : 'Upcoming'} 
                      sx={{ 
                        bgcolor: isPast ? 'rgba(0,0,0,0.2)' : 'rgba(67, 233, 123, 0.3)',
                        color: 'white',
                        fontWeight: 600
                      }}
                    />
                  </Box>

                  <CardContent sx={{ p: 3 }}>
                    {meeting.description && (
                      <Typography variant="body2" color="text.secondary" sx={{ mb: 3, minHeight: 40 }}>
                        {meeting.description}
                      </Typography>
                    )}

                    <Stack spacing={1.5} sx={{ mb: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <EventIcon sx={{ color: '#4facfe' }} />
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {meetingTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <AccessTimeIcon sx={{ color: '#f093fb' }} />
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {meetingTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} • {meeting.durationMinutes} minutes
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <PersonIcon sx={{ color: '#43e97b' }} />
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {meeting.organizerName}
                        </Typography>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                        <GroupsIcon sx={{ color: '#f5576c' }} />
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>
                          {meeting.targetRole === 'ALL' ? 'Everyone' : meeting.targetRole}
                        </Typography>
                      </Box>
                    </Stack>

                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                      {isUpcoming && (
                        <>
                          <Button
                            variant="contained"
                            onClick={() => handleJoinMeeting(meeting.meetingLink)}
                            startIcon={<VideoCallIcon />}
                            sx={{
                              flex: 1,
                              borderRadius: 2,
                              py: 1.2,
                              fontWeight: 700,
                              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                              boxShadow: '0 4px 15px rgba(79, 172, 254, 0.4)',
                              '&:hover': {
                                background: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)',
                                boxShadow: '0 6px 20px rgba(79, 172, 254, 0.5)'
                              }
                            }}
                          >
                            Join Meeting
                          </Button>
                          {isTeacherOrAdmin && isOrganizer && (
                            <Button
                              variant="outlined"
                              color="error"
                              onClick={() => handleDeleteMeeting(meeting.id)}
                              startIcon={<DeleteIcon />}
                              sx={{ borderRadius: 2, py: 1.2 }}
                            >
                              Delete
                            </Button>
                          )}
                        </>
                      )}

                      {isPast && (
                        <Chip 
                          label="Meeting Ended" 
                          sx={{ 
                            width: '100%', 
                            py: 2.5,
                            bgcolor: '#f5f5f5',
                            fontWeight: 600
                          }} 
                        />
                      )}
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>

        {/* Create Meeting Dialog */}
        <Dialog 
          open={dialogOpen} 
          onClose={() => setDialogOpen(false)} 
          maxWidth="sm" 
          fullWidth
          PaperProps={{ sx: { borderRadius: 3 } }}
        >
          <DialogTitle sx={{ 
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            color: 'white',
            fontWeight: 700,
            py: 2.5
          }}>
            📅 Schedule General Meeting
          </DialogTitle>
          <DialogContent sx={{ pt: 3 }}>
            {error && (
              <Alert severity="error" sx={{ mb: 2, borderRadius: 2 }}>
                {error}
              </Alert>
            )}
            <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
              <TextField
                label="Meeting Title"
                fullWidth
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <TextField
                label="Description"
                fullWidth
                multiline
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <TextField
                label="Scheduled Time"
                type="datetime-local"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={formData.scheduledTime}
                onChange={(e) => setFormData({ ...formData, scheduledTime: e.target.value })}
                required
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <TextField
                label="Duration (minutes)"
                type="number"
                fullWidth
                value={formData.durationMinutes}
                onChange={(e) => setFormData({ ...formData, durationMinutes: parseInt(e.target.value) })}
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <TextField
                label="Meeting Link (Zoom, Google Meet, etc.)"
                fullWidth
                value={formData.meetingLink}
                onChange={(e) => setFormData({ ...formData, meetingLink: e.target.value })}
                placeholder="https://zoom.us/j/..."
                required
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
              />
              <FormControl fullWidth>
                <InputLabel>Target Audience</InputLabel>
                <Select
                  value={formData.targetRole}
                  label="Target Audience"
                  onChange={(e) => setFormData({ ...formData, targetRole: e.target.value })}
                  sx={{ borderRadius: 2 }}
                >
                  <MenuItem value="ALL">All (Students + Teachers)</MenuItem>
                  <MenuItem value="STUDENTS">Students Only</MenuItem>
                  <MenuItem value="TEACHERS">Teachers Only</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 3, gap: 1 }}>
            <Button onClick={() => setDialogOpen(false)} sx={{ borderRadius: 2, px: 3 }}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateMeeting} 
              variant="contained"
              sx={{
                borderRadius: 2,
                px: 4,
                fontWeight: 700,
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)'
                }
              }}
            >
              Schedule Meeting
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default Meetings;
