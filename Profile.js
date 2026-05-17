import React, { useEffect, useState, useCallback } from 'react';
import { Container, Paper, Typography, TextField, Button, Avatar, Box, Grid, Chip, Divider, Dialog, DialogTitle, DialogContent, DialogActions, Stack, Alert, Slide, CircularProgress, InputAdornment } from '@mui/material';
import { School, Business, DateRange, Badge, Edit, Send } from '@mui/icons-material';
import { userAPI, collegeAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import CollegeSelector from '../components/CollegeSelector';
import BadgeDisplay from '../components/BadgeDisplay';

const Transition = React.forwardRef(function Transition(props, ref) {
  return <Slide direction="up" ref={ref} {...props} />;
});

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const [formData, setFormData] = useState({
    fullName: user.fullName,
    email: user.email,
    phoneNumber: user.phoneNumber || '',
    bio: user.bio || ''
  });
  const [memberships, setMemberships] = useState([]);
  const [membershipDialogOpen, setMembershipDialogOpen] = useState(false);
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [membershipForm, setMembershipForm] = useState({ department: '', year: '', rollNumber: '' });
  const [membershipLoading, setMembershipLoading] = useState(false);
  const membershipRole = user.role === 'TEACHER' ? 'TEACHER' : 'STUDENT';

  const loadMemberships = useCallback(async () => {
    try {
      const response = await collegeAPI.getUserMemberships(user.id);
      setMemberships(response.data || []);
    } catch (error) {
      console.error('Failed to load memberships', error);
    }
  }, [user.id]);

  // Check if user has an approved membership (can only have one college)
  const hasApprovedMembership = memberships.some(m => m.status === 'APPROVED');

  useEffect(() => {
    // Refresh user data when profile page loads to get latest admin changes
    const initProfile = async () => {
      await refreshUser();
      loadMemberships();
    };
    initProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await userAPI.updateUser(user.id, formData);
      showSuccess('Profile updated successfully!');
    } catch (error) {
      showError('Error updating profile');
    }
  };

  const handleMembershipFieldChange = (e) => {
    setMembershipForm({ ...membershipForm, [e.target.name]: e.target.value });
  };

  const submitMembershipRequest = async () => {
    if (!selectedCollege) {
      showWarning('Please select a college.');
      return;
    }
    if (!membershipForm.department || !membershipForm.year || !membershipForm.rollNumber) {
      showWarning('Please fill in all required fields.');
      return;
    }

    try {
      setMembershipLoading(true);
      await collegeAPI.requestMembership(selectedCollege.id, {
        userId: user.id,
        role: membershipRole,
        department: membershipForm.department,
        year: membershipForm.year,
        rollNumber: membershipForm.rollNumber,
      });
      showSuccess(`Membership request sent to ${selectedCollege.name}!`);
      await refreshUser();
      await loadMemberships();
      setMembershipDialogOpen(false);
      setMembershipForm({ department: '', year: '', rollNumber: '' });
      setSelectedCollege(null);
    } catch (error) {
      showError('Failed to send membership request. Please try again.');
      console.error(error);
    } finally {
      setMembershipLoading(false);
    }
  };

  return (
    <Box sx={{ 
      backgroundColor: darkMode ? '#1a1a2e' : '#f5f7fa', 
      minHeight: '100vh', 
      py: 8 
    }}>
      <Container maxWidth="md">
        <Paper elevation={8} sx={{ 
          p: 6, 
          borderRadius: 4,
          background: darkMode ? '#1e1e2f' : 'white',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)'
        }}>
        <Box display="flex" alignItems="center" mb={5} sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          p: 4,
          borderRadius: 3,
          color: 'white',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <Avatar sx={{ 
            width: 100, 
            height: 100, 
            mr: 3,
            border: '4px solid white',
            boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
          }} src={user.profilePicture} />
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 800 }}>{user.fullName}</Typography>
            <Chip 
              label={user.role} 
              sx={{ 
                mt: 1,
                background: 'rgba(255,255,255,0.3)',
                color: 'white',
                fontWeight: 700,
                fontSize: '0.9rem'
              }} 
            />
          </Box>
        </Box>

        <form onSubmit={handleSubmit}>
          <Typography variant="h6" sx={{ mb: 3, fontWeight: 700, color: '#667eea' }}>
            👤 Personal Information
          </Typography>
          <TextField
            fullWidth
            label="Full Name"
            name="fullName"
            value={formData.fullName}
            onChange={handleChange}
            margin="normal"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                backgroundColor: darkMode ? '#2a2a3e' : 'white',
                color: darkMode ? 'white' : 'inherit',
                '& input': { color: darkMode ? 'white' : 'inherit' },
                '&:hover fieldset': { borderColor: '#667eea' },
                '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
              },
              '& .MuiInputLabel-root': { color: darkMode ? '#b0b0c0' : 'inherit' },
              '& .MuiInputLabel-root.Mui-focused': { color: '#667eea' }
            }}
          />
          <TextField
            fullWidth
            label="Email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            margin="normal"
            disabled
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                backgroundColor: darkMode ? '#1a1a2e' : '#f5f5f5',
                '& input': { color: darkMode ? '#888' : 'inherit' }
              },
              '& .MuiInputLabel-root': { color: darkMode ? '#888' : 'inherit' }
            }}
          />
          <TextField
            fullWidth
            label="Phone Number"
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handleChange}
            margin="normal"
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                backgroundColor: darkMode ? '#2a2a3e' : 'white',
                color: darkMode ? 'white' : 'inherit',
                '& input': { color: darkMode ? 'white' : 'inherit' },
                '&:hover fieldset': { borderColor: '#667eea' },
                '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
              },
              '& .MuiInputLabel-root': { color: darkMode ? '#b0b0c0' : 'inherit' },
              '& .MuiInputLabel-root.Mui-focused': { color: '#667eea' }
            }}
          />
          <TextField
            fullWidth
            label="Bio"
            name="bio"
            value={formData.bio}
            onChange={handleChange}
            margin="normal"
            multiline
            rows={4}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                backgroundColor: darkMode ? '#2a2a3e' : 'white',
                color: darkMode ? 'white' : 'inherit',
                '& textarea': { color: darkMode ? 'white' : 'inherit' },
                '&:hover fieldset': { borderColor: '#667eea' },
                '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
              },
              '& .MuiInputLabel-root': { color: darkMode ? '#b0b0c0' : 'inherit' },
              '& .MuiInputLabel-root.Mui-focused': { color: '#667eea' }
            }}
          />
          <Button 
            type="submit" 
            variant="contained" 
            size="large" 
            sx={{ 
              mt: 3,
              borderRadius: 2,
              px: 5,
              py: 1.5,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              fontWeight: 600,
              fontSize: '1.05rem',
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                boxShadow: '0 6px 20px rgba(102, 126, 234, 0.5)',
                transform: 'translateY(-2px)'
              }
            }}
          >
            💾 Save Changes
          </Button>
        </form>

        <Divider sx={{ my: 5 }} />

        <Box sx={{
          background: darkMode 
            ? 'linear-gradient(135deg, #2a2a3e 0%, #3a3a4e 100%)' 
            : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
          p: 3,
          borderRadius: 3,
          mb: 3
        }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h5" sx={{ fontWeight: 700, color: darkMode ? 'white' : 'inherit' }}>🏫 College Memberships</Typography>
            {!hasApprovedMembership && !user.collegeId && (
              <Button 
                variant="contained" 
                onClick={() => setMembershipDialogOpen(true)}
                sx={{
                  borderRadius: 2,
                  px: 3,
                  py: 1,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  fontWeight: 600,
                  '&:hover': {
                    background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                  }
                }}
              >
                + Request Access
              </Button>
            )}
          </Box>
          {(hasApprovedMembership || user.collegeId) && (
            <Alert severity="info" sx={{ mt: 2 }}>
              You are already a member of a college. Students and teachers can only belong to one college.
            </Alert>
          )}
        </Box>

        {user.collegeId && (
          <Alert severity="success" sx={{ mb: 3, borderRadius: 2 }}>
            College assigned by admin: <strong>{user.collegeDisplayName || user.collegeId}</strong> (Role: {user.role})
          </Alert>
        )}

        {memberships.length === 0 && !user.collegeId && (
          <Alert severity="info">No membership requests yet.</Alert>
        )}

        <Grid container spacing={3} mt={1}>
          {memberships.map((membership) => (
            <Grid item xs={12} md={6} key={membership.id}>
              <Paper sx={{ 
                p: 3,
                borderRadius: 3,
                background: darkMode ? '#2a2a3e' : 'white',
                border: '2px solid',
                borderColor: membership.status === 'APPROVED' ? '#43e97b' : membership.status === 'PENDING' ? '#ffa726' : '#e0e0e0',
                transition: 'all 0.3s ease',
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: '0 8px 25px rgba(0,0,0,0.1)'
                }
              }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: darkMode ? 'white' : 'inherit' }}>
                  College ID: {membership.collegeId}
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 2, color: darkMode ? '#b0b0c0' : 'textSecondary' }}>
                  Role: {membership.role}
                </Typography>
                <Chip
                  label={membership.status}
                  sx={{
                    background: membership.status === 'APPROVED'
                      ? 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
                      : membership.status === 'PENDING'
                      ? 'linear-gradient(135deg, #ffa726 0%, #fb8c00 100%)'
                      : '#e0e0e0',
                    color: membership.status === 'REJECTED' ? '#666' : 'white',
                    fontWeight: 700
                  }}
                />
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Badges Section */}
      <Paper elevation={8} sx={{ 
        p: 4, 
        mt: 3,
        borderRadius: 4,
        background: darkMode ? '#1e1e2f' : 'white',
        boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)'
      }}>
        <BadgeDisplay />
      </Paper>
      </Container>

      <Dialog 
        open={membershipDialogOpen} 
        onClose={() => !membershipLoading && setMembershipDialogOpen(false)} 
        fullWidth 
        maxWidth="sm"
        TransitionComponent={Transition}
        PaperProps={{
          sx: {
            borderRadius: 4,
            overflow: 'hidden',
            backgroundColor: darkMode ? '#1e1e2f' : 'white'
          }
        }}
      >
        <Box sx={{
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          p: 3,
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          gap: 2
        }}>
          <School sx={{ fontSize: 32 }} />
          <Typography variant="h5" sx={{ fontWeight: 800 }}>Request College Access</Typography>
        </Box>
        
        <DialogContent sx={{ p: 4 }}>
          <Stack spacing={3} mt={1}>
            <CollegeSelector 
              value={selectedCollege} 
              onChange={setSelectedCollege} 
              helperText="Search and select your college" 
              disabled={membershipLoading}
            />
            
            <TextField
              label="Department"
              name="department"
              placeholder="e.g. Computer Science"
              variant="outlined"
              value={membershipForm.department}
              onChange={handleMembershipFieldChange}
              required
              disabled={membershipLoading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Business sx={{ color: '#667eea' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  backgroundColor: darkMode ? '#2a2a3e' : 'white',
                  color: darkMode ? 'white' : 'inherit',
                  '& input': { color: darkMode ? 'white' : 'inherit' }
                },
                '& .MuiInputLabel-root': { color: darkMode ? '#b0b0c0' : 'inherit' }
              }}
            />
            
            <TextField 
              label="Accademic Year" 
              name="year" 
              placeholder="e.g. 2023-24 or 3rd Year"
              variant="outlined"
              value={membershipForm.year} 
              onChange={handleMembershipFieldChange} 
              required
              disabled={membershipLoading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <DateRange sx={{ color: '#667eea' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  backgroundColor: darkMode ? '#2a2a3e' : 'white',
                  color: darkMode ? 'white' : 'inherit',
                  '& input': { color: darkMode ? 'white' : 'inherit' }
                },
                '& .MuiInputLabel-root': { color: darkMode ? '#b0b0c0' : 'inherit' }
              }}
            />
            
            <TextField
              label="Roll Number / Student ID"
              name="rollNumber"
              variant="outlined"
              value={membershipForm.rollNumber}
              onChange={handleMembershipFieldChange}
              required
              disabled={membershipLoading}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Badge sx={{ color: '#667eea' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  backgroundColor: darkMode ? '#2a2a3e' : 'white',
                  color: darkMode ? 'white' : 'inherit',
                  '& input': { color: darkMode ? 'white' : 'inherit' }
                },
                '& .MuiInputLabel-root': { color: darkMode ? '#b0b0c0' : 'inherit' }
              }}
            />
          </Stack>
        </DialogContent>
        
        <DialogActions sx={{ p: 4, pt: 0 }}>
          <Button 
            onClick={() => setMembershipDialogOpen(false)} 
            disabled={membershipLoading}
            sx={{ 
              fontWeight: 600, 
              color: darkMode ? '#b0b0c0' : 'text.secondary' 
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={submitMembershipRequest} 
            variant="contained"
            disabled={membershipLoading}
            startIcon={membershipLoading ? <CircularProgress size={20} color="inherit" /> : <Send />}
            sx={{
              borderRadius: 2,
              px: 4,
              py: 1,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              fontWeight: 700,
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
              }
            }}
          >
            {membershipLoading ? 'Submitting...' : 'Submit Request'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Profile;
