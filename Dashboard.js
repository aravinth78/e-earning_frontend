import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Grid, Card, CardContent, CardMedia, Typography, Button, AppBar, Toolbar, Box, Chip, Alert, Stack, Skeleton, LinearProgress } from '@mui/material';
import { School, EmojiEvents, Logout, VideoCall, TrendingUp, LocalFireDepartment } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { enrollmentAPI, certificateAPI, collegeAPI, courseAPI, examSubmissionAPI, meetingAPI, examAPI } from '../utils/api';
import NotificationBell from '../components/NotificationBell';
import ExamCountdown from '../components/ExamCountdown';

const Dashboard = () => {
  const { user, logout, refreshUser } = useAuth();
  const { darkMode } = useThemeMode();
  const navigate = useNavigate();
  
  // Dashboard Guard: Redirect Admin to Admin Dashboard
  useEffect(() => {
    if (user) {
      const isAdmin = user.role === 'ADMIN' || user.role === 'ROLE_ADMIN' || (typeof user.role === 'string' && user.role.toUpperCase() === 'ADMIN');
      if (isAdmin) {
        navigate('/admin/dashboard');
      }
    }
  }, [user, navigate]);
  const [enrolledCourses, setEnrolledCourses] = useState([]);
  const [stats, setStats] = useState({ courses: 0, certificates: 0, progress: 0 });
  const [memberships, setMemberships] = useState([]);
  const [userCollegeName, setUserCollegeName] = useState('');
  const [upcomingExams, setUpcomingExams] = useState([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [streak, setStreak] = useState(0);

  const loadDashboardData = useCallback(async () => {
    // Guard: Don't load if user is not available (e.g., during logout)
    if (!user?.id) return;

    setIsLoading(true);
    try {
      const enrollmentsRes = await enrollmentAPI.getUserEnrollments(user.id);

      // Fetch course details for each enrollment
      const enrollmentsWithCourses = await Promise.all(
        enrollmentsRes.data.map(async (enrollment) => {
          try {
            const courseRes = await courseAPI.getCourseById(enrollment.courseId);
            return {
              ...enrollment,
              course: courseRes.data
            };
          } catch (error) {
            console.error(`Error fetching course ${enrollment.courseId}:`, error);
            return enrollment;
          }
        })
      );

      setEnrolledCourses(enrollmentsWithCourses);

      const certsRes = await certificateAPI.getUserCertificates(user.id);

      const avgProgress = enrollmentsRes.data.reduce((acc, e) => acc + e.progressPercentage, 0) /
        (enrollmentsRes.data.length || 1);

      setStats({
        courses: enrollmentsRes.data.length,
        certificates: certsRes.data.length,
        progress: Math.round(avgProgress),
      });

      // Fetch user's college memberships
      const membershipRes = await collegeAPI.getUserMemberships(user.id);
      let membershipsData = membershipRes.data || [];

      // If user has admin-assigned college, ONLY show that one (remove all others)
      if (user.collegeId && user.collegeDisplayName) {
        console.log('Admin assigned college detected, showing only:', user.collegeDisplayName);

        // Replace all memberships with the admin-assigned college
        membershipsData = [{
          id: 'admin-assigned',
          collegeId: user.collegeId,
          collegeName: user.collegeDisplayName,
          role: user.role,
          status: 'APPROVED',
          isAdminAssigned: true
        }];

        setMemberships(membershipsData);
      } else {
        // No admin-assigned college, fetch details for existing memberships
        const membershipsWithColleges = await Promise.all(
          membershipsData.map(async (membership) => {
            try {
              if (membership.collegeId) {
                console.log('Fetching college for membership:', membership.collegeId);

                // Try fetching with the original collegeId
                let collegeRes;
                try {
                  collegeRes = await collegeAPI.getCollegeById(membership.collegeId);
                } catch (firstError) {
                  // If that fails, try with lowercase version
                  console.log('First attempt failed, trying lowercase version');
                  collegeRes = await collegeAPI.getCollegeById(membership.collegeId.toLowerCase());
                }

                console.log('College fetched successfully:', collegeRes.data);
                return {
                  ...membership,
                  collegeName: collegeRes.data.name
                };
              }
              console.log('Membership has no collegeId:', membership);
              return membership;
            } catch (error) {
              console.error(`Error fetching college ${membership.collegeId}:`, error);
              console.error('Full error details:', error.response?.data);
              return {
                ...membership,
                collegeName: null // Explicitly set to null on error
              };
            }
          })
        );

        setMemberships(membershipsWithColleges);
      }

      // Fetch user's college name if they have a collegeId
      if (user.collegeId) {
        // First check if user already has collegeDisplayName
        if (user.collegeDisplayName) {
          setUserCollegeName(user.collegeDisplayName);
        } else {
          // Fall back to fetching from API
          try {
            const collegeRes = await collegeAPI.getCollegeById(user.collegeId);
            setUserCollegeName(collegeRes.data.name);
          } catch (error) {
            console.error('Error fetching user college:', error);
            setUserCollegeName('');
          }
        }
      } else {
        setUserCollegeName('');
      }

      // Load upcoming exams for enrolled courses
      try {
        console.log('Loading upcoming exams for student:', user.id);
        console.log('Enrolled courses:', user.enrolledCourses);
        console.log('Student college ID:', user.collegeId);

        const mySubmissions = await examSubmissionAPI.getSubmissionsByStudent(user.id);
        const submittedExamIds = mySubmissions.data.map(s => s.examId);
        console.log('Submitted exam IDs:', submittedExamIds);

        // Use new endpoint that filters by college and enrollment
        const examsResponse = await examAPI.getExamsForStudent(user.id);
        const allExams = examsResponse.data || [];
        console.log('All exams for student (college-filtered):', allExams);

        // Filter for upcoming, published exams that haven't been submitted
        const upcomingFilteredExams = allExams.filter(exam => {
          const isPublished = exam.isPublished === true;
          const hasSchedule = exam.scheduledAt && new Date(exam.scheduledAt) > new Date();
          const notSubmitted = !submittedExamIds.includes(exam.id);
          console.log(`Exam "${exam.title}" (${exam.id}): published=${isPublished}, scheduled=${hasSchedule}, scheduledAt=${exam.scheduledAt}, notSubmitted=${notSubmitted}, targetCollegeIds=${exam.targetCollegeIds}`);
          return isPublished && hasSchedule && notSubmitted;
        });

        console.log('Filtered upcoming exams:', upcomingFilteredExams);
        upcomingFilteredExams.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
        setUpcomingExams(upcomingFilteredExams.slice(0, 5));
      } catch (error) {
        console.error('Error loading exams:', error);
        setUpcomingExams([]);
      }

      // Load upcoming meetings (general meetings only - no courseId)
      try {
        const meetingsRes = await meetingAPI.getUpcomingMeetings();
        const upcoming = meetingsRes.data
          .filter(m => !m.courseId) // Only general meetings
          .slice(0, 5);
        setUpcomingMeetings(upcoming);
      } catch (error) {
        console.error('Error loading meetings:', error);
        setUpcomingMeetings([]);
      }

      // Compute streak from localStorage
      const today = new Date().toDateString();
      const savedStreak = JSON.parse(localStorage.getItem(`streak_${user.id}`) || '{"count":0,"lastDate":""}');
      if (savedStreak.lastDate === today) {
        setStreak(savedStreak.count);
      } else {
        const yesterday = new Date(Date.now() - 86400000).toDateString();
        const newCount = savedStreak.lastDate === yesterday ? savedStreak.count + 1 : 1;
        const newStreak = { count: newCount, lastDate: today };
        localStorage.setItem(`streak_${user.id}`, JSON.stringify(newStreak));
        setStreak(newCount);
      }
    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setIsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  useEffect(() => {
    // Refresh user profile to get latest updates from admin, then load dashboard
    const initDashboard = async () => {
      await refreshUser();
      loadDashboardData();
    };
    initDashboard();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Update college name directly when user object changes
    console.log('User college data changed:', {
      collegeId: user?.collegeId,
      collegeDisplayName: user?.collegeDisplayName,
      currentCollegeName: userCollegeName
    });

    if (user?.collegeDisplayName) {
      console.log('Setting college name from user.collegeDisplayName:', user.collegeDisplayName);
      setUserCollegeName(user.collegeDisplayName);
    } else if (user?.collegeId) {
      // Fetch college name if not in user object
      const fetchCollegeName = async () => {
        try {
          console.log('Fetching college name for ID:', user.collegeId);
          const collegeRes = await collegeAPI.getCollegeById(user.collegeId);
          console.log('Fetched college name:', collegeRes.data.name);
          setUserCollegeName(collegeRes.data.name);
        } catch (error) {
          console.error('Error fetching college name:', error);
        }
      };
      fetchCollegeName();
    } else {
      console.log('No college ID, clearing college name');
      setUserCollegeName('');
    }

    // Also reload memberships when college changes
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.collegeId, user?.collegeDisplayName]);

  // Auto-refresh exams every 30 seconds to catch teacher updates
  useEffect(() => {
    const refreshExams = async () => {
      try {
        console.log('[Auto-refresh] Checking for exam updates...');
        const mySubmissions = await examSubmissionAPI.getSubmissionsByStudent(user.id);
        const submittedExamIds = mySubmissions.data.map(s => s.examId);

        const examsResponse = await examAPI.getExamsForStudent(user.id);
        const allExams = examsResponse.data || [];

        const upcomingFilteredExams = allExams.filter(exam => {
          const isPublished = exam.isPublished === true;
          const hasSchedule = exam.scheduledAt && new Date(exam.scheduledAt) > new Date();
          const notSubmitted = !submittedExamIds.includes(exam.id);
          return isPublished && hasSchedule && notSubmitted;
        });

        upcomingFilteredExams.sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
        setUpcomingExams(upcomingFilteredExams.slice(0, 5));
        console.log('[Auto-refresh] Exams updated:', upcomingFilteredExams.length);
      } catch (error) {
        console.error('[Auto-refresh] Error updating exams:', error);
      }
    };

    // Refresh every 30 seconds
    const intervalId = setInterval(refreshExams, 30000);

    // Cleanup on unmount
    return () => clearInterval(intervalId);
  }, [user.id]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <>
      <Box sx={{
        background: darkMode
          ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
          : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 30px 30px'
      }}>
        <Container>
          <Typography variant="h3" sx={{
            fontWeight: 800,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            mb: 2
          }}>
            Welcome, {user.fullName}! 🎓
          </Typography>
          <Typography variant="h6" color="textSecondary">
            Continue your learning journey
          </Typography>
          {(user.collegeDisplayName || userCollegeName) && (
            <Box sx={{ mt: 3 }}>
              <Chip
                icon={<School />}
                label={user.collegeDisplayName || userCollegeName}
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '1rem',
                  py: 2.5,
                  px: 1
                }}
              />
            </Box>
          )}
        </Container>
      </Box>

      <Container sx={{ mt: 0, pb: 6 }}>

        {/* ── Skeleton stats while loading ── */}
        {isLoading && (
          <Grid container spacing={4} sx={{ mb: 5 }}>
            {[...Array(4)].map((_, i) => (
              <Grid item xs={12} md={3} key={`stat-skel-${i}`}>
                <Card sx={{ borderRadius: 4, p: 0.5, overflow: 'hidden' }}>
                  <Skeleton variant="rectangular" height={120} animation="wave" sx={{ bgcolor: 'rgba(102,126,234,0.08)' }} />
                </Card>
              </Grid>
            ))}
          </Grid>
        )}

        {/* ── Real stat cards ── */}
        {!isLoading && (
        <Grid container spacing={4} sx={{ mb: 5 }}>
          {/* Enrolled Courses */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(102, 126, 234, 0.4)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      {stats.courses}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Enrolled Courses
                    </Typography>
                  </Box>
                  <School sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Certificates */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{
              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
              color: 'white',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(240, 147, 251, 0.4)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      {stats.certificates}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Certificates
                    </Typography>
                  </Box>
                  <EmojiEvents sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* 🔥 Learning Streak */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{
              background: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
              color: 'white',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(247, 151, 30, 0.45)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      {streak}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Day Streak 🔥
                    </Typography>
                  </Box>
                  <LocalFireDepartment sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* 📈 Avg Progress — SVG Ring */}
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              color: 'white',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(79, 172, 254, 0.4)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      {stats.progress}%
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Avg Progress
                    </Typography>
                  </Box>
                  {/* SVG Circular Ring */}
                  <Box sx={{ position: 'relative', width: 64, height: 64, flexShrink: 0 }}>
                    <svg width="64" height="64" viewBox="0 0 64 64">
                      <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="6" />
                      <circle
                        cx="32" cy="32" r="26"
                        fill="none"
                        stroke="white"
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={`${2 * Math.PI * 26}`}
                        strokeDashoffset={`${2 * Math.PI * 26 * (1 - (stats.progress || 0) / 100)}`}
                        transform="rotate(-90 32 32)"
                        style={{ transition: 'stroke-dashoffset 1s ease' }}
                      />
                    </svg>
                    <TrendingUp sx={{
                      position: 'absolute', top: '50%', left: '50%',
                      transform: 'translate(-50%,-50%)',
                      fontSize: 22, color: 'white', opacity: 0.9
                    }} />
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
        )}

        {/* Upcoming Exams Section */}
        {upcomingExams.length > 0 && (
          <Card sx={{ borderRadius: 4, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', mb: 3, bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
            <Box sx={{
              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
              p: 3
            }}>
              <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                📝 Upcoming Exams
              </Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <Grid container spacing={2}>
                {upcomingExams.map((exam) => (
                  <Grid item xs={12} md={6} key={exam.id}>
                    <Card sx={{
                      p: 2,
                      borderRadius: 2,
                      border: '2px solid #f093fb',
                      bgcolor: darkMode ? '#2d2d44' : '#fff',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        boxShadow: '0 4px 12px rgba(240, 147, 251, 0.3)',
                        transform: 'translateY(-2px)'
                      }
                    }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: darkMode ? '#fff' : 'inherit' }}>
                        {exam.title}
                      </Typography>
                      <Stack direction="row" spacing={1} mb={1} flexWrap="wrap" alignItems="center">
                        <ExamCountdown scheduledAt={exam.scheduledAt} size="small" />
                        <Chip
                          label={`${new Date(exam.scheduledAt).toLocaleDateString()} at ${new Date(exam.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          size="small"
                          variant="outlined"
                        />
                        <Chip label={`${exam.durationMinutes} min`} size="small" />
                        <Chip label={`${exam.totalMarks} marks`} size="small" />
                      </Stack>
                      <Typography variant="body2" sx={{ mb: 2, color: darkMode ? '#aaa' : 'text.secondary' }}>
                        {exam.description}
                      </Typography>
                      <Button
                        variant="contained"
                        size="small"
                        fullWidth
                        onClick={() => navigate(`/exams/${exam.id}`)}
                        sx={{
                          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                          '&:hover': {
                            background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)'
                          }
                        }}
                      >
                        View Details
                      </Button>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        )}

        {/* Upcoming Meetings Section */}
        {upcomingMeetings.length > 0 && (
          <Card sx={{ borderRadius: 4, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', mb: 3, bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
            <Box sx={{
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              p: 3
            }}>
              <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                📅 Upcoming Meetings
              </Typography>
            </Box>
            <CardContent sx={{ p: 3 }}>
              <Grid container spacing={2}>
                {upcomingMeetings.map((meeting) => (
                  <Grid item xs={12} md={6} key={meeting.id}>
                    <Card sx={{
                      p: 2,
                      borderRadius: 2,
                      border: '2px solid #4facfe',
                      bgcolor: darkMode ? '#2d2d44' : '#fff',
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        boxShadow: '0 4px 12px rgba(79, 172, 254, 0.3)',
                        transform: 'translateY(-2px)'
                      }
                    }}>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: darkMode ? '#fff' : 'inherit' }}>
                        {meeting.title}
                      </Typography>
                      <Stack direction="row" spacing={1} mb={1} flexWrap="wrap">
                        <Chip
                          label={`${new Date(meeting.scheduledTime).toLocaleDateString()} at ${new Date(meeting.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`}
                          size="small"
                          color="primary"
                        />
                        <Chip label={`${meeting.durationMinutes} min`} size="small" />
                        <Chip label={meeting.targetRole || 'ALL'} size="small" color="secondary" />
                      </Stack>
                      <Typography variant="body2" sx={{ mb: 2, color: darkMode ? '#aaa' : 'text.secondary' }}>
                        {meeting.description}
                      </Typography>
                      {meeting.meetingLink && (
                        <Button
                          variant="contained"
                          size="small"
                          fullWidth
                          onClick={() => window.open(meeting.meetingLink, '_blank')}
                          sx={{
                            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)'
                            }
                          }}
                        >
                          Join Meeting
                        </Button>
                      )}
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </CardContent>
          </Card>
        )}

        <Grid container spacing={3} sx={{ mb: 4, mt: 2 }}>
          <Grid item xs={12}>
            <Card key={`college-${user?.collegeId}-${user?.collegeDisplayName}`} sx={{ borderRadius: 4, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.08)', bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
              <Box sx={{
                background: darkMode
                  ? 'linear-gradient(135deg, #2a2a3e 0%, #3a3a4e 100%)'
                  : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
                p: 3
              }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="h5" sx={{ fontWeight: 700, color: darkMode ? 'white' : 'inherit' }}>🏫 College Access</Typography>
                  {user.collegeId && (
                    <Box display="flex" gap={1} alignItems="center" flexWrap="wrap">
                      {(user.collegeDisplayName || userCollegeName) && (
                        <Chip
                          label={user.collegeDisplayName || userCollegeName}
                          sx={{
                            background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                            color: 'white',
                            fontWeight: 600,
                            px: 2,
                            py: 2.5
                          }}
                        />
                      )}
                      <Chip
                        label={`College ID: ${user.collegeId}`}
                        sx={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          color: 'white',
                          fontWeight: 600,
                          px: 2,
                          py: 2.5
                        }}
                      />
                    </Box>
                  )}
                </Box>
              </Box>
              <CardContent sx={{ p: 3 }}>
                {memberships.length === 0 && (
                  <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
                    No college memberships found. Request verification from the profile page if required.
                  </Alert>
                )}
                {memberships.map((membership) => (
                  <Box
                    key={membership.id}
                    display="flex"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{
                      mb: 2,
                      p: 2,
                      borderRadius: 2,
                      backgroundColor: darkMode ? '#2a2a3e' : '#f8f9fa',
                      transition: 'all 0.2s',
                      '&:hover': {
                        backgroundColor: darkMode ? '#3a3a4e' : '#e9ecef'
                      }
                    }}
                  >
                    <Box>
                      <Typography variant="body1" sx={{ fontWeight: 600, color: darkMode ? 'white' : 'inherit' }}>
                        {membership.collegeName || `College ID: ${membership.collegeId}`}
                      </Typography>
                      <Typography variant="body2" sx={{ color: darkMode ? '#b0b0c0' : 'textSecondary' }}>
                        Role: {membership.role} | Status: {membership.status}
                      </Typography>
                      {!membership.collegeName && membership.collegeId && (
                        <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.5 }}>
                          College details not found in database
                        </Typography>
                      )}
                    </Box>
                    <Chip
                      label={membership.status}
                      color={
                        membership.status === 'APPROVED'
                          ? 'success'
                          : membership.status === 'PENDING'
                            ? 'warning'
                            : 'default'
                      }
                      sx={{ fontWeight: 600 }}
                    />
                  </Box>
                ))}
                <Button
                  variant="outlined"
                  sx={{
                    mt: 2,
                    borderRadius: 2,
                    borderWidth: 2,
                    fontWeight: 600,
                    '&:hover': {
                      borderWidth: 2
                    }
                  }}
                  onClick={() => navigate('/profile')}
                >
                  Manage College Access
                </Button>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Box sx={{ mb: 3, mt: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, mb: 0, color: darkMode ? 'white' : 'inherit' }}>📚 My Courses</Typography>
        </Box>

        <Grid container spacing={3} sx={{ mb: 4 }}>
          {enrolledCourses.map((enrollment) => (
            <Grid item xs={12} md={6} key={enrollment.id}>
              <Card sx={{
                borderRadius: 3,
                transition: 'all 0.3s ease',
                border: '2px solid transparent',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                overflow: 'hidden',
                bgcolor: darkMode ? '#1e1e2f' : '#fff',
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: '0 8px 30px rgba(102, 126, 234, 0.2)',
                  borderColor: '#667eea'
                }
              }}>
                {enrollment.course?.thumbnailUrl ? (
                  <CardMedia
                    component="img"
                    height="200"
                    image={`http://localhost:8080${enrollment.course.thumbnailUrl}`}
                    alt={enrollment.course?.title || 'Course'}
                    sx={{ objectFit: 'cover' }}
                  />
                ) : (
                  <Box sx={{
                    height: 200,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Typography variant="h1" sx={{ color: 'white', fontWeight: 700, opacity: 0.3 }}>
                      {enrollment.course?.title?.charAt(0) || '📚'}
                    </Typography>
                  </Box>
                )}
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, mb: 1, color: darkMode ? 'white' : 'inherit' }}>
                    {enrollment.course?.title || `Course ID: ${enrollment.courseId}`}
                  </Typography>
                  {enrollment.course?.description && (
                    <Typography variant="body2" sx={{ mb: 2, height: 40, overflow: 'hidden', textOverflow: 'ellipsis', color: darkMode ? '#b0b0c0' : 'textSecondary' }}>
                      {enrollment.course.description.substring(0, 80)}...
                    </Typography>
                  )}
                  <Box sx={{ my: 2.5 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
                      <Typography variant="body2" sx={{ fontWeight: 500, color: darkMode ? '#b0b0c0' : 'textSecondary' }}>Progress</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: '#667eea', fontSize: '1rem' }}>
                        {enrollment.progressPercentage}%
                      </Typography>
                    </Box>
                    <Box sx={{
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: darkMode ? '#2a2a3e' : '#e0e0e0',
                      overflow: 'hidden',
                      boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                      <Box sx={{
                        height: '100%',
                        width: `${enrollment.progressPercentage}%`,
                        background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                        transition: 'width 0.3s ease',
                        boxShadow: '0 2px 8px rgba(102, 126, 234, 0.4)'
                      }} />
                    </Box>
                  </Box>
                  <Box display="flex" gap={1.5} mt={1}>
                    <Button
                      variant="contained"
                      fullWidth
                      onClick={() => navigate(`/courses/${enrollment.courseId}/play`)}
                      sx={{
                        borderRadius: 2,
                        py: 1.5,
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        fontWeight: 600,
                        fontSize: '0.95rem',
                        textTransform: 'none',
                        boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                          boxShadow: '0 6px 20px rgba(102, 126, 234, 0.4)',
                          transform: 'translateY(-2px)'
                        }
                      }}
                    >
                      Continue →
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => navigate(`/courses/${enrollment.courseId}/progress`)}
                      sx={{
                        borderRadius: 2,
                        py: 1.5,
                        px: 2,
                        fontWeight: 600,
                        fontSize: '0.85rem',
                        textTransform: 'none',
                        borderWidth: 2,
                        whiteSpace: 'nowrap',
                        '&:hover': { borderWidth: 2 }
                      }}
                    >
                      📊 Progress
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>

        {enrolledCourses.length === 0 && (
          <Box textAlign="center" py={10} sx={{
            background: darkMode
              ? 'linear-gradient(135deg, #2a2a3e 0%, #3a3a4e 100%)'
              : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
            borderRadius: 4,
            mt: 2,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
          }}>
            <Typography variant="h4" sx={{ mb: 2, fontWeight: 700, color: darkMode ? 'white' : 'inherit' }}>📖 No courses yet!</Typography>
            <Typography variant="body1" gutterBottom sx={{ mb: 4, fontSize: '1.1rem', color: darkMode ? '#b0b0c0' : 'textSecondary' }}>
              Start your learning journey by enrolling in a course.
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={() => navigate('/courses')}
              sx={{
                borderRadius: 3,
                px: 5,
                py: 2,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                fontWeight: 700,
                fontSize: '1.1rem',
                textTransform: 'none',
                boxShadow: '0 6px 20px rgba(102, 126, 234, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                  boxShadow: '0 8px 30px rgba(102, 126, 234, 0.5)',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              BROWSE COURSES
            </Button>
          </Box>
        )}
      </Container>
    </>
  );
};

export default Dashboard;
