import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Paper, Typography, Box, Grid, Card, CardContent, Button,
  Chip, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  CircularProgress, Alert, Tabs, Tab, Divider, Stack, Avatar,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  IconButton, Tooltip, LinearProgress, InputAdornment
} from '@mui/material';
import {
  ArrowBack, Person, Email, School, Assignment, Quiz, EmojiEvents,
  Delete, RemoveCircle, Refresh, Search, Download, Visibility,
  CheckCircle, Cancel, Warning, TrendingUp, Group, CardMembership,
  Security, Gavel
} from '@mui/icons-material';
import { courseAPI, enrollmentAPI, certificateAPI, assignmentAPI, examSubmissionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const StudentMonitoring = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  
  const [course, setCourse] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentDetailsDialog, setStudentDetailsDialog] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ open: false, type: '', student: null });
  const [actionLoading, setActionLoading] = useState(false);
  const [studentSubmissions, setStudentSubmissions] = useState([]);
  const [studentAssignments, setStudentAssignments] = useState([]);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      
      // Load course details
      const courseRes = await courseAPI.getCourseById(courseId);
      setCourse(courseRes.data);
      
      // Load detailed enrollments
      const enrollmentsRes = await enrollmentAPI.getCourseEnrollmentsDetailed(courseId);
      setEnrollments(enrollmentsRes.data || []);
      
    } catch (error) {
      console.error('Error loading data:', error);
      showError('Failed to load course data');
    } finally {
      setLoading(false);
    }
  }, [courseId, showError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const loadStudentDetails = async (studentData) => {
    setSelectedStudent(studentData);
    setStudentDetailsDialog(true);
    
    try {
      // Load student's exam submissions for this course
      if (course?.exams?.length > 0) {
        // Load submissions for each exam in the course
        const submissionsPromises = course.exams.map(async (examId) => {
          try {
            const res = await examSubmissionAPI.getSubmissionsByExam(examId);
            return (res.data || []).filter(sub => sub.studentId === studentData.user.id);
          } catch (err) {
            return [];
          }
        });
        const allSubmissions = await Promise.all(submissionsPromises);
        setStudentSubmissions(allSubmissions.flat());
      }
      
      // Load student's assignment submissions
      try {
        const assignmentsRes = await assignmentAPI.getStudentSubmissions(studentData.user.id);
        const courseAssignments = (assignmentsRes.data || []).filter(
          sub => sub.courseId === courseId
        );
        setStudentAssignments(courseAssignments);
      } catch (err) {
        console.error('Error loading assignments:', err);
        setStudentAssignments([]);
      }
    } catch (error) {
      console.error('Error loading student details:', error);
    }
  };

  const handleUnenroll = async () => {
    if (!confirmDialog.student) return;
    
    setActionLoading(true);
    try {
      await enrollmentAPI.unenrollStudent(confirmDialog.student.user.id, courseId);
      showSuccess(`${confirmDialog.student.user.fullName} has been unenrolled from the course`);
      setConfirmDialog({ open: false, type: '', student: null });
      loadData();
    } catch (error) {
      console.error('Error unenrolling student:', error);
      showError('Failed to unenroll student: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevokeCertificate = async () => {
    if (!confirmDialog.student?.certificate) return;
    
    setActionLoading(true);
    try {
      await certificateAPI.revokeCertificate(confirmDialog.student.certificate.id);
      showSuccess(`Certificate for ${confirmDialog.student.user.fullName} has been revoked`);
      setConfirmDialog({ open: false, type: '', student: null });
      loadData();
    } catch (error) {
      console.error('Error revoking certificate:', error);
      showError('Failed to revoke certificate: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerateCertificate = async (studentData) => {
    setActionLoading(true);
    try {
      await certificateAPI.generateCertificate(studentData.user.id, courseId);
      showSuccess(`Certificate generated for ${studentData.user.fullName}`);
      loadData();
    } catch (error) {
      console.error('Error generating certificate:', error);
      showError('Failed to generate certificate: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Filter students based on search
  const filteredEnrollments = enrollments.filter(e => {
    const searchLower = searchQuery.toLowerCase();
    return (
      e.user?.fullName?.toLowerCase().includes(searchLower) ||
      e.user?.email?.toLowerCase().includes(searchLower)
    );
  });

  // Calculate stats
  const stats = {
    totalStudents: enrollments.length,
    completedStudents: enrollments.filter(e => e.enrollment?.status === 'COMPLETED').length,
    certificatesIssued: enrollments.filter(e => e.hasCertificate).length,
    averageProgress: enrollments.length > 0 
      ? Math.round(enrollments.reduce((sum, e) => sum + (e.progressPercentage || 0), 0) / enrollments.length)
      : 0
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '60vh' }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate('/teacher/dashboard')}
          sx={{ mb: 2 }}
        >
          Back to Dashboard
        </Button>
        
        <Typography variant="h4" fontWeight="bold" gutterBottom>
          Student Monitoring
        </Typography>
        <Typography variant="h6" color="text.secondary">
          {course?.title}
        </Typography>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            borderRadius: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h3" fontWeight="bold">{stats.totalStudents}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Total Students</Typography>
                </Box>
                <Group sx={{ fontSize: 48, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
            color: 'white',
            borderRadius: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h3" fontWeight="bold">{stats.completedStudents}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Completed</Typography>
                </Box>
                <CheckCircle sx={{ fontSize: 48, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            color: 'white',
            borderRadius: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h3" fontWeight="bold">{stats.certificatesIssued}</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Certificates</Typography>
                </Box>
                <CardMembership sx={{ fontSize: 48, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} sm={6} md={3}>
          <Card sx={{ 
            background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            color: 'white',
            borderRadius: 3
          }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h3" fontWeight="bold">{stats.averageProgress}%</Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>Avg. Progress</Typography>
                </Box>
                <TrendingUp sx={{ fontSize: 48, opacity: 0.7 }} />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Main Content */}
      <Paper sx={{ borderRadius: 3, overflow: 'hidden' }}>
        {/* Toolbar */}
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            placeholder="Search students..."
            size="small"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
            sx={{ width: 300 }}
          />
          <Box sx={{ flexGrow: 1 }} />
          <Button startIcon={<Refresh />} onClick={loadData} variant="outlined">
            Refresh
          </Button>
        </Box>

        {/* Students Table */}
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: darkMode ? 'grey.900' : 'grey.100' }}>
                <TableCell>Student</TableCell>
                <TableCell>Email</TableCell>
                <TableCell align="center">Progress</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Certificate</TableCell>
                <TableCell align="center">Enrolled</TableCell>
                <TableCell align="center">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredEnrollments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="text.secondary">
                      {searchQuery ? 'No students match your search' : 'No students enrolled yet'}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                filteredEnrollments.map((studentData, index) => (
                  <TableRow 
                    key={studentData.enrollment?.id || index}
                    hover
                    sx={{ '&:last-child td': { borderBottom: 0 } }}
                  >
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar sx={{ bgcolor: 'primary.main' }}>
                          {studentData.user?.fullName?.charAt(0) || 'U'}
                        </Avatar>
                        <Typography fontWeight="medium">
                          {studentData.user?.fullName || 'Unknown'}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {studentData.user?.email || '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LinearProgress 
                          variant="determinate" 
                          value={studentData.progressPercentage || 0}
                          sx={{ width: 80, height: 8, borderRadius: 4 }}
                        />
                        <Typography variant="body2" fontWeight="medium">
                          {studentData.progressPercentage || 0}%
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={studentData.enrollment?.status || 'ACTIVE'}
                        color={studentData.enrollment?.status === 'COMPLETED' ? 'success' : 'primary'}
                      />
                    </TableCell>
                    <TableCell align="center">
                      {studentData.hasCertificate ? (
                        <Chip
                          size="small"
                          icon={<EmojiEvents />}
                          label="Issued"
                          color="success"
                        />
                      ) : studentData.enrollment?.status === 'COMPLETED' ? (
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          onClick={() => handleGenerateCertificate(studentData)}
                          disabled={actionLoading}
                        >
                          Generate
                        </Button>
                      ) : (
                        <Chip size="small" label="Pending" color="default" />
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body2" color="text.secondary">
                        {studentData.enrollment?.enrolledAt 
                          ? new Date(studentData.enrollment.enrolledAt).toLocaleDateString()
                          : '-'}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={1} justifyContent="center">
                        <Tooltip title="View Details">
                          <IconButton 
                            size="small" 
                            color="primary"
                            onClick={() => loadStudentDetails(studentData)}
                          >
                            <Visibility />
                          </IconButton>
                        </Tooltip>
                        {studentData.hasCertificate && (
                          <Tooltip title="Revoke Certificate">
                            <IconButton 
                              size="small" 
                              color="warning"
                              onClick={() => setConfirmDialog({ 
                                open: true, 
                                type: 'revoke', 
                                student: studentData 
                              })}
                            >
                              <Cancel />
                            </IconButton>
                          </Tooltip>
                        )}
                        <Tooltip title="Unenroll Student">
                          <IconButton 
                            size="small" 
                            color="error"
                            onClick={() => setConfirmDialog({ 
                              open: true, 
                              type: 'unenroll', 
                              student: studentData 
                            })}
                          >
                            <RemoveCircle />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* Student Details Dialog */}
      <Dialog 
        open={studentDetailsDialog} 
        onClose={() => setStudentDetailsDialog(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 48, height: 48 }}>
              {selectedStudent?.user?.fullName?.charAt(0) || 'U'}
            </Avatar>
            <Box>
              <Typography variant="h6">{selectedStudent?.user?.fullName}</Typography>
              <Typography variant="body2" color="text.secondary">
                {selectedStudent?.user?.email}
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={3}>
            {/* Progress Overview */}
            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                Course Progress
              </Typography>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <LinearProgress 
                  variant="determinate" 
                  value={selectedStudent?.progressPercentage || 0}
                  sx={{ flexGrow: 1, height: 12, borderRadius: 6 }}
                />
                <Typography variant="h6" fontWeight="bold">
                  {selectedStudent?.progressPercentage || 0}%
                </Typography>
              </Box>
              <Typography variant="body2" color="text.secondary">
                {selectedStudent?.completedModules || 0} of {selectedStudent?.totalModules || 0} modules completed
              </Typography>
            </Grid>

            {/* Module Progress */}
            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                Module Progress
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Module</TableCell>
                      <TableCell align="center">Status</TableCell>
                      <TableCell align="center">Quiz Score</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {course?.modules?.map((module, idx) => {
                      const progress = selectedStudent?.enrollment?.moduleProgress?.[module.id];
                      return (
                        <TableRow key={module.id}>
                          <TableCell>{module.title}</TableCell>
                          <TableCell align="center">
                            {progress?.completed ? (
                              <Chip size="small" icon={<CheckCircle />} label="Completed" color="success" />
                            ) : (
                              <Chip size="small" label="In Progress" color="default" />
                            )}
                          </TableCell>
                          <TableCell align="center">
                            {progress?.quizScore !== undefined ? `${progress.quizScore}%` : '-'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Grid>

            {/* Assignment Submissions */}
            {studentAssignments.length > 0 && (
              <Grid item xs={12}>
                <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                  Assignment Submissions ({studentAssignments.length})
                </Typography>
                <TableContainer component={Paper} variant="outlined">
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Assignment</TableCell>
                        <TableCell align="center">Status</TableCell>
                        <TableCell align="center">Score</TableCell>
                        <TableCell align="center">Submitted</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {studentAssignments.map((sub, idx) => (
                        <TableRow key={sub.id || idx}>
                          <TableCell>{sub.assignmentTitle || 'Assignment'}</TableCell>
                          <TableCell align="center">
                            <Chip 
                              size="small" 
                              label={sub.status || 'SUBMITTED'}
                              color={sub.status === 'GRADED' ? 'success' : 'primary'}
                            />
                          </TableCell>
                          <TableCell align="center">
                            {sub.totalScore !== undefined ? `${sub.totalScore}` : '-'}
                          </TableCell>
                          <TableCell align="center">
                            {sub.submittedAt 
                              ? new Date(sub.submittedAt).toLocaleDateString()
                              : '-'}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Grid>
            )}

            {/* Academic Integrity & Proctoring Summary */}
            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Security fontSize="small" /> Academic Integrity Summary
              </Typography>
              {studentSubmissions.some(s => s.totalStrikes > 0) ? (
                <Stack spacing={1}>
                  {studentSubmissions.filter(s => s.totalStrikes > 0).map((sub, sIdx) => {
                    const submissionExam = course?.exams?.find(e => e.id === sub.examId);
                    return (
                      <Alert 
                        key={sIdx} 
                        severity={sub.totalStrikes >= 3 ? "error" : "warning"}
                        sx={{ borderRadius: 2 }}
                        icon={<Gavel />}
                        action={
                          <Button color="inherit" size="small" onClick={() => navigate(`/exam-submissions/${sub.examId}`)}>
                            View Report
                          </Button>
                        }
                      >
                        <Box>
                          <Typography variant="body2" fontWeight="bold">
                            Security Violations in Exam: {sub.examTitle || 'Exam'}
                          </Typography>
                          <Typography variant="caption">
                            {sub.totalStrikes} Strike{sub.totalStrikes > 1 ? 's' : ''} registered during this attempt.
                            {sub.totalStrikes >= 3 && " (Auto-submitted)"}
                          </Typography>
                        </Box>
                      </Alert>
                    );
                  })}
                </Stack>
              ) : (
                <Alert severity="success" sx={{ borderRadius: 2 }}>
                  No proctoring violations or suspicious activity detected in any exams.
                </Alert>
              )}
            </Grid>

            {/* Certificate Status */}
            <Grid item xs={12}>
              <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                Certificate Status
              </Typography>
              {selectedStudent?.hasCertificate ? (
                <Alert severity="success" icon={<EmojiEvents />}>
                  Certificate issued on {new Date(selectedStudent.certificate?.issuedAt).toLocaleDateString()}
                  <br />
                  Verification Code: <strong>{selectedStudent.certificate?.verificationCode}</strong>
                </Alert>
              ) : (
                <Alert severity="info">
                  No certificate issued yet. 
                  {selectedStudent?.enrollment?.status === 'COMPLETED' 
                    ? ' Student has completed the course - you can generate a certificate.'
                    : ' Student needs to complete the course first.'}
                </Alert>
              )}
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStudentDetailsDialog(false)}>Close</Button>
          {selectedStudent?.hasCertificate && (
            <Button 
              color="warning" 
              onClick={() => {
                setStudentDetailsDialog(false);
                setConfirmDialog({ open: true, type: 'revoke', student: selectedStudent });
              }}
            >
              Revoke Certificate
            </Button>
          )}
          {!selectedStudent?.hasCertificate && selectedStudent?.enrollment?.status === 'COMPLETED' && (
            <Button 
              color="primary" 
              variant="contained"
              onClick={() => handleGenerateCertificate(selectedStudent)}
              disabled={actionLoading}
            >
              Generate Certificate
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Confirmation Dialog */}
      <Dialog open={confirmDialog.open} onClose={() => setConfirmDialog({ open: false, type: '', student: null })}>
        <DialogTitle>
          {confirmDialog.type === 'unenroll' ? 'Confirm Unenrollment' : 'Confirm Certificate Revocation'}
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            {confirmDialog.type === 'unenroll' 
              ? `Are you sure you want to unenroll ${confirmDialog.student?.user?.fullName} from this course? This will remove all their progress.`
              : `Are you sure you want to revoke the certificate for ${confirmDialog.student?.user?.fullName}? This action cannot be undone.`}
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDialog({ open: false, type: '', student: null })}>
            Cancel
          </Button>
          <Button 
            color="error" 
            variant="contained"
            onClick={confirmDialog.type === 'unenroll' ? handleUnenroll : handleRevokeCertificate}
            disabled={actionLoading}
          >
            {actionLoading ? <CircularProgress size={24} /> : 'Confirm'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default StudentMonitoring;
