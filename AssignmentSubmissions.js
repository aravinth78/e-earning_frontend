import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Chip,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Alert,
  Avatar,
  Stack,
  Divider,
  Grid,
  LinearProgress,
} from '@mui/material';
import {
  ArrowBack,
  Grade,
  Delete,
  Visibility,
  Code,
  CheckCircle,
  Cancel,
  AccessTime,
  Person,
} from '@mui/icons-material';
import { assignmentAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const AssignmentSubmissions = () => {
  const { assignmentId } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError } = useNotification();
  const navigate = useNavigate();
  const [assignment, setAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradeDialogOpen, setGradeDialogOpen] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [gradeData, setGradeData] = useState({ score: 0, feedback: '' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssignmentDetails();
    fetchSubmissions();
  }, [assignmentId]);

  const fetchAssignmentDetails = async () => {
    try {
      const response = await assignmentAPI.getAssignment(assignmentId);
      setAssignment(response.data);
    } catch (error) {
      console.error('Error fetching assignment:', error);
    }
  };

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const response = await assignmentAPI.getAssignmentSubmissions(assignmentId);
      setSubmissions(response.data);
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenGradeDialog = (submission) => {
    setSelectedSubmission(submission);
    setGradeData({
      score: submission.score || 0,
      feedback: submission.teacherFeedback || '',
    });
    setGradeDialogOpen(true);
  };

  const handleGradeSubmission = async () => {
    try {
      await assignmentAPI.gradeSubmission(
        selectedSubmission.id,
        gradeData.score,
        gradeData.feedback
      );
      showSuccess('Submission graded successfully!');
      setGradeDialogOpen(false);
      fetchSubmissions();
    } catch (error) {
      showError('Error grading submission');
    }
  };

  const handleOpenRevokeDialog = (submission) => {
    setSelectedSubmission(submission);
    setRevokeDialogOpen(true);
  };

  const handleRevokeSubmission = async () => {
    try {
      await assignmentAPI.revokeSubmission(selectedSubmission.id);
      showSuccess('Submission revoked! Student will be notified to resubmit.');
      setRevokeDialogOpen(false);
      fetchSubmissions();
    } catch (error) {
      showError('Error revoking submission: ' + (error.response?.data?.message || error.message));
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      SUBMITTED: 'info',
      GRADED: 'success',
      LATE: 'warning',
      RETURNED: 'secondary',
      AUTO_GRADED: 'success',
    };
    return colors[status] || 'default';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'GRADED':
      case 'AUTO_GRADED':
        return <CheckCircle fontSize="small" />;
      case 'LATE':
        return <AccessTime fontSize="small" />;
      default:
        return null;
    }
  };

  const calculateSubmissionStats = () => {
    const total = submissions.length;
    const graded = submissions.filter(s => s.status === 'GRADED' || s.status === 'AUTO_GRADED').length;
    const pending = total - graded;
    const avgScore = submissions.filter(s => s.score !== null).reduce((sum, s) => sum + s.score, 0) / (graded || 1);
    
    return { total, graded, pending, avgScore: avgScore.toFixed(1) };
  };

  if (!assignment) return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      py: 4
    }}>
      <Container sx={{ py: 4 }}><LinearProgress /></Container>
    </Box>
  );

  const stats = calculateSubmissionStats();

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
    }}>
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Button
          startIcon={<ArrowBack />}
          onClick={() => navigate(-1)}
          sx={{ mb: 2 }}
          variant="outlined"
        >
          Back to Assignments
        </Button>

        <Card elevation={3} sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <CardContent sx={{ p: 4 }}>
            <Grid container spacing={3} alignItems="center">
              <Grid item xs={12} md={8}>
                <Typography variant="h4" fontWeight="bold" gutterBottom>
                  {assignment.title}
                </Typography>
                <Typography variant="body1" sx={{ opacity: 0.9, mb: 2 }}>
                  {assignment.description}
                </Typography>
                <Stack direction="row" spacing={2} flexWrap="wrap">
                  <Chip
                    icon={<AccessTime />}
                    label={`Due: ${new Date(assignment.dueDate).toLocaleDateString()}`}
                    sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }}
                  />
                  <Chip
                    icon={<Grade />}
                    label={`Max Score: ${assignment.maxScore}`}
                    sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white' }}
                  />
                  <Chip
                    label={assignment.type}
                    sx={{ bgcolor: 'rgba(255,255,255,0.3)', color: 'white', fontWeight: 'bold' }}
                  />
                </Stack>
              </Grid>

              {/* Stats */}
              <Grid item xs={12} md={4}>
                <Paper sx={{ p: 2, bgcolor: darkMode ? 'rgba(30,30,47,0.95)' : 'rgba(255,255,255,0.95)' }}>
                  <Typography variant="subtitle2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }} gutterBottom>
                    Submission Statistics
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="h4" color="primary">{stats.total}</Typography>
                      <Typography variant="caption" sx={{ color: darkMode ? '#aaa' : 'inherit' }}>Total</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="h4" color="success.main">{stats.graded}</Typography>
                      <Typography variant="caption" sx={{ color: darkMode ? '#aaa' : 'inherit' }}>Graded</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="h4" color="warning.main">{stats.pending}</Typography>
                      <Typography variant="caption" sx={{ color: darkMode ? '#aaa' : 'inherit' }}>Pending</Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="h4" color="info.main">{stats.avgScore}</Typography>
                      <Typography variant="caption" sx={{ color: darkMode ? '#aaa' : 'inherit' }}>Avg Score</Typography>
                    </Grid>
                  </Grid>
                </Paper>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Box>

      {/* Submissions Table */}
      <Card elevation={2}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Person /> Student Submissions ({submissions.length})
          </Typography>

          {loading ? (
            <LinearProgress />
          ) : submissions.length === 0 ? (
            <Alert severity="info">No submissions yet</Alert>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell><strong>Student</strong></TableCell>
                    <TableCell><strong>Submitted At</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell align="center"><strong>Score</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {submissions.map((submission) => (
                    <TableRow
                      key={submission.id}
                      hover
                      sx={{
                        '&:hover': { bgcolor: 'action.hover' },
                        borderLeft: submission.status === 'LATE' ? '4px solid orange' : 'none'
                      }}
                    >
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                          <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                            {submission.studentName?.charAt(0) || 'S'}
                          </Avatar>
                          <Box>
                            <Typography variant="body2" fontWeight="medium">
                              {submission.studentName || 'Unknown Student'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              ID: {submission.studentId?.substring(0, 8)}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(submission.submittedAt).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          icon={getStatusIcon(submission.status)}
                          label={submission.status.replace('_', ' ')}
                          color={getStatusColor(submission.status)}
                          size="small"
                          sx={{ fontWeight: 'medium' }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        {submission.score !== null && submission.score !== undefined ? (
                          <Box>
                            <Typography variant="h6" color="primary">
                              {submission.score}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              / {assignment.maxScore}
                            </Typography>
                          </Box>
                        ) : (
                          <Typography variant="body2" color="text.secondary">-</Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center">
                          <Tooltip title={submission.status === 'GRADED' ? 'View/Edit Grade' : 'Grade Submission'}>
                            <IconButton
                              color="primary"
                              size="small"
                              onClick={() => handleOpenGradeDialog(submission)}
                            >
                              <Grade />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Revoke Submission">
                            <IconButton
                              color="error"
                              size="small"
                              onClick={() => handleOpenRevokeDialog(submission)}
                            >
                              <Delete />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Grade Dialog */}
      <Dialog open={gradeDialogOpen} onClose={() => setGradeDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Grade /> Grade Submission
          </Box>
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          {selectedSubmission && (
            <Box>
              {/* Student Info */}
              <Paper sx={{ p: 2, mb: 3, bgcolor: darkMode ? '#2a2a3d' : 'grey.50' }}>
                <Grid container spacing={2}>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>Student</Typography>
                    <Typography variant="body1" fontWeight="medium" sx={{ color: darkMode ? '#fff' : 'inherit' }}>
                      {selectedSubmission.studentName || 'Unknown'}
                    </Typography>
                  </Grid>
                  <Grid item xs={12} sm={6}>
                    <Typography variant="subtitle2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>Submitted</Typography>
                    <Typography variant="body1" sx={{ color: darkMode ? '#fff' : 'inherit' }}>
                      {new Date(selectedSubmission.submittedAt).toLocaleString()}
                    </Typography>
                  </Grid>
                </Grid>
              </Paper>

              {/* Submission Content */}
              {selectedSubmission.content && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit' }}>
                    Submission Content:
                  </Typography>
                  <Paper sx={{ p: 2, bgcolor: darkMode ? '#2a2a3d' : 'grey.50', maxHeight: 200, overflow: 'auto' }}>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: darkMode ? '#ddd' : 'inherit' }}>
                      {selectedSubmission.content}
                    </Typography>
                  </Paper>
                </Box>
              )}

              {/* Code Submission */}
              {selectedSubmission.code && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit' }}>
                    Code Submission ({selectedSubmission.programmingLanguage}):
                  </Typography>
                  <Paper sx={{ p: 2, bgcolor: '#1e1e1e', color: '#d4d4d4', maxHeight: 300, overflow: 'auto' }}>
                    <pre style={{ margin: 0, fontFamily: 'monospace', fontSize: '12px' }}>
                      {selectedSubmission.code}
                    </pre>
                  </Paper>
                  {selectedSubmission.testResults && selectedSubmission.testResults.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>
                        Test Results: {selectedSubmission.passedTests}/{selectedSubmission.totalTests} passed
                      </Typography>
                      <LinearProgress
                        variant="determinate"
                        value={(selectedSubmission.passedTests / selectedSubmission.totalTests) * 100}
                        sx={{ height: 8, borderRadius: 1 }}
                      />
                    </Box>
                  )}
                </Box>
              )}

              {/* Files */}
              {selectedSubmission.fileUrls?.length > 0 && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                    Attached Files:
                  </Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    {selectedSubmission.fileUrls.map((url, idx) => (
                      <Button 
                        key={idx} 
                        size="small" 
                        variant="outlined" 
                        href={url.startsWith('http') ? url : `http://${window.location.hostname}:8080${url}`} 
                        target="_blank"
                      >
                        File {idx + 1}
                      </Button>
                    ))}
                  </Stack>
                </Box>
              )}

              <Divider sx={{ my: 3 }} />

              {/* Grading Inputs */}
              <TextField
                label={`Score (Max: ${assignment.maxScore})`}
                type="number"
                fullWidth
                value={gradeData.score}
                onChange={(e) => setGradeData({ ...gradeData, score: parseInt(e.target.value) || 0 })}
                inputProps={{ min: 0, max: assignment.maxScore }}
                sx={{ mb: 2 }}
              />

              <TextField
                label="Feedback"
                fullWidth
                multiline
                rows={4}
                value={gradeData.feedback}
                onChange={(e) => setGradeData({ ...gradeData, feedback: e.target.value })}
                placeholder="Provide feedback to the student..."
              />

              {/* Peer Reviews */}
              {selectedSubmission.peerReviews?.length > 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="subtitle1" fontWeight="bold" gutterBottom>
                    Peer Reviews ({selectedSubmission.peerReviews.length}):
                  </Typography>
                  {selectedSubmission.peerReviews.map((review, idx) => (
                    <Paper key={idx} sx={{ p: 2, mb: 1, bgcolor: 'info.lighter' }}>
                      <Typography variant="body2">
                        <strong>Reviewer {idx + 1}:</strong> Score: {review.score}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">{review.feedback}</Typography>
                    </Paper>
                  ))}
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2, bgcolor: 'grey.50' }}>
          <Button onClick={() => setGradeDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleGradeSubmission} variant="contained" startIcon={<Grade />}>
            Submit Grade
          </Button>
        </DialogActions>
      </Dialog>

      {/* Revoke Confirmation Dialog */}
      <Dialog open={revokeDialogOpen} onClose={() => setRevokeDialogOpen(false)}>
        <DialogTitle sx={{ bgcolor: 'error.main', color: 'white' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Delete /> Revoke Submission
          </Box>
        </DialogTitle>
        <DialogContent sx={{ mt: 2 }}>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This action will delete the submission and notify the student to resubmit.
          </Alert>
          {selectedSubmission && (
            <Box>
              <Typography variant="body1" gutterBottom>
                Are you sure you want to revoke the submission from:
              </Typography>
              <Typography variant="h6" color="primary">
                {selectedSubmission.studentName || 'Unknown Student'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Student will receive a notification to resubmit the assignment.
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setRevokeDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleRevokeSubmission} variant="contained" color="error" startIcon={<Delete />}>
            Revoke Submission
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
    </Box>
  );
};

export default AssignmentSubmissions;
