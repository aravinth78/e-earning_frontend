import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Grid, Card, CardContent, Typography, List, ListItem, ListItemText, ListItemAvatar, Button, Stack, CircularProgress, AppBar, Toolbar, Chip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Select, MenuItem, FormControl, InputLabel, Box, Tabs, Tab, Badge, Avatar } from '@mui/material';
import { AdminPanelSettings, Logout, Delete, People, School, Edit, Add, Business, CheckCircle, Pending, Visibility, Assignment, VideoCall, Security, LocalAtm, BarChart, Timeline, Warning, Description, TrendingUp, TrendingDown, MonetizationOn } from '@mui/icons-material';
import { userAPI, courseAPI, collegeAPI, examAPI, meetingAPI, paymentAPI, examSubmissionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import NotificationBell from '../components/NotificationBell';
import CollegeSelector from '../components/CollegeSelector';

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showInfo } = useNotification();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ 
    users: 0, courses: 0, teachers: 0, students: 0, 
    upcomingExams: 0, upcomingMeetings: 0, totalRevenue: 0,
    activeEnrollments: 0, violationCount: 0 
  });
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [membershipList, setMembershipList] = useState([]);
  const [membershipLoading, setMembershipLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [deleteDialog, setDeleteDialog] = useState({ open: false, type: '', id: '', name: '' });
  const [editUserDialog, setEditUserDialog] = useState({ open: false, user: null });
  const [userFormData, setUserFormData] = useState({ fullName: '', email: '', role: '', collegeId: null });
  const [originalUserData, setOriginalUserData] = useState({ fullName: '', email: '', role: '', collegeId: null });
  const [editCourseDialog, setEditCourseDialog] = useState({ open: false, course: null });
  const [courseFormData, setCourseFormData] = useState({ title: '', description: '', isPublished: false });
  const [tabValue, setTabValue] = useState(0);
  const [publishedCourses, setPublishedCourses] = useState([]);
  const [draftCourses, setDraftCourses] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [exams, setExams] = useState([]);
  const [allSubmissions, setAllSubmissions] = useState([]);
  const [allPayments, setAllPayments] = useState([]);
  const [analyticsData, setAnalyticsData] = useState({ revenueTimeline: [], coursePerformance: [] });


  const [mainTabValue, setMainTabValue] = useState(0);

  const handleLogout = () => {

    logout();
    navigate('/login');
  };

  const loadAllPendingMemberships = useCallback(async () => {
    // Guard: Don't load if user is not available (e.g., during logout)
    if (!user?.id) return;
    
    setMembershipLoading(true);
    try {
      const role = roleFilter === 'ALL' ? null : roleFilter;
      const response = await collegeAPI.getAllPendingMemberships(role);
      const memberships = response.data || [];
      const uniqueUserIds = [...new Set(memberships.map((m) => m.userId))];
      const userPayloads = await Promise.all(
        uniqueUserIds.map(async (userId) => {
          try {
            const res = await userAPI.getUserById(userId);
            return res.data;
          } catch (error) {
            console.error('Failed to fetch user', error);
            return null;
          }
        })
      );
      const userMap = new Map(userPayloads.filter(Boolean).map((u) => [u.id, u]));
      setMembershipList(memberships.map((m) => ({ ...m, user: userMap.get(m.userId) })));
    } catch (error) {
      console.error('Failed to load pending memberships', error);
    } finally {
      setMembershipLoading(false);
    }
  }, [roleFilter, user?.id]);

  const loadAdminData = useCallback(async () => {
    // Guard: Don't load if user is not available (e.g., during logout)
    if (!user?.id) return;
    
    try {
      const [usersRes, coursesRes, collegesRes, examsRes, meetingsRes, submissionsRes, paymentsRes] = await Promise.all([
        userAPI.getAllUsers(),
        courseAPI.getAllCourses(),
        collegeAPI.getAllColleges(),
        examAPI.getAllExams(),
        meetingAPI.getAllMeetings(),
        examSubmissionAPI.getAllSubmissions(),
        paymentAPI.getAllPayments()
      ]);
      
      setUsers(usersRes.data);
      setCourses(coursesRes.data);
      setColleges(collegesRes.data || []);
      setExams(examsRes.data || []);
      setAllSubmissions(submissionsRes.data || []);
      setAllPayments(paymentsRes.data || []);
      
      // Separate published and draft courses
      const published = coursesRes.data.filter(c => c.isPublished);
      const drafts = coursesRes.data.filter(c => !c.isPublished);
      setPublishedCourses(published);
      setDraftCourses(drafts);
      
      const teachers = usersRes.data.filter(u => u.role === 'TEACHER').length;
      const students = usersRes.data.filter(u => u.role === 'STUDENT').length;
      
      // Calculate revenue
      const totalRevenue = (paymentsRes.data || [])
        .filter(p => p.status === 'COMPLETED')
        .reduce((sum, p) => sum + p.amount, 0);
        
      // Calculate violations
      const violations = (submissionsRes.data || [])
        .filter(s => s.totalStrikes > 0).length;

      setStats({
        users: usersRes.data.length,
        courses: coursesRes.data.length,
        teachers,
        students,
        upcomingExams: (examsRes.data || []).filter(e => e.scheduledAt && new Date(e.scheduledAt) > new Date()).length,
        upcomingMeetings: (meetingsRes.data || []).filter(m => !m.courseId && m.scheduledTime && new Date(m.scheduledTime) > new Date()).length,
        totalRevenue: Math.round(totalRevenue),
        violationCount: violations
      });

      // Prepare analytics data (for simple charts)
      const courseMap = new Map();
      coursesRes.data.forEach(c => courseMap.set(c.id, c.title));
      
      const coursePerformance = [];
      const enrollmentCounts = {};
      
      // We don't have enrollments here but we have courses totalStudents
      coursesRes.data.slice(0, 5).sort((a, b) => (b.totalStudents || 0) - (a.totalStudents || 0)).forEach(c => {
        coursePerformance.push({
          name: c.title,
          students: c.totalStudents || 0
        });
      });
      
      setAnalyticsData({
        coursePerformance
      });

    } catch (error) {
      console.error('Failed to load admin data:', error);
      showError('Failed to load admin data. Please check console for details.');
    }
  }, [user?.id, showError]);


  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  useEffect(() => {
    loadAllPendingMemberships();
  }, [loadAllPendingMemberships]);

  const handleMembershipAction = async (membership, action) => {
    const collegeId = membership.collegeId;
    try {
      if (action === 'approve') {
        await collegeAPI.approveMembership(collegeId, membership.id, user.id);
      } else {
        const reason = window.prompt('Reason for rejection');
        if (reason === null) return;
        await collegeAPI.rejectMembership(collegeId, membership.id, user.id, reason);
      }
      await loadAllPendingMemberships();
    } catch (error) {
      showError('Failed to ' + action + ' membership: ' + error.message);
    }
  };

  const handleDeleteCourse = async (courseId) => {
    try {
      await courseAPI.deleteCourse(courseId);
      setDeleteDialog({ open: false, type: '', id: '', name: '' });
      loadAdminData();
      showSuccess('Course deleted successfully');
    } catch (error) {
      showError('Failed to delete course: ' + error.message);
    }
  };

  const handleDeleteExam = async (examId) => {
    try {
      await examAPI.deleteExam(examId);
      setDeleteDialog({ open: false, type: '', id: '', name: '' });
      loadAdminData();
      showSuccess('Exam deleted successfully');
    } catch (error) {
      showError('Failed to delete exam: ' + error.message);
    }
  };

  const openDeleteDialog = (type, id, name) => {
    setDeleteDialog({ open: true, type, id, name });
  };

  const openEditUserDialog = (userToEdit) => {
    setEditUserDialog({ open: true, user: userToEdit });
    // Find the full college object from the colleges list
    const userCollege = userToEdit.collegeId 
      ? colleges.find(c => c.id === userToEdit.collegeId) 
      : null;
    const userData = {
      fullName: userToEdit.fullName,
      email: userToEdit.email,
      role: userToEdit.role,
      collegeId: userCollege || null
    };
    setUserFormData(userData);
    setOriginalUserData(userData);
  };

  const handleUpdateUser = async () => {
    try {
      // Only send fields that actually changed to prevent unnecessary notifications
      const updateData = {};
      
      if (userFormData.fullName !== originalUserData.fullName) {
        updateData.fullName = userFormData.fullName;
      }
      if (userFormData.email !== originalUserData.email) {
        updateData.email = userFormData.email;
      }
      if (userFormData.role !== originalUserData.role) {
        updateData.role = userFormData.role;
      }
      
      // Handle college changes (including removal)
      const newCollegeId = userFormData.collegeId?.id || null;
      const oldCollegeId = originalUserData.collegeId?.id || null;
      
      if (newCollegeId !== oldCollegeId) {
        updateData.collegeId = newCollegeId;
      }
      
      // Check if there are any changes
      if (Object.keys(updateData).length === 0) {
        showInfo('No changes detected');
        return;
      }
      
      console.log('Updating user with changes:', updateData);
      await userAPI.updateUser(editUserDialog.user.id, updateData);
      setEditUserDialog({ open: false, user: null });
      loadAdminData();
      showSuccess('User updated successfully');
    } catch (error) {
      showError('Failed to update user: ' + error.message);
    }
  };

  const handleUpdateCourse = async () => {
    try {
      const courseId = editCourseDialog.course.id;
      
      // Update basic course info
      await courseAPI.updateCourse(courseId, {
        title: courseFormData.title,
        description: courseFormData.description
      });
      
      // Handle publish status separately
      if (courseFormData.isPublished) {
        await courseAPI.publishCourse(courseId);
      }
      
      setEditCourseDialog({ open: false, course: null });
      loadAdminData();
      showSuccess('Course updated successfully');
    } catch (error) {
      showError('Failed to update course: ' + error.message);
    }
  };

  // Check if there are changes in user form
  const hasUserChanges = () => {
    return JSON.stringify(userFormData) !== JSON.stringify(originalUserData);
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }
    try {
      await userAPI.deleteUser(userId);
      loadAdminData();
      showSuccess('User deleted successfully');
    } catch (error) {
      showError('Failed to delete user: ' + error.message);
    }
  };

  return (
    <>
      <Box sx={{
        background: darkMode 
          ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
          : 'linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 30px 30px',
        boxShadow: darkMode ? '0 10px 40px rgba(0, 0, 0, 0.3)' : '0 10px 40px rgba(255, 107, 107, 0.3)'
      }}>
        <Container>
          <Typography variant="h3" sx={{
            fontWeight: 800,
            color: 'white',
            mb: 2
          }}>
            ⚙️ Admin Control Panel
          </Typography>
          <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
            Monitor and manage all platform activities
          </Typography>
        </Container>
      </Box>

      <Container sx={{ mt: 0, pb: 6 }}>
        
        {/* Statistics Grid */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} md={2}>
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
                      {stats.users}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Total Users
                    </Typography>
                  </Box>
                  <People sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={2}>
            <Card sx={{
              background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
              color: 'white',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(17, 153, 142, 0.4)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      ₹{stats.totalRevenue}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Total Revenue
                    </Typography>
                  </Box>
                  <MonetizationOn sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={2}>
            <Card sx={{
              background: 'linear-gradient(135deg, #ff9966 0%, #ff5e62 100%)',
              color: 'white',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(255, 94, 98, 0.4)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      {stats.violationCount}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Security Violations
                    </Typography>
                  </Box>
                  <Security sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={2}>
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
                      {stats.students}
                    </Typography>
                    <Typography variant="body1" sx={{ opacity: 0.9 }}>
                      Students
                    </Typography>
                  </Box>
                  <School sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={2}>
            <Card sx={{
              background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
              color: 'white',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(250, 112, 154, 0.4)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      {stats.upcomingExams}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Upcoming Exams
                    </Typography>
                  </Box>
                  <Assignment sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} md={2}>
            <Card sx={{
              background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
              color: '#333',
              borderRadius: 4,
              transition: 'all 0.3s ease',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(168, 237, 234, 0.4)'
              }
            }}>
              <CardContent>
                <Box display="flex" alignItems="center" justifyContent="space-between">
                  <Box>
                    <Typography variant="h3" sx={{ fontWeight: 700, mb: 1 }}>
                      {stats.upcomingMeetings}
                    </Typography>
                    <Typography variant="body2" sx={{ opacity: 0.9 }}>
                      Upcoming Meetings
                    </Typography>
                  </Box>
                  <VideoCall sx={{ fontSize: 60, opacity: 0.3 }} />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Main Navigation Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 4 }}>
          <Tabs 
            value={mainTabValue} 
            onChange={(e, v) => setMainTabValue(v)} 
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              '& .MuiTab-root': { py: 2, fontWeight: 700, fontSize: '1rem', minHeight: 64 },
              '& .Mui-selected': { color: darkMode ? '#ff6b6b' : '#ee5a6f' },
              '& .MuiTabs-indicator': { backgroundColor: darkMode ? '#ff6b6b' : '#ee5a6f', height: 4 }
            }}
          >
            <Tab icon={<People />} iconPosition="start" label="User Management" />
            <Tab icon={<School />} iconPosition="start" label="Courses & Exams" />
            <Tab icon={<Security />} iconPosition="start" label="Security Monitoring" />
            <Tab icon={<BarChart />} iconPosition="start" label="Platform Analytics" />
          </Tabs>
        </Box>

        {/* Tab Panels */}
        {mainTabValue === 0 && (
          <Grid container spacing={3}>
            {/* Pending Membership Approvals */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <Box sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', p: 3 }}>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>
                    🔔 Pending Membership Requests
                  </Typography>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Stack direction="row" spacing={1} mb={3} flexWrap="wrap" gap={1}>
                    <Chip label="All Requests" color={roleFilter === 'ALL' ? 'primary' : 'default'} onClick={() => setRoleFilter('ALL')} clickable sx={{ fontWeight: 600 }} />
                    <Chip label="Teacher Requests" color={roleFilter === 'TEACHER' ? 'primary' : 'default'} onClick={() => setRoleFilter('TEACHER')} clickable sx={{ fontWeight: 600 }} />
                    <Chip label="Student Requests" color={roleFilter === 'STUDENT' ? 'primary' : 'default'} onClick={() => setRoleFilter('STUDENT')} clickable sx={{ fontWeight: 600 }} />
                  </Stack>
                  {membershipLoading ? <CircularProgress size={24} /> : (
                    membershipList.length === 0 ? <Typography color="textSecondary">No pending requests.</Typography> : (
                      <List sx={{ '& .MuiListItem-root': { mb: 2 } }}>
                        {membershipList.map((m) => (
                          <ListItem key={m.id} sx={{ borderRadius: 2, backgroundColor: darkMode ? '#2a2a3d' : '#f5f7fa' }} secondaryAction={
                            <Stack direction="row" spacing={1}>
                              <Button size="small" variant="contained" onClick={() => handleMembershipAction(m, 'approve')} sx={{ background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)' }}>Approve</Button>
                              <Button size="small" variant="contained" color="error" onClick={() => handleMembershipAction(m, 'reject')}>Reject</Button>
                            </Stack>
                          }>
                            <ListItemText primary={`${m.user?.fullName || m.userId} - ${m.role}`} secondary={`College: ${m.collegeId}`} />
                          </ListItem>
                        ))}
                      </List>
                    )
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* All Users List */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <Box sx={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', p: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>👥 Global User Directory</Typography>
                    <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/register')} sx={{ background: 'white', color: '#4facfe', fontWeight: 600 }}>Add User</Button>
                  </Box>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <List>
                    {users.slice(0, 10).map((u) => (
                      <ListItem key={u.id} sx={{ mb: 2, borderRadius: 2, bgcolor: darkMode ? '#2a2a3d' : '#f5f7fa' }} secondaryAction={
                        <Stack direction="row" spacing={1}>
                          <Chip label={u.role} size="small" />
                          <IconButton size="small" onClick={() => openEditUserDialog(u)}><Edit /></IconButton>
                          <IconButton size="small" onClick={() => handleDeleteUser(u.id)} disabled={u.id === user.id}><Delete /></IconButton>
                        </Stack>
                      }>
                        <ListItemAvatar><Avatar src={u.profilePicture ? `http://localhost:8080${u.profilePicture}` : undefined}>{u.fullName.charAt(0)}</Avatar></ListItemAvatar>
                        <ListItemText primary={u.fullName} secondary={u.email} />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {mainTabValue === 1 && (
          <Grid container spacing={3}>
            {/* All Exams Management */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <Box sx={{ background: 'linear-gradient(135deg, #fa709a 0%, #fee140 100%)', p: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>📝 All Platform Exams</Typography>
                    </Box>
                    <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/teacher/exams/create')} sx={{ background: 'white', color: '#fa709a', fontWeight: 600 }}>Create Exam</Button>
                  </Box>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <List>
                    {exams.map((exam) => (
                      <ListItem key={exam.id} sx={{ mb: 1, bgcolor: darkMode ? '#2a2a3d' : '#fff5f7', borderRadius: 2 }} secondaryAction={
                        <Stack direction="row" spacing={1}>
                          <IconButton onClick={() => navigate(`/exams/${exam.id}`)}><Visibility /></IconButton>
                          <IconButton onClick={() => openDeleteDialog('exam', exam.id, exam.title)}><Delete /></IconButton>
                        </Stack>
                      }>
                        <ListItemText primary={exam.title} secondary={`Creator: ${exam.creatorName}`} />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>

            {/* All Courses Management */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <Box sx={{ background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', p: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>📚 Global Course Catalog</Typography>
                    <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/teacher/courses/create')} sx={{ background: 'white', color: '#11998e', fontWeight: 600 }}>Create Course</Button>
                  </Box>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <List>
                    {courses.slice(0, 10).map((c) => (
                      <ListItem key={c.id} sx={{ mb: 1, bgcolor: darkMode ? '#2a2a3d' : '#f5f7fa', borderRadius: 2 }} secondaryAction={
                        <Stack direction="row" spacing={1}>
                          <IconButton onClick={() => navigate(`/courses/${c.id}`)}><Visibility /></IconButton>
                          <IconButton onClick={() => openDeleteDialog('course', c.id, c.title)}><Delete /></IconButton>
                        </Stack>
                      }>
                        <ListItemText primary={c.title} secondary={`By: ${c.creatorName}`} />
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {mainTabValue === 2 && (
          <Grid container spacing={3}>
            {/* Security Monitoring */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <Box sx={{ background: 'linear-gradient(135deg, #ff9966 0%, #ff5e62 100%)', p: 3 }}>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>🛡️ Security & Integrity Monitoring</Typography>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  {allSubmissions.filter(s => s.totalStrikes > 0).length === 0 ? (
                    <Typography align="center" color="textSecondary" sx={{ py: 4 }}>No security violations detected.</Typography>
                  ) : (
                    <List>
                      {allSubmissions.filter(s => s.totalStrikes > 0).map((sub) => (
                        <ListItem key={sub.id} sx={{ mb: 2, borderRadius: 2, bgcolor: darkMode ? '#2a2a3d' : '#fff5f5', border: '1px solid #ff5e62' }}>
                          <ListItemAvatar><Avatar sx={{ bgcolor: 'error.main' }}><Warning /></Avatar></ListItemAvatar>
                          <ListItemText primary={<Stack direction="row" spacing={1}><Typography fontWeight={700}>{sub.studentName}</Typography><Chip label={`${sub.totalStrikes} Strikes`} color="error" size="small" /></Stack>} secondary={`Exam: ${sub.examId}`} />
                          <Button variant="outlined" color="error" size="small" onClick={() => navigate(`/exams/${sub.examId}/submissions?highlight=${sub.id}`)}>Review Logs</Button>
                        </ListItem>
                      ))}
                    </List>
                  )}
                </CardContent>
              </Card>
            </Grid>

            {/* Global Activity Feed */}
            <Grid item xs={12}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                <Box sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', p: 3 }}>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>📋 Global Submission Feed</Typography>
                </Box>
                <CardContent sx={{ p: 0 }}>
                  <List>
                    {allSubmissions.slice(0, 10).map((sub) => (
                      <ListItem key={sub.id} divider sx={{ py: 2, px: 3 }}>
                        <ListItemAvatar><Avatar sx={{ bgcolor: sub.totalStrikes > 0 ? 'error.main' : 'primary.main' }}><Assignment /></Avatar></ListItemAvatar>
                        <ListItemText 
                          primary={<Typography variant="subtitle1" fontWeight={700}>{sub.studentName}</Typography>}
                          secondary={`Submitted exam: ${sub.examId} | Score: ${sub.totalMarks}/${sub.maxMarks}`}
                        />
                        <Stack alignItems="flex-end">
                          <Typography variant="caption" color="textSecondary">{new Date(sub.submittedAt).toLocaleString()}</Typography>
                          <Button size="small" variant="text" onClick={() => navigate(`/exams/${sub.examId}/submissions?highlight=${sub.id}`)}>View Details</Button>
                        </Stack>
                      </ListItem>
                    ))}
                  </List>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        )}

        {mainTabValue === 3 && (
          <Grid container spacing={3}>
            {/* Platform Analytics */}
            <Grid item xs={12} md={8}>
              <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', height: '100%' }}>
                <Box sx={{ background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', p: 3 }}>
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>📈 Revenue & Course Performance</Typography>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="h6" gutterBottom>Enrollment Analytics</Typography>
                  <Box sx={{ mt: 3 }}>
                    {analyticsData.coursePerformance.map((course, idx) => (
                      <Box key={idx} sx={{ mb: 3 }}>
                        <Box display="flex" justifyContent="space-between" mb={1}>
                          <Typography variant="body1" sx={{ fontWeight: 600 }}>{course.name}</Typography>
                          <Typography variant="body2">{course.students} Students</Typography>
                        </Box>
                        <Box sx={{ height: 10, width: '100%', bgcolor: 'divider', borderRadius: 5, overflow: 'hidden' }}>
                          <Box sx={{ height: '100%', width: `${Math.min(100, (course.students / (stats.students || 1)) * 100)}%`, bgcolor: '#11998e' }} />
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={4}>
              <Stack spacing={3}>
                <Card sx={{ borderRadius: 4, p: 3, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
                  <Typography variant="h6" sx={{ opacity: 0.8 }}>Total Earnings</Typography>
                  <Typography variant="h3" sx={{ fontWeight: 700, my: 1 }}>₹{stats.totalRevenue}</Typography>
                  <Typography variant="body2">Platform lifetime revenue</Typography>
                </Card>
                
                <Card sx={{ borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
                  <Box sx={{ p: 2, bgcolor: darkMode ? '#222' : '#f5f7fa' }}>
                    <Typography variant="subtitle1" fontWeight={700}>💰 Financial History</Typography>
                  </Box>
                  <List dense sx={{ maxHeight: 300, overflow: 'auto' }}>
                    {allPayments.slice(0, 10).map((p) => (
                      <ListItem key={p.id} divider>
                        <ListItemAvatar><Avatar sx={{ bgcolor: 'success.main', width: 32, height: 32 }}><LocalAtm sx={{ fontSize: 18 }} /></Avatar></ListItemAvatar>
                        <ListItemText 
                          primary={<Typography variant="body2" fontWeight={600}>₹{p.amount}</Typography>}
                          secondary={`User: ${p.userId}`}
                        />
                        <Chip label={p.status} size="small" color={p.status === 'COMPLETED' ? 'success' : 'warning'} variant="outlined" sx={{ fontSize: '0.65rem', height: 20 }} />
                      </ListItem>
                    ))}
                  </List>
                </Card>

                <Card sx={{ borderRadius: 4, p: 3, bgcolor: darkMode ? '#222' : '#f5f7fa' }}>
                  <Typography variant="h6">Platform Health</Typography>
                  <List dense>
                    <ListItem><ListItemText primary="Active Meetings" secondary={stats.upcomingMeetings} /><TrendingUp color="success" /></ListItem>
                    <ListItem><ListItemText primary="Total Submissions" secondary={allSubmissions.length} /><Description color="primary" /></ListItem>
                  </List>
                </Card>
              </Stack>
            </Grid>
          </Grid>
        )}
      </Container>


      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialog.open} onClose={() => setDeleteDialog({ ...deleteDialog, open: false })}>
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this {deleteDialog.type}: <strong>{deleteDialog.name}</strong>?
          </Typography>
          <Typography color="error" variant="body2" sx={{ mt: 2 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialog({ ...deleteDialog, open: false })}>Cancel</Button>
          <Button 
            onClick={() => {
              if (deleteDialog.type === 'course') handleDeleteCourse(deleteDialog.id);
              else if (deleteDialog.type === 'exam') handleDeleteExam(deleteDialog.id);
              else if (deleteDialog.type === 'user') handleDeleteUser(deleteDialog.id);
            }} 
            color="error" 
            variant="contained"
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={editUserDialog.open} onClose={() => setEditUserDialog({ open: false, user: null })} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white', fontWeight: 600 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Edit /> Edit User
          </Box>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 3 }}>
            <TextField
              fullWidth
              label="Full Name"
              value={userFormData.fullName}
              onChange={(e) => setUserFormData({ ...userFormData, fullName: e.target.value })}
              variant="outlined"
            />
            <TextField
              fullWidth
              label="Email"
              type="email"
              value={userFormData.email}
              onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
              variant="outlined"
            />
            <FormControl fullWidth variant="outlined">
              <InputLabel>Role</InputLabel>
              <Select
                value={userFormData.role}
                label="Role"
                onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
              >
                <MenuItem value="STUDENT">Student</MenuItem>
                <MenuItem value="TEACHER">Teacher</MenuItem>
                <MenuItem value="ADMIN">Admin</MenuItem>
              </Select>
            </FormControl>
            
            <Box sx={{ 
              p: 2, 
              bgcolor: '#f5f7fa', 
              borderRadius: 2,
              border: '2px dashed #667eea'
            }}>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: '#667eea' }}>
                <Business sx={{ fontSize: 18, mr: 0.5, verticalAlign: 'middle' }} />
                College Assignment
              </Typography>
              <CollegeSelector
                value={userFormData.collegeId}
                onChange={(college) => setUserFormData({ ...userFormData, collegeId: college || null })}
                label="Assign to College (Optional)"
                helperText="Admin can assign student/teacher to a specific college"
                colleges={colleges}
              />
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f5f7fa' }}>
          <Button onClick={() => setEditUserDialog({ open: false, user: null })}>Cancel</Button>
          <Button 
            onClick={handleUpdateUser} 
            variant="contained" 
            startIcon={<Edit />}
            disabled={!hasUserChanges()}
            sx={{
              background: hasUserChanges() 
                ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                : '#ccc',
              fontWeight: 600,
              opacity: hasUserChanges() ? 1 : 0.6,
              '&:hover': {
                background: hasUserChanges() 
                  ? 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                  : '#ccc'
              },
              '&.Mui-disabled': {
                background: '#ccc',
                color: 'white'
              }
            }}
          >
            Update User
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Course Dialog */}
      <Dialog open={editCourseDialog.open} onClose={() => setEditCourseDialog({ open: false, course: null })} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white', fontWeight: 600 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Edit /> Edit Course
          </Box>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 3 }}>
            <TextField
              fullWidth
              label="Course Title"
              value={courseFormData.title}
              onChange={(e) => setCourseFormData({ ...courseFormData, title: e.target.value })}
              variant="outlined"
            />
            <TextField
              fullWidth
              label="Description"
              value={courseFormData.description}
              onChange={(e) => setCourseFormData({ ...courseFormData, description: e.target.value })}
              multiline
              rows={4}
              variant="outlined"
            />
            
            <Box sx={{ 
              p: 2, 
              bgcolor: courseFormData.isPublished ? '#e8f5e9' : '#fff8e1', 
              borderRadius: 2,
              border: `2px dashed ${courseFormData.isPublished ? '#4caf50' : '#ffa726'}`
            }}>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: courseFormData.isPublished ? '#4caf50' : '#ffa726' }}>
                {courseFormData.isPublished ? <CheckCircle sx={{ fontSize: 18, mr: 0.5, verticalAlign: 'middle' }} /> : <Pending sx={{ fontSize: 18, mr: 0.5, verticalAlign: 'middle' }} />}
                Publication Status
              </Typography>
              <FormControl fullWidth>
                <InputLabel>Status</InputLabel>
                <Select
                  value={courseFormData.isPublished}
                  label="Status"
                  onChange={(e) => setCourseFormData({ ...courseFormData, isPublished: e.target.value })}
                >
                  <MenuItem value={false}>Draft (Not Published)</MenuItem>
                  <MenuItem value={true}>Published (Visible to Students)</MenuItem>
                </Select>
              </FormControl>
              <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'text.secondary' }}>
                {courseFormData.isPublished 
                  ? '✅ This course is published and visible to all students' 
                  : '⚠️ This course is in draft mode and not visible to students'}
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: '#f5f7fa' }}>
          <Button onClick={() => setEditCourseDialog({ open: false, course: null })}>Cancel</Button>
          <Button 
            onClick={handleUpdateCourse} 
            variant="contained" 
            startIcon={<Edit />}
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              fontWeight: 600,
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
              }
            }}
          >
            {courseFormData.isPublished ? 'Publish Course' : 'Update Course'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default AdminDashboard;


