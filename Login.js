import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useGoogleLogin } from '@react-oauth/google';
import { Container, Box, TextField, Button, Typography, Paper, Alert, Fade, Zoom } from '@mui/material';
import { Google as GoogleIcon, School, AutoStories, EmojiEvents } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import axios from 'axios';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login, googleLogin } = useAuth();
  const { darkMode } = useThemeMode();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    const result = await login(email, password);
    
    if (result.success) {
      // Redirect admin to admin dashboard, others to regular dashboard
      const isAdmin = result.user?.role === 'ADMIN' || result.user?.role === 'ROLE_ADMIN' || (typeof result.user?.role === 'string' && result.user.role.toUpperCase() === 'ADMIN');
      if (isAdmin) {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } else {
      setError(result.error);
    }
  };

  const handleGoogleLogin = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const userInfo = await axios.get(
          'https://www.googleapis.com/oauth2/v3/userinfo',
          { headers: { Authorization: `Bearer ${tokenResponse.access_token}` } }
        );
        
        const result = await googleLogin({
          googleId: userInfo.data.sub,
          email: userInfo.data.email,
          name: userInfo.data.name,
          picture: userInfo.data.picture,
        });
        
        if (result.success) {
          // Redirect admin to admin dashboard, others to regular dashboard
          const isAdmin = result.user?.role === 'ADMIN' || result.user?.role === 'ROLE_ADMIN' || (typeof result.user?.role === 'string' && result.user.role.toUpperCase() === 'ADMIN');
          if (isAdmin) {
            navigate('/admin/dashboard');
          } else {
            navigate('/dashboard');
          }
        } else {
          setError(result.error);
        }
      } catch (err) {
        setError('Google login failed');
      }
    },
    onError: () => setError('Google login failed'),
  });

  return (
    <Box sx={{
      minHeight: '100vh',
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)',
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
    <Container maxWidth="sm">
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
              <School sx={{ fontSize: 60, color: '#667eea', mb: 2 }} />
              <Typography variant="h3" sx={{
                fontWeight: 800,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                backgroundClip: 'text',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                mb: 1
              }}>
                E-Learning Platform
              </Typography>
              <Typography variant="h5" sx={{ color: '#666', fontWeight: 300 }}>
                Welcome Back!
              </Typography>
            </Box>
          </Zoom>
          
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              margin="normal"
              required
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  '&:hover fieldset': { borderColor: '#667eea' },
                  '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
                }
              }}
            />
            <TextField
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              margin="normal"
              required
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  '&:hover fieldset': { borderColor: '#667eea' },
                  '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
                }
              }}
            />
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
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                boxShadow: '0 4px 15px 0 rgba(102, 126, 234, 0.4)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                  boxShadow: '0 6px 20px 0 rgba(102, 126, 234, 0.6)',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              Login
            </Button>
          </form>
          
          <Button
            fullWidth
            variant="outlined"
            startIcon={<GoogleIcon />}
            onClick={handleGoogleLogin}
            sx={{ 
              mb: 3,
              py: 1.5,
              borderRadius: 2,
              borderWidth: 2,
              borderColor: '#db4437',
              color: '#db4437',
              fontWeight: 600,
              transition: 'all 0.3s ease',
              '&:hover': {
                borderWidth: 2,
                borderColor: '#db4437',
                backgroundColor: 'rgba(219, 68, 55, 0.1)',
                transform: 'translateY(-2px)'
              }
            }}
          >
            Sign in with Google
          </Button>
          
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2" color="textSecondary">
              Don't have an account?{' '}
              <Link to="/register" style={{ 
                color: '#667eea', 
                textDecoration: 'none',
                fontWeight: 600,
                borderBottom: '2px solid transparent',
                transition: 'border-bottom 0.3s'
              }}>
                Register here
              </Link>
            </Typography>
          </Box>
        </Paper>
      </Fade>
    </Container>
    </Box>
  );
};

export default Login;
