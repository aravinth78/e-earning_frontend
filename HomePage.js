import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  CardMedia,
  AppBar,
  Toolbar,
  IconButton,
  Chip,
  Stack,
  useTheme,
  useMediaQuery,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Divider,
  Avatar,
  Paper,
  Fade,
  Grow,
} from '@mui/material';
import {
  Menu as MenuIcon,
  School as SchoolIcon,
  PlayCircleOutline as PlayIcon,
  Assignment as AssignmentIcon,
  Quiz as QuizIcon,
  EmojiEvents as CertificateIcon,
  VideoCall as LiveIcon,
  Code as CodeIcon,
  ArrowForward as ArrowIcon,
  CheckCircle as CheckIcon,
  Close as CloseIcon,
  AutoStories as BookIcon,
} from '@mui/icons-material';
import { publicAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';

const HomePage = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user } = useAuth();

  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    fetchPublicData();
    // Set animation flag after initial mount
    const timer = setTimeout(() => setHasAnimated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  const fetchPublicData = async (attempt = 1) => {
    const MAX_ATTEMPTS = 3;
    const RETRY_DELAY_MS = 3000;
    try {
      const [coursesRes, statsRes] = await Promise.all([
        publicAPI.getFeaturedCourses(),
        publicAPI.getPlatformStats(),
      ]);
      setCourses(coursesRes.data || []);
      setStats(statsRes.data || {});
    } catch (error) {
      // Silently handle network errors (e.g. backend still starting up)
      if (attempt < MAX_ATTEMPTS) {
        setTimeout(() => fetchPublicData(attempt + 1), RETRY_DELAY_MS);
      }
      // Don't re-throw — keeps the React dev overlay from showing this as uncaught
    }
  };

  const features = [
    {
      icon: <PlayIcon sx={{ fontSize: 40 }} />,
      title: 'Video Lessons',
      description: 'High-quality video content from expert instructors with progress tracking.',
    },
    {
      icon: <AssignmentIcon sx={{ fontSize: 40 }} />,
      title: 'Assignments',
      description: 'Hands-on assignments with automated grading and detailed feedback.',
    },
    {
      icon: <QuizIcon sx={{ fontSize: 40 }} />,
      title: 'Interactive Quizzes',
      description: 'Test your knowledge with timed quizzes and instant results.',
    },
    {
      icon: <CodeIcon sx={{ fontSize: 40 }} />,
      title: 'Code Editor',
      description: 'Built-in code editor supporting multiple languages with live execution.',
    },
    {
      icon: <CertificateIcon sx={{ fontSize: 40 }} />,
      title: 'Certificates',
      description: 'Earn certificates upon course completion to showcase your skills.',
    },
    {
      icon: <LiveIcon sx={{ fontSize: 40 }} />,
      title: 'Live Sessions',
      description: 'Join live classes and interact with instructors in real-time.',
    },
  ];

  const NavBar = () => (
    <AppBar
      position="fixed"
      elevation={0}
      sx={{
        background: theme.palette.mode === 'dark'
          ? 'rgba(18, 18, 18, 0.95)'
          : 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="lg">
        <Toolbar sx={{ justifyContent: 'space-between', py: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 45,
                height: 45,
                borderRadius: 2,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
              }}
            >
              <BookIcon sx={{ fontSize: 28, color: 'white' }} />
            </Box>
            <Box>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  letterSpacing: '-0.5px',
                  lineHeight: 1.1,
                }}
              >
                E-Learning
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  color: 'text.secondary',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  fontSize: '0.65rem',
                }}
              >
                Platform
              </Typography>
            </Box>
          </Box>

          {isMobile ? (
            <IconButton onClick={() => setMobileMenuOpen(true)} sx={{ color: 'text.primary' }}>
              <MenuIcon />
            </IconButton>
          ) : (
            <Stack direction="row" spacing={3} alignItems="center">
              <Button color="inherit" sx={{ color: 'text.secondary', fontWeight: 500 }} onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>
                Features
              </Button>
              <Button color="inherit" sx={{ color: 'text.secondary', fontWeight: 500 }} onClick={() => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' })}>
                Courses
              </Button>
              <Button color="inherit" sx={{ color: 'text.secondary', fontWeight: 500 }} onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}>
                About
              </Button>
              {user ? (
                <Button
                  variant="contained"
                  onClick={() => navigate('/dashboard')}
                  sx={{
                    borderRadius: 2,
                    px: 3,
                    textTransform: 'none',
                    fontWeight: 600,
                  }}
                >
                  Go to Dashboard
                </Button>
              ) : (
                <>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/login')}
                    sx={{
                      borderRadius: 2,
                      px: 3,
                      textTransform: 'none',
                      fontWeight: 600,
                    }}
                  >
                    Login
                  </Button>
                  <Button
                    variant="contained"
                    onClick={() => navigate('/register')}
                    sx={{
                      borderRadius: 2,
                      px: 3,
                      textTransform: 'none',
                      fontWeight: 600,
                    }}
                  >
                    Get Started
                  </Button>
                </>
              )}
            </Stack>
          )}
        </Toolbar>
      </Container>
    </AppBar>
  );

  const MobileMenu = () => (
    <Drawer
      anchor="right"
      open={mobileMenuOpen}
      onClose={() => setMobileMenuOpen(false)}
      PaperProps={{ sx: { width: 280 } }}
    >
      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>Menu</Typography>
          <IconButton onClick={() => setMobileMenuOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Divider sx={{ mb: 2 }} />
        <List>
          <ListItem button onClick={() => { setMobileMenuOpen(false); document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <ListItemText primary="Features" />
          </ListItem>
          <ListItem button onClick={() => { setMobileMenuOpen(false); document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <ListItemText primary="Courses" />
          </ListItem>
          <ListItem button onClick={() => { setMobileMenuOpen(false); document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <ListItemText primary="About" />
          </ListItem>
        </List>
        <Divider sx={{ my: 2 }} />
        {user ? (
          <Button
            fullWidth
            variant="contained"
            onClick={() => navigate('/dashboard')}
            sx={{ borderRadius: 2 }}
          >
            Go to Dashboard
          </Button>
        ) : (
          <Stack spacing={2}>
            <Button
              fullWidth
              variant="outlined"
              onClick={() => navigate('/login')}
              sx={{ borderRadius: 2 }}
            >
              Login
            </Button>
            <Button
              fullWidth
              variant="contained"
              onClick={() => navigate('/register')}
              sx={{ borderRadius: 2 }}
            >
              Get Started
            </Button>
          </Stack>
        )}
      </Box>
    </Drawer>
  );

  const HeroSection = () => (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        position: 'relative',
        overflow: 'hidden',
        pt: 8,
      }}
    >
      {/* Background Pattern */}
      <Box
        sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          opacity: 0.1,
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }}
      />

      <Container maxWidth="lg">
        <Grid container spacing={6} alignItems="center">
          <Grid item xs={12} md={6}>
            <Fade in timeout={1000} appear={!hasAnimated}>
              <Box>
                <Chip
                  label="🎓 Start Learning Today"
                  sx={{
                    mb: 3,
                    bgcolor: 'rgba(255,255,255,0.2)',
                    color: 'white',
                    fontWeight: 600,
                    fontSize: '0.9rem',
                    py: 2.5,
                  }}
                />
                <Typography
                  variant="h2"
                  sx={{
                    fontWeight: 800,
                    color: 'white',
                    mb: 3,
                    fontSize: { xs: '2.5rem', md: '3.5rem' },
                    lineHeight: 1.2,
                  }}
                >
                  Unlock Your Potential with{' '}
                  <Box
                    component="span"
                    sx={{
                      color: '#ffd700',
                      textShadow: '0 0 30px rgba(255, 215, 0, 0.5)',
                    }}
                  >
                    E-Learning Platform
                  </Box>
                </Typography>
                <Typography
                  variant="h6"
                  sx={{
                    color: 'rgba(255,255,255,0.9)',
                    mb: 4,
                    fontWeight: 400,
                    lineHeight: 1.8,
                  }}
                >
                  Discover world-class courses, interactive assignments, live coding sessions,
                  and certificates to advance your career. Join thousands of learners today!
                </Typography>

                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 4 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={() => user ? navigate('/dashboard') : navigate('/register')}
                    sx={{
                      bgcolor: 'white',
                      color: 'primary.main',
                      px: 4,
                      py: 1.5,
                      borderRadius: 3,
                      fontWeight: 700,
                      textTransform: 'none',
                      fontSize: '1.1rem',
                      '&:hover': {
                        bgcolor: 'rgba(255,255,255,0.9)',
                      },
                    }}
                    endIcon={<ArrowIcon />}
                  >
                    {user ? 'Continue Learning' : 'Start Learning Free'}
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={() => document.getElementById('courses')?.scrollIntoView({ behavior: 'smooth' })}
                    sx={{
                      borderColor: 'white',
                      color: 'white',
                      px: 4,
                      py: 1.5,
                      borderRadius: 3,
                      fontWeight: 600,
                      textTransform: 'none',
                      fontSize: '1.1rem',
                      '&:hover': {
                        borderColor: 'white',
                        bgcolor: 'rgba(255,255,255,0.1)',
                      },
                    }}
                  >
                    Browse Courses
                  </Button>
                </Stack>

                {/* Stats */}
                <Stack direction="row" spacing={4}>
                  <Box>
                    <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                      {stats.totalCourses || '50+'}
                    </Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Courses
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                      {stats.totalStudents || '1000+'}
                    </Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Students
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                      {stats.satisfaction || '98%'}
                    </Typography>
                    <Typography sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      Satisfaction
                    </Typography>
                  </Box>
                </Stack>
              </Box>
            </Fade>
          </Grid>

          <Grid item xs={12} md={6}>
            <Grow in timeout={1500} appear={!hasAnimated}>
              <Box
                sx={{
                  display: { xs: 'none', md: 'flex' },
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <Box
                  sx={{
                    width: 400,
                    height: 400,
                    borderRadius: '50%',
                    bgcolor: 'rgba(255,255,255,0.1)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  <SchoolIcon sx={{ fontSize: 200, color: 'rgba(255,255,255,0.9)' }} />
                  {/* Floating Elements */}
                  <Paper sx={{ position: 'absolute', top: 20, right: 20, p: 2, borderRadius: 3 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <PlayIcon color="primary" />
                      <Typography variant="body2" fontWeight={600}>Video Lessons</Typography>
                    </Stack>
                  </Paper>
                  <Paper sx={{ position: 'absolute', bottom: 40, left: 0, p: 2, borderRadius: 3 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <CertificateIcon sx={{ color: '#ffd700' }} />
                      <Typography variant="body2" fontWeight={600}>Earn Certificates</Typography>
                    </Stack>
                  </Paper>
                </Box>
              </Box>
            </Grow>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );

  const FeaturesSection = () => (
    <Box id="features" sx={{ py: 10, bgcolor: theme.palette.mode === 'dark' ? 'background.paper' : '#f8fafc' }}>
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Chip label="FEATURES" color="primary" sx={{ mb: 2, fontWeight: 600 }} />
          <Typography variant="h3" sx={{ fontWeight: 700, mb: 2, color: 'text.primary' }}>
            Everything You Need to Learn
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
            Our comprehensive platform provides all the tools you need for effective online learning.
          </Typography>
        </Box>

        <Grid container spacing={4}>
          {features.map((feature, index) => (
            <Grid item xs={12} sm={6} md={4} key={index}>
              <Grow in timeout={1000 + index * 200} appear={!hasAnimated}>
                <Card
                  elevation={0}
                  sx={{
                    height: '100%',
                    p: 3,
                    borderRadius: 4,
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: theme.palette.mode === 'dark'
                        ? '0 20px 40px rgba(0,0,0,0.4)'
                        : '0 20px 40px rgba(0,0,0,0.1)',
                      borderColor: 'primary.main',
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 70,
                      height: 70,
                      borderRadius: 3,
                      bgcolor: 'primary.main',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mb: 3,
                    }}
                  >
                    {feature.icon}
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, color: 'text.primary' }}>
                    {feature.title}
                  </Typography>
                  <Typography color="text.secondary">
                    {feature.description}
                  </Typography>
                </Card>
              </Grow>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );

  const CoursesSection = () => (
    <Box id="courses" sx={{ py: 10, bgcolor: 'background.default' }}>
      <Container maxWidth="lg">
        <Box sx={{ textAlign: 'center', mb: 8 }}>
          <Chip label="COURSES" color="primary" sx={{ mb: 2, fontWeight: 600 }} />
          <Typography variant="h3" sx={{ fontWeight: 700, mb: 2, color: 'text.primary' }}>
            Popular Courses
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ maxWidth: 600, mx: 'auto' }}>
            Explore our most popular courses taught by industry experts.
          </Typography>
        </Box>

        {courses.length > 0 ? (
          <Grid container spacing={4}>
            {courses.map((course, index) => (
              <Grid item xs={12} sm={6} md={4} key={course.id || index}>
                <Grow in timeout={1000 + index * 200} appear={!hasAnimated}>
                  <Card
                    sx={{
                      height: '100%',
                      borderRadius: 4,
                      overflow: 'hidden',
                      bgcolor: 'background.paper',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        transform: 'translateY(-8px)',
                        boxShadow: theme.palette.mode === 'dark'
                          ? '0 20px 40px rgba(0,0,0,0.5)'
                          : '0 20px 40px rgba(0,0,0,0.15)',
                      },
                    }}
                  >
                    <CardMedia
                      component="img"
                      height="180"
                      image={course.thumbnail || course.bannerImage || `https://source.unsplash.com/random/400x200?education,${index}`}
                      alt={course.title}
                      sx={{ objectFit: 'cover' }}
                    />
                    <CardContent sx={{ p: 3 }}>
                      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                        <Chip
                          label={course.category || 'General'}
                          size="small"
                          color="primary"
                          variant="outlined"
                        />
                        {course.level && (
                          <Chip
                            label={course.level}
                            size="small"
                            sx={{ bgcolor: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.1)' : '#f0f0f0' }}
                          />
                        )}
                      </Stack>
                      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1, lineHeight: 1.3, color: 'text.primary' }}>
                        {course.title}
                      </Typography>
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                          mb: 2,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {course.description}
                      </Typography>
                      <Divider sx={{ my: 2 }} />
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 28, height: 28, bgcolor: 'primary.main', fontSize: '0.8rem' }}>
                            {course.creatorName?.charAt(0) || 'T'}
                          </Avatar>
                          <Typography variant="body2" color="text.secondary">
                            {course.creatorName || 'Instructor'}
                          </Typography>
                        </Box>
                        <Typography variant="h6" color="primary.main" sx={{ fontWeight: 700 }}>
                          {course.price ? `₹${course.price}` : 'Free'}
                        </Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                </Grow>
              </Grid>
            ))}
          </Grid>
        ) : (
          <Box sx={{ textAlign: 'center', py: 8 }}>
            <SchoolIcon sx={{ fontSize: 80, color: 'text.disabled', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              Courses are being prepared. Check back soon!
            </Typography>
          </Box>
        )}

        <Box sx={{ textAlign: 'center', mt: 6 }}>
          <Button
            variant="contained"
            size="large"
            onClick={() => user ? navigate('/courses') : navigate('/register')}
            sx={{
              px: 5,
              py: 1.5,
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '1.1rem',
            }}
            endIcon={<ArrowIcon />}
          >
            {user ? 'View All Courses' : 'Sign Up to Explore More'}
          </Button>
        </Box>
      </Container>
    </Box>
  );

  const AboutSection = () => (
    <Box id="about" sx={{ py: 10, bgcolor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Container maxWidth="lg">
        <Grid container spacing={6} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography variant="h3" sx={{ fontWeight: 700, mb: 3, color: 'white' }}>
              Why Choose E-Learning Platform?
            </Typography>
            <Typography variant="h6" sx={{ mb: 4, color: 'rgba(255,255,255,0.9)', lineHeight: 1.8 }}>
              We're committed to providing the best online learning experience with cutting-edge
              technology and expert instructors.
            </Typography>

            <Stack spacing={3}>
              {[
                'Expert instructors with industry experience',
                'Hands-on projects and assignments',
                'Interactive coding environment',
                'Community support and discussions',
                'Certificates recognized by employers',
                'Learn at your own pace',
              ].map((item, index) => (
                <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <CheckIcon sx={{ color: '#4ade80', fontSize: 28 }} />
                  <Typography sx={{ color: 'white', fontSize: '1.1rem' }}>
                    {item}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Grid>

          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', justifyContent: 'center', gap: 3, flexWrap: 'wrap' }}>
              <Paper sx={{ p: 4, borderRadius: 4, textAlign: 'center', minWidth: 200 }}>
                <Typography variant="h2" color="primary" sx={{ fontWeight: 700 }}>
                  {stats.totalCourses || '50+'}
                </Typography>
                <Typography variant="h6" color="text.secondary">
                  Courses Available
                </Typography>
              </Paper>
              <Paper sx={{ p: 4, borderRadius: 4, textAlign: 'center', minWidth: 200 }}>
                <Typography variant="h2" color="primary" sx={{ fontWeight: 700 }}>
                  {stats.totalStudents || '1K+'}
                </Typography>
                <Typography variant="h6" color="text.secondary">
                  Active Students
                </Typography>
              </Paper>
              <Paper sx={{ p: 4, borderRadius: 4, textAlign: 'center', minWidth: 200 }}>
                <Typography variant="h2" color="primary" sx={{ fontWeight: 700 }}>
                  {stats.totalInstructors || '50+'}
                </Typography>
                <Typography variant="h6" color="text.secondary">
                  Expert Instructors
                </Typography>
              </Paper>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );

  const CTASection = () => (
    <Box sx={{ py: 10, textAlign: 'center', bgcolor: theme.palette.mode === 'dark' ? 'background.paper' : '#f8fafc' }}>
      <Container maxWidth="md">
        <Typography variant="h3" sx={{ fontWeight: 700, mb: 3, color: 'text.primary' }}>
          Ready to Start Learning?
        </Typography>
        <Typography variant="h6" color="text.secondary" sx={{ mb: 4 }}>
          Join thousands of students who are already learning on our platform.
          Start your journey today!
        </Typography>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} justifyContent="center">
          <Button
            variant="contained"
            size="large"
            onClick={() => user ? navigate('/dashboard') : navigate('/register')}
            sx={{
              px: 5,
              py: 1.5,
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '1.1rem',
            }}
          >
            {user ? 'Continue Learning' : 'Get Started Free'}
          </Button>
          <Button
            variant="outlined"
            size="large"
            onClick={() => navigate('/login')}
            sx={{
              px: 5,
              py: 1.5,
              borderRadius: 3,
              textTransform: 'none',
              fontWeight: 600,
              fontSize: '1.1rem',
            }}
          >
            {user ? 'View Profile' : 'I Already Have an Account'}
          </Button>
        </Stack>
      </Container>
    </Box>
  );

  const Footer = () => (
    <Box sx={{ py: 6, bgcolor: theme.palette.mode === 'dark' ? '#0a0a0a' : '#1a1a2e', color: 'white' }}>
      <Container maxWidth="lg">
        <Grid container spacing={4}>
          <Grid item xs={12} md={4}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 40,
                  height: 40,
                  borderRadius: 2,
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                }}
              >
                <BookIcon sx={{ fontSize: 24, color: 'white' }} />
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
                  E-Learning
                </Typography>
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', letterSpacing: '1px', textTransform: 'uppercase', fontSize: '0.6rem' }}>
                  Platform
                </Typography>
              </Box>
            </Box>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
              Empowering learners worldwide with high-quality online education.
              Learn new skills, advance your career, and achieve your goals.
            </Typography>
          </Grid>

          <Grid item xs={12} md={2}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Platform
            </Typography>
            <Stack spacing={1}>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
                Courses
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
                Instructors
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
                Certificates
              </Typography>
            </Stack>
          </Grid>

          <Grid item xs={12} md={2}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Support
            </Typography>
            <Stack spacing={1}>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
                Help Center
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
                Contact Us
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
                FAQs
              </Typography>
            </Stack>
          </Grid>

          <Grid item xs={12} md={4}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
              Get Started Today
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
              Join our community of learners and start your educational journey.
            </Typography>
            <Button
              variant="contained"
              onClick={() => navigate('/register')}
              sx={{
                bgcolor: 'primary.main',
                borderRadius: 2,
                textTransform: 'none',
              }}
            >
              Sign Up Now
            </Button>
          </Grid>
        </Grid>

        <Divider sx={{ my: 4, borderColor: 'rgba(255,255,255,0.1)' }} />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
            © {new Date().getFullYear()} E-Learning Platform. All rights reserved.
          </Typography>
          <Stack direction="row" spacing={3}>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
              Privacy Policy
            </Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)', cursor: 'pointer', '&:hover': { color: 'white' } }}>
              Terms of Service
            </Typography>
          </Stack>
        </Box>
      </Container>
    </Box>
  );

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <NavBar />
      <MobileMenu />
      <HeroSection />
      <FeaturesSection />
      <CoursesSection />
      <AboutSection />
      <CTASection />
      <Footer />
    </Box>
  );
};

export default HomePage;
