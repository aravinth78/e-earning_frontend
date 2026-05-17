import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Grid,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Radio,
  RadioGroup,
  FormControlLabel,
  Paper,
  Alert,
  Tabs,
  Tab,
} from '@mui/material';
import QuizIcon from '@mui/icons-material/Quiz';
import Assignment from '@mui/icons-material/Assignment';
import CodeIcon from '@mui/icons-material/Code';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { assignmentAPI, enrollmentAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import CodeEditorComponent from '../components/CodeEditorComponent';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const StudentAssignments = () => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError } = useNotification();
  const [assignments, setAssignments] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  
  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState([]);
  
  // Standard assignment state
  const [submissionContent, setSubmissionContent] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const enrollmentsRes = await enrollmentAPI.getUserEnrollments(user.id);

      const submissionsRes = await assignmentAPI.getMySubmissions();
      setSubmissions(submissionsRes.data);

      const assignmentPromises = enrollmentsRes.data.map((enrollment) =>
        assignmentAPI.getCourseAssignments(enrollment.courseId)
      );
      const assignmentResponses = await Promise.all(assignmentPromises);
      const allAssignments = assignmentResponses.flatMap((res) => res.data);
      setAssignments(allAssignments);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  }, [user.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenSubmitDialog = async (assignment) => {
    try {
      // Fetch assignment with student-specific endpoint to filter hidden test cases
      const response = await assignmentAPI.getAssignmentForStudent(assignment.id);
      const assignmentWithFilteredTestCases = response.data;
      setSelectedAssignment(assignmentWithFilteredTestCases);
      
      if (assignmentWithFilteredTestCases.type === 'QUIZ') {
        setQuizAnswers(new Array(assignmentWithFilteredTestCases.quizQuestions.length).fill(-1));
      }
      
      setSubmitDialogOpen(true);
    } catch (error) {
      console.error('Error fetching assignment:', error);
      showError('Error loading assignment');
    }
  };

  const handleQuizSubmit = async () => {
    try {
      const data = {
        assignmentId: selectedAssignment.id,
        quizAnswers: quizAnswers,
      };

      await assignmentAPI.submitAssignment(data);
      showSuccess('Quiz submitted successfully! Your score has been calculated.');
      setSubmitDialogOpen(false);
      fetchData();
    } catch (error) {
      showError('Error submitting quiz: ' + error.response?.data?.message || error.message);
    }
  };

  const handleCodeSubmit = async (codeData) => {
    try {
      const data = {
        assignmentId: selectedAssignment.id,
        code: codeData.code,
        programmingLanguage: codeData.programmingLanguage,
      };

      await assignmentAPI.submitAssignment(data);
      showSuccess('Code submitted successfully! Auto-grading in progress...');
      setSubmitDialogOpen(false);
      fetchData();
    } catch (error) {
      showError('Error submitting code: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleStandardSubmit = async () => {
    try {
      setUploading(true);
      let fileUrls = [];
      
      // Upload file first if selected
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const uploadRes = await assignmentAPI.uploadSubmissionFile(formData);
        if (uploadRes.data && uploadRes.data.fileUrl) {
           // We might need to ensure backend stores absolute URL or frontend prefixes it
           // Current backend just returns "/uploads/assignments/filename.ext"
           fileUrls.push(uploadRes.data.fileUrl);
        }
      }

      // Submit assignment
      const data = {
        assignmentId: selectedAssignment.id,
        content: submissionContent,
        fileUrls: fileUrls
      };

      await assignmentAPI.submitAssignment(data);
      showSuccess('Assignment submitted successfully!');
      setSubmitDialogOpen(false);
      setSubmissionContent('');
      setSelectedFile(null);
      fetchData();
    } catch (error) {
      showError('Error submitting assignment: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
    }
  };

  const getSubmission = (assignmentId) => {
    return submissions.find((s) => s.assignmentId === assignmentId);
  };

  const isOverdue = (dueDate) => new Date(dueDate) < new Date();

  const pendingAssignments = assignments.filter(
    (a) => !getSubmission(a.id) && !isOverdue(a.dueDate)
  );
  const submittedAssignments = assignments.filter((a) => getSubmission(a.id));
  const overdueAssignments = assignments.filter(
    (a) => !getSubmission(a.id) && isOverdue(a.dueDate)
  );

  const renderQuizInterface = () => (
    <Box sx={{ p: 2 }}>
      <Alert severity="info" sx={{ mb: 3 }}>
        Passing Score: {selectedAssignment.passingScore}% | Total Questions: {selectedAssignment.quizQuestions.length}
      </Alert>

      {selectedAssignment.quizQuestions.map((question, qIndex) => (
        <Paper key={qIndex} elevation={2} sx={{ p: 3, mb: 3, bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
          <Typography variant="h6" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit' }}>
            Question {qIndex + 1} ({question.points} {question.points === 1 ? 'point' : 'points'})
          </Typography>
          <Typography variant="body1" sx={{ mb: 2, fontWeight: 500, color: darkMode ? '#e0e0e0' : 'inherit' }}>
            {question.question}
          </Typography>

          <RadioGroup
            value={quizAnswers[qIndex]}
            onChange={(e) => {
              const newAnswers = [...quizAnswers];
              newAnswers[qIndex] = parseInt(e.target.value);
              setQuizAnswers(newAnswers);
            }}
          >
            {question.options.map((option, oIndex) => (
              <FormControlLabel
                key={oIndex}
                value={oIndex}
                control={<Radio sx={{ color: darkMode ? '#aaa' : 'inherit' }} />}
                label={<span style={{ color: darkMode ? '#e0e0e0' : 'inherit' }}>{option}</span>}
                sx={{
                  border: 1,
                  borderColor: darkMode ? '#444' : 'grey.300',
                  borderRadius: 1,
                  p: 1,
                  mb: 1,
                  '&:hover': { bgcolor: darkMode ? '#2d2d44' : 'grey.50' },
                }}
              />
            ))}
          </RadioGroup>
        </Paper>
      ))}

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
        <Typography variant="body2" color="text.secondary">
          Answered: {quizAnswers.filter(a => a !== -1).length} / {selectedAssignment.quizQuestions.length}
        </Typography>
        <Button
          variant="contained"
          onClick={handleQuizSubmit}
          disabled={quizAnswers.some(a => a === -1)}
          size="large"
        >
          Submit Quiz
        </Button>
      </Box>
    </Box>
  );

  const renderStandardInterface = () => (
    <Box sx={{ p: 3 }}>
      <Typography variant="body1" sx={{ mb: 3, color: darkMode ? '#e0e0e0' : 'text.secondary' }}>
        {selectedAssignment.description}
      </Typography>

      <Typography variant="subtitle2" sx={{ mb: 1, color: darkMode ? '#aaa' : 'text.secondary', fontWeight: 'bold' }}>
        Your Submission Text:
      </Typography>
      <TextField
        fullWidth
        multiline
        rows={6}
        variant="outlined"
        placeholder="Type your answer here..."
        value={submissionContent}
        onChange={(e) => setSubmissionContent(e.target.value)}
        sx={{ mb: 3, bgcolor: darkMode ? '#2a2a3d' : '#f5f7fa', '& .MuiOutlinedInput-root': { color: darkMode ? '#fff' : 'inherit' } }}
      />

      <Typography variant="subtitle2" sx={{ mb: 1, color: darkMode ? '#aaa' : 'text.secondary', fontWeight: 'bold' }}>
        Attach File (Optional):
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
        <Button
          variant="outlined"
          component="label"
          startIcon={<Assignment />}
          sx={{ borderRadius: 2 }}
        >
          {selectedFile ? 'Change File' : 'Select File'}
          <input
            type="file"
            hidden
            onChange={handleFileChange}
          />
        </Button>
        {selectedFile && (
          <Typography variant="body2" sx={{ color: darkMode ? '#43e97b' : 'success.main', fontWeight: 600 }}>
            {selectedFile.name}
          </Typography>
        )}
      </Box>

      <Button
        variant="contained"
        fullWidth
        size="large"
        onClick={handleStandardSubmit}
        disabled={uploading || (!submissionContent.trim() && !selectedFile)}
        sx={{
          py: 1.5,
          fontWeight: 700,
          borderRadius: 2,
          background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
          color: 'white',
          '&:hover': {
            background: 'linear-gradient(135deg, #38ef7d 0%, #11998e 100%)',
          }
        }}
      >
        {uploading ? 'Submitting...' : 'Submit Assignment'}
      </Button>
    </Box>
  );

  const getTypeIcon = (type) => {
    switch (type) {
      case 'QUIZ':
        return <QuizIcon />;
      case 'CODE':
        return <CodeIcon />;
      default:
        return null;
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)'
    }}>
      {/* Gradient Header */}
      <Box sx={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 40px 40px',
        boxShadow: '0 4px 30px rgba(102, 126, 234, 0.3)'
      }}>
        <Container>
          <Box display="flex" alignItems="center" gap={2}>
            <Assignment sx={{ fontSize: 60, color: 'white' }} />
            <Box>
              <Typography variant="h3" sx={{ color: 'white', fontWeight: 800, mb: 1 }}>
                My Assignments
              </Typography>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Complete your assignments and track progress
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      <Container sx={{ pb: 6 }}>
        {/* Tabs with glassmorphism effect */}
        <Paper sx={{ 
          mb: 4, 
          borderRadius: 3, 
          overflow: 'hidden',
          background: darkMode ? 'rgba(30,30,47,0.95)' : 'rgba(255,255,255,0.95)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
        }}>
          <Tabs 
            value={tabValue} 
            onChange={(e, v) => setTabValue(v)} 
            variant="fullWidth"
            sx={{ 
              '& .MuiTab-root': {
                py: 2,
                fontWeight: 600,
                fontSize: '1rem',
                color: darkMode ? '#aaa' : 'inherit'
              },
              '& .Mui-selected': {
                color: '#f5576c !important'
              },
              '& .MuiTabs-indicator': {
                backgroundColor: '#f5576c',
                height: 3
              }
            }}
          >
            <Tab label={`Pending (${pendingAssignments.length})`} />
            <Tab label={`Submitted (${submittedAssignments.length})`} />
            <Tab label={`Overdue (${overdueAssignments.length})`} />
          </Tabs>
        </Paper>

      {/* Pending Assignments */}
      {tabValue === 0 && (
        <Grid container spacing={3}>
          {pendingAssignments.length === 0 ? (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3, bgcolor: darkMode ? 'rgba(30,30,47,0.9)' : 'rgba(255,255,255,0.9)' }}>
                <CheckCircleIcon sx={{ fontSize: 60, color: '#43e97b', mb: 2 }} />
                <Typography variant="h6" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                  No pending assignments! You're all caught up! 🎉
                </Typography>
              </Paper>
            </Grid>
          ) : (
          pendingAssignments.map((assignment) => (
            <Grid item xs={12} md={6} lg={4} key={assignment.id}>
              <Card sx={{ 
                height: '100%', 
                borderRadius: 4, 
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)', 
                transition: 'all 0.3s ease', 
                background: darkMode ? '#1e1e2f' : 'white',
                border: '2px solid transparent',
                '&:hover': { 
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 40px rgba(240, 147, 251, 0.3)',
                  borderColor: '#f093fb'
                } 
              }}>
                <Box sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  p: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}>
                  {getTypeIcon(assignment.type)}
                  <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
                    {assignment.title}
                  </Typography>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="body2" sx={{ mb: 3, minHeight: 40, color: darkMode ? '#aaa' : 'text.secondary' }}>
                    {assignment.description}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    <Chip
                      label={`Due: ${new Date(assignment.dueDate).toLocaleDateString()}`}
                      color={
                        new Date(assignment.dueDate) - new Date() < 7 * 24 * 60 * 60 * 1000
                          ? 'warning'
                          : 'success'
                      }
                      size="small"
                      sx={{ fontWeight: 600 }}
                    />
                    <Chip label={`${assignment.maxScore} pts`} size="small" sx={{ fontWeight: 600 }} />
                    <Chip label={assignment.type} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
                  </Box>
                  {assignment.type === 'QUIZ' && (
                    <Chip
                      label={`${assignment.quizQuestions?.length || 0} Questions`}
                      size="small"
                      icon={<QuizIcon />}
                      sx={{ mb: 2, bgcolor: '#e3f2fd' }}
                    />
                  )}
                  {assignment.type === 'CODE' && (
                    <Chip
                      label={`${assignment.allowedLanguages?.join(', ') || 'Multiple'} Languages`}
                      size="small"
                      icon={<CodeIcon />}
                      sx={{ mb: 2, bgcolor: '#fce4ec' }}
                    />
                  )}
                  <Button
                    variant="contained"
                    fullWidth
                    onClick={() => handleOpenSubmitDialog(assignment)}
                    size="large"
                    sx={{ 
                      borderRadius: 3,
                      py: 1.5,
                      fontWeight: 700,
                      fontSize: '1rem',
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      boxShadow: '0 4px 15px rgba(240, 147, 251, 0.4)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)',
                        boxShadow: '0 6px 20px rgba(240, 147, 251, 0.5)'
                      }
                    }}
                  >
                    START ASSIGNMENT
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          )))}
        </Grid>
      )}

      {/* Submitted Assignments */}
      {tabValue === 1 && (
        <Grid container spacing={3}>
          {submittedAssignments.length === 0 ? (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3, bgcolor: darkMode ? 'rgba(30,30,47,0.9)' : 'rgba(255,255,255,0.9)' }}>
                <QuizIcon sx={{ fontSize: 60, color: '#667eea', mb: 2 }} />
                <Typography variant="h6" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                  No submitted assignments yet. Start working on your pending tasks!
                </Typography>
              </Paper>
            </Grid>
          ) : (
          submittedAssignments.map((assignment) => {
            const submission = getSubmission(assignment.id);
            return (
              <Grid item xs={12} md={6} key={assignment.id}>
                <Card sx={{ 
                  borderRadius: 4, 
                  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                  background: darkMode ? '#1e1e2f' : 'white',
                  overflow: 'hidden'
                }}>
                  <Box sx={{
                    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                    p: 2,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1
                  }}>
                    <CheckCircleIcon sx={{ color: 'white' }} />
                    <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
                      {assignment.title}
                    </Typography>
                  </Box>
                  <CardContent sx={{ p: 3 }}>
                    <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary', mb: 2 }}>
                      📅 Submitted: {new Date(submission.submittedAt).toLocaleString()}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                      <Chip
                        label={submission.status}
                        color={submission.autoGraded ? 'success' : 'primary'}
                        size="small"
                        icon={submission.autoGraded ? <CheckCircleIcon /> : null}
                        sx={{ fontWeight: 600 }}
                      />
                      {submission.score !== null && (
                        <Chip
                          label={`Score: ${submission.score}/${assignment.maxScore}`}
                          color={submission.score >= assignment.passingScore ? 'success' : 'error'}
                          size="small"
                          sx={{ fontWeight: 600 }}
                        />
                      )}
                      {assignment.type === 'CODE' && submission.passedTests !== undefined && (
                        <Chip
                          label={`${submission.passedTests}/${submission.totalTests} Tests Passed`}
                          size="small"
                          sx={{ fontWeight: 600, bgcolor: '#e3f2fd' }}
                        />
                      )}
                    </Box>
                    {submission.teacherFeedback && (
                      <Paper variant="outlined" sx={{ p: 2, bgcolor: darkMode ? '#2a2a3d' : '#f5f7fa', borderRadius: 2 }}>
                        <Typography variant="subtitle2" fontWeight="bold" gutterBottom color="primary">
                          💬 Teacher Feedback:
                        </Typography>
                        <Typography variant="body2" sx={{ color: darkMode ? '#ddd' : 'inherit' }}>{submission.teacherFeedback}</Typography>
                      </Paper>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            );
          }))}
        </Grid>
      )}

      {/* Overdue Assignments */}
      {tabValue === 2 && (
        <Grid container spacing={3}>
          {overdueAssignments.length === 0 ? (
            <Grid item xs={12}>
              <Paper sx={{ p: 4, textAlign: 'center', borderRadius: 3, bgcolor: darkMode ? 'rgba(30,30,47,0.9)' : 'rgba(255,255,255,0.9)' }}>
                <CheckCircleIcon sx={{ fontSize: 60, color: '#43e97b', mb: 2 }} />
                <Typography variant="h6" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                  No overdue assignments! Great job staying on track! 👏
                </Typography>
              </Paper>
            </Grid>
          ) : (
          overdueAssignments.map((assignment) => (
            <Grid item xs={12} md={6} key={assignment.id}>
              <Card sx={{ 
                borderRadius: 4, 
                overflow: 'hidden',
                boxShadow: '0 8px 32px rgba(244, 67, 54, 0.2)',
                background: darkMode ? '#1e1e2f' : 'white'
              }}>
                <Box sx={{
                  background: 'linear-gradient(135deg, #f44336 0%, #ff5722 100%)',
                  p: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}>
                  <Typography variant="h6" fontWeight="bold" sx={{ color: 'white' }}>
                    ⚠️ {assignment.title}
                  </Typography>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="body2" sx={{ mb: 2, color: darkMode ? '#aaa' : 'text.secondary' }}>
                    {assignment.description}
                  </Typography>
                  <Chip
                    label={`Due: ${new Date(assignment.dueDate).toLocaleDateString()}`}
                    color="error"
                    size="small"
                    sx={{ fontWeight: 600 }}
                  />
                  {assignment.allowLateSubmission && (
                    <Button
                      variant="outlined"
                      color="warning"
                      fullWidth
                      onClick={() => handleOpenSubmitDialog(assignment)}
                      sx={{ mt: 2, borderRadius: 2 }}
                    >
                      Submit Late
                    </Button>
                  )}
                </CardContent>
              </Card>
            </Grid>
          )))}
        </Grid>
      )}
      </Container>

      {/* Submit Dialog */}
      <Dialog
        open={submitDialogOpen}
        onClose={() => setSubmitDialogOpen(false)}
        maxWidth={selectedAssignment?.type === 'CODE' ? 'xl' : 'md'}
        fullWidth
        fullScreen={selectedAssignment?.type === 'CODE'}
        PaperProps={{
          sx: { borderRadius: selectedAssignment?.type === 'CODE' ? 0 : 3 }
        }}
      >
        <DialogTitle sx={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
          color: 'white', 
          display: 'flex', 
          alignItems: 'center', 
          gap: 1,
          py: 2
        }}>
          {selectedAssignment && getTypeIcon(selectedAssignment.type)}
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {selectedAssignment?.title}
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ p: 0, bgcolor: darkMode ? '#16213e' : '#fff' }}>
          {selectedAssignment && (
            <>
              {selectedAssignment.type === 'QUIZ' && renderQuizInterface()}
              {selectedAssignment.type === 'CODE' && (
                <CodeEditorComponent
                  assignment={selectedAssignment}
                  onSubmit={handleCodeSubmit}
                />
              {selectedAssignment.type !== 'QUIZ' && selectedAssignment.type !== 'CODE' && renderStandardInterface()}
            </>
          )}
        </DialogContent>
        {selectedAssignment?.type !== 'CODE' && selectedAssignment?.type !== 'QUIZ' && (
          <DialogActions sx={{ p: 2, bgcolor: darkMode ? '#1a1a2e' : 'grey.50' }}>
            <Button onClick={() => setSubmitDialogOpen(false)} sx={{ fontWeight: 600 }}>Cancel</Button>
          </DialogActions>
        )}
      </Dialog>
    </Box>
  );
};

export default StudentAssignments;
