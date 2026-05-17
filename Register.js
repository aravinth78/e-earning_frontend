import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Container,
  Box,
  TextField,
  Button,
  Typography,
  Paper,
  Alert,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  Divider,
  Stack,
  Fade,
  Zoom
} from '@mui/material';
import { School, PersonAdd } from '@mui/icons-material';
import CollegeSelector from '../components/CollegeSelector';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { collegeAPI } from '../utils/api';

const Register = () => {
  const { darkMode } = useThemeMode();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    fullName: '',
    role: 'STUDENT',
    adminCode: '',
  });
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [affiliationMode, setAffiliationMode] = useState('INDEPENDENT');
  const [selectedCollege, setSelectedCollege] = useState(null);
  const [membershipDetails, setMembershipDetails] = useState({
    department: '',
    year: '',
    rollNumber: '',
  });
  const navigate = useNavigate();
  const { register, refreshUser } = useAuth();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleMembershipFieldChange = (e) => {
    setMembershipDetails({ ...membershipDetails, [e.target.name]: e.target.value });
  };

  const isCollegeFlow = affiliationMode === 'COLLEGE';
  const membershipRole = formData.role === 'TEACHER' ? 'TEACHER' : 'STUDENT';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    // Validate admin code if role is ADMIN
    if (formData.role === 'ADMIN' && formData.adminCode !== 'ELEARN2025ADMIN') {
      setError('Invalid admin code. Please contact system administrator.');
      return;
    }

    if (isCollegeFlow && !selectedCollege) {
      setError('Please select your college for verification.');
      return;
    }
    
    const result = await register({
      ...formData,
      affiliationType: affiliationMode,
    });
    
    if (result.success) {
      try {
        if (isCollegeFlow && selectedCollege) {
          const registeredUser = result.user || JSON.parse(localStorage.getItem('user'));
          await collegeAPI.requestMembership(selectedCollege.id, {
            userId: registeredUser?.id,
            role: membershipRole,
            department: membershipDetails.department,
            year: membershipDetails.year,
            rollNumber: membershipDetails.rollNumber,
          });
          await refreshUser();
          setSuccessMessage('Registration successful! College verification submitted for approval.');
          setTimeout(() => navigate('/dashboard'), 800);
        } else {
          navigate('/dashboard');
        }
      } catch (membershipError) {
        console.error('Membership request failed', membershipError);
        setError('Registered but failed to submit college verification. Please retry from your profile.');
        navigate('/dashboard');
      }
    } else {
      setError(result.error);
    }
  };

  return (
    <Box sx={{
      minHeight: '100vh',
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 25%, #43e97b 50%, #38f9d7 75%, #667eea 100%)',
      backgroundSize: '400% 400%',
      animation: darkMode ? 'none' : 'gradient 15s ease infinite',
      display: 'flex',
      alignItems: 'center',
      py: 4,
      '@keyframes gradient': {
        '0%': { backgroundPosition: '0% 50%' },
        '50%': { backgroundPosition: '100% 50%' },
        '100%': { backgroundPosition: '0% 50%' }
      }
    }}>
    <Container maxWidth="md">
      <Fade in timeout={800}>
        <Paper elevation={24} sx={{ 
          p: 5, 
          borderRadius: 4,
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.37)'
        }}>
          <Zoom in timeout={1000}>
            <Box sx={{ textAlign: 'center', mb: 3 }}>
              <PersonAdd sx={{ fontSize: 60, color: '#4facfe', mb: 2 }} />
              <Typography variant="h3" sx={{
                fontWeight: 800,
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                mb: 1
              }}>
                Join E-Learning
              </Typography>
              <Typography variant="h6" sx={{ color: '#666', fontWeight: 300 }}>
                Start your learning journey today!
              </Typography>
            </Box>
          </Zoom>
          
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          {successMessage && <Alert severity="success" sx={{ mb: 2 }}>{successMessage}</Alert>}
          
          <form onSubmit={handleSubmit}>
            <Stack spacing={2}>
              <TextField
                fullWidth
                label="Full Name"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                required
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#4facfe' },
                    '&.Mui-focused fieldset': { borderColor: '#4facfe', borderWidth: 2 }
                  }
                }}
              />
              <TextField
                fullWidth
                label="Email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                required
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#4facfe' },
                    '&.Mui-focused fieldset': { borderColor: '#4facfe', borderWidth: 2 }
                  }
                }}
              />
              <TextField
                fullWidth
                label="Password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                required
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#4facfe' },
                    '&.Mui-focused fieldset': { borderColor: '#4facfe', borderWidth: 2 }
                  }
                }}
              />
              <FormControl fullWidth>
                <InputLabel>Role</InputLabel>
                <Select
                  name="role"
                  value={formData.role}
                  onChange={handleChange}
                  label="Role"
                  sx={{ borderRadius: 2 }}
                >
                  <MenuItem value="STUDENT">Student</MenuItem>
                  <MenuItem value="TEACHER">Teacher</MenuItem>
                  <MenuItem value="ADMIN">Administrator</MenuItem>
                </Select>
              </FormControl>

            {formData.role === 'ADMIN' && (
              <TextField
                fullWidth
                label="Admin Access Code"
                name="adminCode"
                type="password"
                value={formData.adminCode}
                onChange={handleChange}
                required
                helperText="Enter the admin access code to register as administrator"
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#f093fb' },
                    '&.Mui-focused fieldset': { borderColor: '#f093fb', borderWidth: 2 }
                  }
                }}
              />
            )}
            </Stack>

            <Box mt={3} p={2} sx={{ 
              background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
              borderRadius: 3
            }}>
              <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 700 }}>
                🏫 Affiliation
              </Typography>
              <RadioGroup
                row
                value={affiliationMode}
                onChange={(e) => setAffiliationMode(e.target.value)}
              >
                <FormControlLabel value="INDEPENDENT" control={<Radio />} label="Independent" />
                <FormControlLabel value="COLLEGE" control={<Radio />} label="College-affiliated" />
              </RadioGroup>
            </Box>

            {isCollegeFlow && (
              <Box mt={3} p={3} sx={{
                background: 'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
                borderRadius: 3
              }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 2 }}>
                  🎓 College Verification
                </Typography>
                <Stack spacing={2}>
                  <CollegeSelector
                    value={selectedCollege}
                    onChange={setSelectedCollege}
                    helperText="Search for your college/university"
                  />
                  <TextField
                    fullWidth
                    label="Department"
                    name="department"
                    value={membershipDetails.department}
                    onChange={handleMembershipFieldChange}
                    required
                    sx={{ bgcolor: darkMode ? '#2a2a3d' : 'white', borderRadius: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="Year"
                    name="year"
                    value={membershipDetails.year}
                    onChange={handleMembershipFieldChange}
                    required
                    sx={{ bgcolor: darkMode ? '#2a2a3d' : 'white', borderRadius: 2 }}
                  />
                  <TextField
                    fullWidth
                    label="College Roll Number / ID"
                    name="rollNumber"
                    value={membershipDetails.rollNumber}
                    onChange={handleMembershipFieldChange}
                    required
                    sx={{ bgcolor: darkMode ? '#2a2a3d' : 'white', borderRadius: 2 }}
                  />
                </Stack>
              </Box>
            )}
            <Button
              type="submit"
              fullWidth
              variant="contained"
              sx={{ 
                mt: 3, 
                mb: 2,
                py: 1.5,
                borderRadius: 2,
                fontSize: '1.1rem',
                fontWeight: 600,
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                boxShadow: '0 4px 15px 0 rgba(79, 172, 254, 0.4)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  background: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)',
                  boxShadow: '0 6px 20px 0 rgba(79, 172, 254, 0.6)',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              Create Account
            </Button>
          </form>
          
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2" color="textSecondary">
              Already have an account?{' '}
              <Link to="/login" style={{ 
                color: '#4facfe', 
                textDecoration: 'none',
                fontWeight: 600
              }}>
                Login here
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Fade>
    </Container>
    </Box>
  );
};

export default Register;
