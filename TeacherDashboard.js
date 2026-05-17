import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Grid, Card, CardContent, Typography, Button, List, ListItem, ListItemText, Chip, CircularProgress, Stack, Box, AppBar, Toolbar, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem, FormControl, InputLabel, Select, Alert, IconButton, Tooltip, RadioGroup, FormControlLabel, Radio } from '@mui/material';
import { School, Logout, EventAvailable, Add, Edit, Publish, Unpublished, People, Visibility } from '@mui/icons-material';
import { courseAPI, examAPI, collegeAPI, userAPI, meetingAPI, examSubmissionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import NotificationBell from '../components/NotificationBell';

const TeacherDashboard = () => {
  const { user, logout } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const navigate = useNavigate();
  const [myCourses, setMyCourses] = useState([]);
  const [myExams, setMyExams] = useState([]);
  const [membershipRequests, setMembershipRequests] = useState([]);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [upcomingMeetings, setUpcomingMeetings] = useState([]);
  const [pendingGradingCount, setPendingGradingCount] = useState(0);
  const [examsWithPendingGrading, setExamsWithPendingGrading] = useState([]);
  const [scheduleDialog, setScheduleDialog] = useState({ open: false, examId: '', examTitle: '' });
  const [scheduleData, setScheduleData] = useState({
    scheduledDate: '',
    scheduledTime: '',
    notifyStudents: true
  });
  const [courseSelectDialog, setCourseSelectDialog] = useState(false);
  const [selectedCourseForMonitor, setSelectedCourseForMonitor] = useState('');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const loadMembershipRequests = useCallback(async () => {
    // Guard: Don't load if user is not available (e.g., during logout)
    if (!user?.id || !user?.collegeId) return;

    setMembershipLoading(true);
    try {
      // Teachers only see STUDENT membership requests (not TEACHER requests)
      const response = await collegeAPI.listMemberships(user.collegeId, 'PENDING', 'STUDENT');
      const memberships = response.data || [];
      const uniqueUserIds = [...new Set(memberships.map((m) => m.userId))];
      const userDetails = await Promise.all(
        uniqueUserIds.map(async (id) => {
          try {
            const res = await userAPI.getUserById(id);
            return res.data;
          } catch (error) {
            console.error('Failed to load user', error);
            return null;
          }
        })
      );
      const userMap = new Map(userDetails.filter(Boolean).map((u) => [u.id, u]));
      setMembershipRequests(
        memberships.map((membership) => ({
          ...membership,
          user: userMap.get(membership.userId),
        }))
      );
    } catch (error) {
      console.error('Failed to load membership requests', error);
    } finally {
      setMembershipLoading(false);
    }
  }, [user?.collegeId, user?.id]);

  const loadTeacherData = useCallback(async () => {
    // Guard: Don't load if user is not available (e.g., during logout)
    if (!user?.id) return;

    const coursesRes = await courseAPI.getCoursesByCreator(user.id);
    setMyCourses(coursesRes.data || []);

    const examsRes = await examAPI.getExamsByCreator(user.id);
    setMyExams(examsRes.data || []);

    // Load upcoming meetings (general meetings only - not course-specific)
    try {
      const meetingsRes = await meetingAPI.getMeetingsByOrganizer(user.id);
      const upcoming = meetingsRes.data
        .filter(m => !m.courseId && new Date(m.scheduledTime) > new Date()) // Only general meetings
        .sort((a, b) => new Date(a.scheduledTime) - new Date(b.scheduledTime))
        .slice(0, 5);
      setUpcomingMeetings(upcoming);
    } catch (error) {
      console.error('Error loading meetings:', error);
    }

    // Load pending grading count
    try {
      let pendingCount = 0;
      const examsList = examsRes.data || [];
      const examsWithPending = [];

      // Use Promise.all for parallel loading
      const pendingPromises = examsList.map(async (exam) => {
        try {
          const submissionsRes = await examSubmissionAPI.getPendingGrading(exam.id);
          const count = submissionsRes.data?.length || 0;
          if (count > 0) {
            examsWithPending.push({ examId: exam.id, examTitle: exam.title, pendingCount: count });
          }
          return count;
        } catch (err) {
          console.log(`Could not load pending for exam ${exam.id}:`, err.message);
          return 0;
        }
      });

      const pendingCounts = await Promise.all(pendingPromises);
      pendingCount = pendingCounts.reduce((sum, count) => sum + count, 0);
      setPendingGradingCount(pendingCount);
      setExamsWithPendingGrading(examsWithPending);
    } catch (error) {
      console.error('Error loading pending grading:', error);
      setPendingGradingCount(0);
    }

    // Allow ALL teachers to see pending requests for their college
    if (user.collegeId) {
      await loadMembershipRequests();
    }
  }, [loadMembershipRequests, user.collegeId, user.id]);

  useEffect(() => {
    loadTeacherData();
  }, [loadTeacherData]);

  const handleApprove = async (membership) => {
    await collegeAPI.approveMembership(membership.collegeId, membership.id, user.id);
    await loadMembershipRequests();
  };

  const handleReject = async (membership) => {
    const reason = window.prompt('Optional reason for rejection');
    await collegeAPI.rejectMembership(membership.collegeId, membership.id, user.id, reason);
    await loadMembershipRequests();
  };

  const handleTogglePublishCourse = async (courseId, isCurrentlyPublished, e) => {
    e.stopPropagation();
    try {
      if (isCurrentlyPublished) {
        await courseAPI.updateCourse(courseId, { isPublished: false });
        setMyCourses(prev => prev.map(c => c.id === courseId ? { ...c, isPublished: false } : c));
        showSuccess('Course unpublished successfully!');
      } else {
        await courseAPI.publishCourse(courseId);
        setMyCourses(prev => prev.map(c => c.id === courseId ? { ...c, isPublished: true } : c));
        showSuccess('Course published successfully! Students can now see this course.');
      }
    } catch (error) {
      console.error('Failed to toggle publish status:', error);
      showError('Failed to update publish status: ' + error.message);
    }
  };

  const openScheduleDialog = (exam) => {
    setScheduleDialog({ open: true, examId: exam.id, examTitle: exam.title });
    setScheduleData({ scheduledDate: '', scheduledTime: '', notifyStudents: true });
  };

  const handleScheduleExam = async () => {
    if (!scheduleData.scheduledDate || !scheduleData.scheduledTime) {
      showWarning('Please select both date and time');
      return;
    }

    try {
      const scheduledDateTime = `${scheduleData.scheduledDate}T${scheduleData.scheduledTime}:00`;
      await examAPI.scheduleExam(scheduleDialog.examId, {
        scheduledDate: scheduledDateTime,
        notifyStudents: scheduleData.notifyStudents
      });

      showSuccess(`Exam "${scheduleDialog.examTitle}" scheduled successfully!`);
      setScheduleDialog({ open: false, examId: '', examTitle: '' });
      loadTeacherData();
    } catch (error) {
      showError('Failed to schedule exam: ' + error.message);
    }
  };

  return (
    <>
      <Box sx={{
        background: darkMode
          ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
          : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 30px 30px'
      }}>
        <Container>
          <Typography variant="h3" sx={{
            fontWeight: 800,
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>
            🏫 Teacher Dashboard
          </Typography>
          <Typography variant="h6" sx={{ color: '#666', mt: 2 }}>
            Manage your courses and students
          </Typography>
        </Container>
      </Box>

      <Container sx={{ mt: 0, pb: 6 }}>

        <Grid container spacing={4}>
          {/* Quick Actions Section */}
          <Grid item xs={12}>
            <Card sx={{
              borderRadius: 4,
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
              overflow: 'hidden'
            }}>
              <Box sx={{
                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                p: 2,
                color: 'white'
              }}>
                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                  ⚡ Quick Actions
                </Typography>
              </Box>
              <CardContent sx={{ p: 2 }}>
                <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/teacher/courses/create')}
                    sx={{
                      borderRadius: 2,
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      fontWeight: 600
                    }}
                  >
                    Create Course
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/exams/create')}
                    sx={{
                      borderRadius: 2,
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      fontWeight: 600
                    }}
                  >
                    Create Exam
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<EventAvailable />}
                    onClick={() => navigate('/meetings')}
                    sx={{
                      borderRadius: 2,
                      background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                      fontWeight: 600
                    }}
                  >
                    Schedule Meeting
                  </Button>
                  {myCourses.length > 0 && (
                    <Button
                      variant="contained"
                      startIcon={<People />}
                      onClick={() => {
                        setSelectedCourseForMonitor('');
                        setCourseSelectDialog(true);
                      }}
                      sx={{
                        borderRadius: 2,
                        background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                        fontWeight: 600
                      }}
                    >
                      Monitor Students
                    </Button>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          {/* Pending Grading Alert */}
          {pendingGradingCount > 0 && (
            <Grid item xs={12}>
              <Alert
                severity="warning"
                action={
                  <Button color="inherit" size="small" onClick={() => {
                    if (examsWithPendingGrading.length > 0) {
                      navigate(`/exams/${examsWithPendingGrading[0].examId}/submissions`);
                    }
                  }}>
                    View
                  </Button>
                }
                sx={{ borderRadius: 2, fontWeight: 600 }}
              >
                You have {pendingGradingCount} exam submission(s) pending manual grading
              </Alert>
            </Grid>
          )}

          {/* Upcoming Meetings */}
          {upcomingMeetings.length > 0 && (
            <Grid item xs={12}>
              <Card sx={{
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                overflow: 'hidden'
              }}>
                <Box sx={{
                  background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                  p: 3,
                  color: 'white'
                }}>
                  <Typography variant="h5" sx={{ fontWeight: 700 }}>
                    📅 Upcoming Meetings
                  </Typography>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <List>
                    {upcomingMeetings.map((meeting) => (
                      <ListItem
                        key={meeting.id}
                        sx={{
                          borderRadius: 2,
                          mb: 1,
                          bgcolor: '#f5f7fa',
                          '&:hover': { bgcolor: '#e9ecef' }
                        }}
                        secondaryAction={
                          <Stack direction="row" spacing={1}>
                            {meeting.meetingLink && (
                              <Button
                                size="small"
                                variant="contained"
                                onClick={() => window.open(meeting.meetingLink, '_blank')}
                                sx={{
                                  background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)'
                                }}
                              >
                                Join
                              </Button>
                            )}
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => navigate(`/meetings/${meeting.id}`)}
                            >
                              Details
                            </Button>
                          </Stack>
                        }
                      >
                        <ListItemText
                          primary={meeting.title}
                          secondary={`${new Date(meeting.scheduledTime).toLocaleString()} | ${meeting.durationMinutes} min | Target: ${meeting.targetRole || 'ALL'}`}
                        />
                      </ListItem>
                    ))}
                  </List>
                  <Button
                    variant="outlined"
                    fullWidth
                    sx={{ mt: 2 }}
                    onClick={() => navigate('/meetings/create')}
                  >
                    + Create New Meeting
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          )}

          <Grid item xs={12} md={6}>
            <Card sx={{
              borderRadius: 4,
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: '0 12px 40px rgba(0,0,0,0.15)'
              }
            }}>
              <Box sx={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                p: 3,
                color: 'white'
              }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  📚 My Courses ({myCourses.length})
                </Typography>
              </Box>
              <CardContent sx={{ p: 3 }}>
                <Button
                  variant="contained"
                  onClick={() => navigate('/teacher/courses/create')}
                  sx={{
                    mb: 3,
                    borderRadius: 2,
                    py: 1.2,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    fontWeight: 600,
                    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                      boxShadow: '0 6px 20px rgba(102, 126, 234, 0.5)'
                    }
                  }}
                >
                  + Create New Course
                </Button>
                <List>
                  {myCourses.slice(0, 5).map((course) => (
                    <ListItem
                      key={course.id}
                      button
                      onClick={() => navigate(`/courses/${course.id}`)}
                      sx={{
                        borderRadius: 2,
                        mb: 1,
                        border: '2px solid transparent',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          borderColor: '#667eea',
                          backgroundColor: 'rgba(102, 126, 234, 0.05)'
                        }
                      }}
                      secondaryAction={
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Tooltip title={course.isPublished ? 'Unpublish Course' : 'Publish Course'}>
                            <IconButton
                              size="small"
                              onClick={(e) => handleTogglePublishCourse(course.id, course.isPublished, e)}
                              sx={{
                                color: course.isPublished ? '#4caf50' : '#ff9800',
                                '&:hover': {
                                  backgroundColor: course.isPublished ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 152, 0, 0.1)'
                                }
                              }}
                            >
                              {course.isPublished ? <Publish /> : <Unpublished />}
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Monitor Students">
                            <IconButton
                              size="small"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/courses/${course.id}/students`);
                              }}
                              sx={{
                                background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                                color: 'white',
                                '&:hover': {
                                  background: 'linear-gradient(135deg, #38ef7d 0%, #11998e 100%)',
                                }
                              }}
                            >
                              <People />
                            </IconButton>
                          </Tooltip>

                        </Stack>
                      }
                    >
                      <ListItemText
                        primary={course.title}
                        secondary={`${course.enrolledCount || 0} students | ${course.isPublished ? '✅ Published' : '📝 Draft'}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12} md={6}>
            <Card sx={{
              borderRadius: 4,
              height: '100%',
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-5px)',
                boxShadow: '0 12px 40px rgba(0,0,0,0.15)'
              }
            }}>
              <Box sx={{
                background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                p: 3,
                color: 'white'
              }}>
                <Typography variant="h5" sx={{ fontWeight: 700 }}>
                  📋 My Exams ({myExams.length})
                </Typography>
              </Box>
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" spacing={2} mb={3} flexWrap="wrap" gap={1}>
                  <Button
                    variant="contained"
                    startIcon={<Add />}
                    onClick={() => navigate('/teacher/exams/create')}
                    sx={{
                      borderRadius: 2,
                      py: 1.2,
                      px: 3,
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      fontWeight: 600,
                      boxShadow: '0 4px 15px rgba(240, 147, 251, 0.3)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)',
                        boxShadow: '0 6px 20px rgba(240, 147, 251, 0.5)'
                      }
                    }}
                  >
                    Create Exam
                  </Button>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/exams')}
                    sx={{
                      borderRadius: 2,
                      py: 1.2,
                      px: 3,
                      borderWidth: 2,
                      borderColor: '#f093fb',
                      color: '#f093fb',
                      fontWeight: 600,
                      '&:hover': {
                        borderWidth: 2,
                        borderColor: '#f093fb',
                        backgroundColor: 'rgba(240, 147, 251, 0.1)'
                      }
                    }}
                  >
                    View All
                  </Button>
                </Stack>
                {myExams.length === 0 && (
                  <Typography color="textSecondary">No exams created yet.</Typography>
                )}
                <List>
                  {myExams.slice(0, 5).map((exam) => (
                    <ListItem key={exam.id} secondaryAction={
                      <Stack direction="row" spacing={1}>
                        <Button
                          size="small"
                          variant="contained"
                          onClick={() => navigate(`/exams/${exam.id}/submissions`)}
                          sx={{
                            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                            fontSize: '0.7rem'
                          }}
                        >
                          Submissions
                        </Button>
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<Edit />}
                          onClick={() => navigate(`/exams/${exam.id}/edit`)}
                          sx={{
                            borderColor: '#667eea',
                            color: '#667eea',
                            '&:hover': {
                              borderColor: '#667eea',
                              backgroundColor: 'rgba(102, 126, 234, 0.1)'
                            }
                          }}
                        >
                          Edit
                        </Button>
                        {exam.isPublished && (
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<EventAvailable />}
                            onClick={() => openScheduleDialog(exam)}
                          >
                            Schedule
                          </Button>
                        )}
                      </Stack>
                    }>
                      <ListItemText
                        primary={exam.title}
                        secondary={
                          <>
                            Fee: ₹{exam.fee} | {exam.isPublished ? 'Published' : 'Draft'}
                            {exam.scheduledDate && ` | Scheduled: ${new Date(exam.scheduledDate).toLocaleString()}`}
                          </>
                        }
                      />
                    </ListItem>
                  ))}
                </List>
              </CardContent>
            </Card>
          </Grid>

          <Grid item xs={12}>
            <Card sx={{
              borderRadius: 4,
              overflow: 'hidden'
            }}>
              <Box sx={{
                background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                p: 3
              }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>
                    🏫 College Membership Requests
                  </Typography>
                  <Chip
                    label={user.teacherType === 'COLLEGE_FACULTY' ? 'College Faculty' : 'Independent'}
                    sx={{
                      background: user.teacherType === 'COLLEGE_FACULTY'
                        ? 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
                        : '#fff',
                      color: user.teacherType === 'COLLEGE_FACULTY' ? 'white' : '#666',
                      fontWeight: 700
                    }}
                  />
                </Box>
              </Box>
              <CardContent sx={{ p: 3 }}>
                {!user.collegeId && (
                  <Typography color="textSecondary">
                    Join a college to start approving student and teacher requests.
                  </Typography>
                )}
                {user.collegeId && (
                  <>
                    {membershipLoading && <CircularProgress size={24} />}
                    {!membershipLoading && membershipRequests.length === 0 && (
                      <Typography color="textSecondary">No pending requests for your college.</Typography>
                    )}
                    {!membershipLoading && membershipRequests.length > 0 && (
                      <List>
                        {membershipRequests.map((membership) => (
                          <ListItem key={membership.id} alignItems="flex-start" secondaryAction={
                            <Stack direction="row" spacing={1}>
                              <Button size="small" variant="contained" onClick={() => handleApprove(membership)}>
                                Approve
                              </Button>
                              <Button size="small" variant="outlined" color="error" onClick={() => handleReject(membership)}>
                                Reject
                              </Button>
                            </Stack>
                          }>
                            <ListItemText
                              primary={membership.user?.fullName || membership.userId}
                              secondary={`Role: ${membership.role} | Department: ${membership.department || 'N/A'}`}
                            />
                          </ListItem>
                        ))}
                      </List>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </Container>

      {/* Schedule Exam Dialog */}
      <Dialog open={scheduleDialog.open} onClose={() => setScheduleDialog({ ...scheduleDialog, open: false })} maxWidth="sm" fullWidth>
        <DialogTitle>Schedule Exam: {scheduleDialog.examTitle}</DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 2 }}>
            <TextField
              label="Exam Date"
              type="date"
              value={scheduleData.scheduledDate}
              onChange={(e) => setScheduleData({ ...scheduleData, scheduledDate: e.target.value })}
              InputLabelProps={{ shrink: true }}
              fullWidth
              required
            />
            <TextField
              label="Exam Time"
              type="time"
              value={scheduleData.scheduledTime}
              onChange={(e) => setScheduleData({ ...scheduleData, scheduledTime: e.target.value })}
              InputLabelProps={{ shrink: true }}
              fullWidth
              required
            />
            <FormControl fullWidth>
              <InputLabel>Notify Students</InputLabel>
              <Select
                value={scheduleData.notifyStudents}
                onChange={(e) => setScheduleData({ ...scheduleData, notifyStudents: e.target.value })}
                label="Notify Students"
              >
                <MenuItem value={true}>Yes, send notifications</MenuItem>
                <MenuItem value={false}>No, don't notify</MenuItem>
              </Select>
            </FormControl>
            <Typography variant="body2" color="textSecondary">
              Students will receive a notification about the scheduled exam date and time.
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setScheduleDialog({ ...scheduleDialog, open: false })}>Cancel</Button>
          <Button onClick={handleScheduleExam} variant="contained" color="primary">
            Schedule Exam
          </Button>
        </DialogActions>
      </Dialog>

      {/* Course Selection Dialog for Monitor Students */}
      <Dialog
        open={courseSelectDialog}
        onClose={() => setCourseSelectDialog(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{
          background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
          color: 'white',
          fontWeight: 700
        }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <People />
            <span>Select Course to Monitor Students</span>
          </Stack>
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            Choose a course to view and monitor enrolled students:
          </Typography>
          <FormControl component="fieldset" fullWidth>
            <RadioGroup
              value={selectedCourseForMonitor}
              onChange={(e) => setSelectedCourseForMonitor(e.target.value)}
            >
              {myCourses.map((course) => (
                <FormControlLabel
                  key={course.id}
                  value={course.id}
                  control={<Radio sx={{ color: '#11998e', '&.Mui-checked': { color: '#11998e' } }} />}
                  label={
                    <Box sx={{ py: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                        {course.title}
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        {course.enrolledCount || 0} students enrolled | {course.isPublished ? '✅ Published' : '📝 Draft'}
                      </Typography>
                    </Box>
                  }
                  sx={{
                    border: '1px solid',
                    borderColor: selectedCourseForMonitor === course.id ? '#11998e' : '#e0e0e0',
                    borderRadius: 2,
                    mb: 1,
                    mx: 0,
                    px: 2,
                    transition: 'all 0.2s ease',
                    backgroundColor: selectedCourseForMonitor === course.id ? 'rgba(17, 153, 142, 0.05)' : 'transparent',
                    '&:hover': {
                      borderColor: '#11998e',
                      backgroundColor: 'rgba(17, 153, 142, 0.03)'
                    }
                  }}
                />
              ))}
            </RadioGroup>
          </FormControl>
          {myCourses.length === 0 && (
            <Alert severity="info" sx={{ mt: 2 }}>
              You don't have any courses yet. Create a course first to monitor students.
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setCourseSelectDialog(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              if (selectedCourseForMonitor) {
                navigate(`/courses/${selectedCourseForMonitor}/students`);
                setCourseSelectDialog(false);
              }
            }}
            variant="contained"
            disabled={!selectedCourseForMonitor}
            startIcon={<Visibility />}
            sx={{
              background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #38ef7d 0%, #11998e 100%)'
              }
            }}
          >
            Monitor Students
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default TeacherDashboard;
