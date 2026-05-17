import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Paper, Typography, Box, Grid, Card, CardContent, Button,
  Chip, Dialog, DialogTitle, DialogContent, DialogActions, TextField,
  CircularProgress, Alert, Tabs, Tab, Divider, Stack,
  Accordion, AccordionSummary, AccordionDetails, LinearProgress
} from '@mui/material';
import {
  Assignment, CheckCircle, HourglassEmpty, Refresh,
  ExpandMore, Grade, Publish, Code, QuestionAnswer, Quiz, Person,
  AccessTime, Score, Delete, ArrowBack, Edit, Check,
  Security, History, Gavel, Warning, VisibilityOff
} from '@mui/icons-material';
import { examAPI, examSubmissionAPI } from '../utils/api';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const ExamSubmissions = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const [exam, setExam] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [gradeDialogOpen, setGradeDialogOpen] = useState(false);
  const [publishDialogOpen, setPublishDialogOpen] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [gradeData, setGradeData] = useState({ marks: 0, comment: '' });
  const [publishFeedback, setPublishFeedback] = useState('');
  const [tabValue, setTabValue] = useState(0);
  const [actionLoading, setActionLoading] = useState(false);
  const [expandedAccordion, setExpandedAccordion] = useState(null); // Track which accordion is open

  const loadData = useCallback(async (keepExpandedState = false) => {
    try {
      if (!keepExpandedState) {
        setLoading(true);
      }
      
      // Load exam first
      const examRes = await examAPI.getExamById(examId);
      setExam(examRes.data);
      
      // Then load submissions
      try {
        const submissionsRes = await examSubmissionAPI.getSubmissionsByExam(examId);
        setSubmissions(submissionsRes.data || []);
      } catch (submissionError) {
        console.error('Error loading submissions:', submissionError);
        // If 403, the user might not have permission
        if (submissionError.response?.status === 403) {
          showError('You do not have permission to view submissions for this exam.');
        }
        setSubmissions([]);
      }
    } catch (error) {
      console.error('Error loading exam data:', error);
      showError('Error loading exam: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    loadData().then(() => {
      // Check for highlight parameter in URL
      const params = new URLSearchParams(window.location.search);
      const highlightId = params.get('highlight');
      if (highlightId) {
        setExpandedAccordion(highlightId);
        // Optional: scroll to the element
        setTimeout(() => {
          const element = document.getElementById(`submission-${highlightId}`);
          if (element) element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 500);
      }
    });
  }, [loadData]);

  const getStatusChip = (submission) => {
    if (!submission.submittedAt) {
      return <Chip icon={<HourglassEmpty />} label="In Progress" color="warning" size="small" />;
    }
    if (submission.resultsPublished) {
      return <Chip icon={<CheckCircle />} label="Published" color="success" size="small" />;
    }
    if (submission.isGraded) {
      return <Chip icon={<Grade />} label="Graded" color="info" size="small" />;
    }
    return <Chip icon={<HourglassEmpty />} label="Pending Grading" color="warning" size="small" />;
  };

  const getQuestionTypeIcon = (type) => {
    switch (type) {
      case 'QUIZ': return <Quiz color="primary" />;
      case 'CODING': return <Code color="secondary" />;
      case 'TEXT': return <QuestionAnswer color="action" />;
      default: return <Assignment />;
    }
  };

  const getAnswerStatusColor = (status) => {
    switch (status) {
      case 'CORRECT': return 'success';
      case 'INCORRECT': return 'error';
      case 'PARTIAL': return 'warning';
      case 'PENDING_REVIEW': return 'info';
      default: return 'default';
    }
  };

  // Function to grade any question type
  const handleGradeQuestion = (submission, question, answer) => {
    setSelectedSubmission(submission);
    setSelectedQuestion({ ...question, answer });
    setGradeData({ marks: answer.marksAwarded || 0, comment: answer.teacherComment || '' });
    setGradeDialogOpen(true);
  };

  const submitGrade = async () => {
    try {
      setActionLoading(true);
      await examSubmissionAPI.gradeAnswer(
        selectedSubmission.id,
        selectedQuestion.id,
        gradeData.marks,
        gradeData.comment
      );
      setGradeDialogOpen(false);
      await loadData(true); // Keep expanded state
      showSuccess('Grade saved successfully!');
    } catch (error) {
      showError('Error saving grade: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  // Mark entire submission as graded
  const handleMarkAsGraded = async (submission) => {
    try {
      setActionLoading(true);
      await examSubmissionAPI.markAsGraded(submission.id);
      await loadData(true); // Keep expanded state
      showSuccess('Submission marked as graded!');
    } catch (error) {
      showError('Error: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handlePublishResults = (submission) => {
    setSelectedSubmission(submission);
    setPublishFeedback(submission.feedback || '');
    setPublishDialogOpen(true);
  };

  const submitPublishResults = async () => {
    try {
      setActionLoading(true);
      await examSubmissionAPI.publishResults(selectedSubmission.id, publishFeedback);
      setPublishDialogOpen(false);
      await loadData(true); // Keep expanded state
      showSuccess('Results published successfully! Student has been notified.');
    } catch (error) {
      showError('Error publishing results: ' + (error.response?.data?.message || error.message));
    } finally {
      setActionLoading(false);
    }
  };

  const handleRevokeSubmission = (submission) => {
    setSelectedSubmission(submission);
    setRevokeDialogOpen(true);
  };

  const submitRevoke = async () => {
    try {
      setActionLoading(true);
      console.log('Revoking submission:', selectedSubmission.id);
      await examSubmissionAPI.revokeSubmission(selectedSubmission.id);
      setRevokeDialogOpen(false);
      await loadData();
      showSuccess('Submission revoked. Student can now retake the exam.');
    } catch (error) {
      console.error('Error revoking submission:', error);
      let errorMsg = 'Error revoking submission: ';
      if (error.response?.status === 403) {
        errorMsg += 'You do not have permission to revoke submissions. Please ensure you are logged in as a Teacher or Admin.';
      } else if (error.response?.data?.message) {
        errorMsg += error.response.data.message;
      } else {
        errorMsg += error.message;
      }
      showError(errorMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const getFilteredSubmissions = () => {
    switch (tabValue) {
      case 0: return submissions; // All
      case 1: return submissions.filter(s => s.submittedAt && !s.isGraded); // Pending Grading
      case 2: return submissions.filter(s => s.isGraded && !s.resultsPublished); // Graded, Not Published
      case 3: return submissions.filter(s => s.resultsPublished); // Published
      default: return submissions;
    }
  };

  const findQuestionById = (questionId) => {
    return exam?.questions?.find(q => q.id === questionId);
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)', 
      pb: 6 
    }}>
      {/* Header */}
      <Box sx={{
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        py: 4,
        mb: 4
      }}>
        <Container>
          <Button
            startIcon={<ArrowBack />}
            onClick={() => navigate('/teacher/dashboard')}
            sx={{ color: 'white', mb: 2 }}
          >
            Back to Dashboard
          </Button>
          <Box display="flex" alignItems="center" gap={2}>
            <Assignment sx={{ fontSize: 50, color: 'white' }} />
            <Box flexGrow={1}>
              <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>
                {exam?.title} - Submissions
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                {submissions.length} total submissions | {submissions.filter(s => s.submittedAt && !s.isGraded).length} pending grading
              </Typography>
            </Box>
            <Button
              variant="contained"
              startIcon={<Refresh />}
              onClick={loadData}
              sx={{ bgcolor: 'rgba(255,255,255,0.2)', '&:hover': { bgcolor: 'rgba(255,255,255,0.3)' } }}
            >
              Refresh
            </Button>
          </Box>
        </Container>
      </Box>

      <Container>
        {/* Stats Cards */}
        <Grid container spacing={3} sx={{ mb: 4 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white', borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h3" sx={{ fontWeight: 700 }}>{submissions.length}</Typography>
                <Typography>Total Submissions</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white', borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h3" sx={{ fontWeight: 700 }}>
                  {submissions.filter(s => s.submittedAt && !s.isGraded).length}
                </Typography>
                <Typography>Pending Grading</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h3" sx={{ fontWeight: 700 }}>
                  {submissions.filter(s => s.isGraded && !s.resultsPublished).length}
                </Typography>
                <Typography>Ready to Publish</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card sx={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: 'white', borderRadius: 3 }}>
              <CardContent>
                <Typography variant="h3" sx={{ fontWeight: 700 }}>
                  {submissions.filter(s => s.resultsPublished).length}
                </Typography>
                <Typography>Results Published</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        {/* Tabs */}
        <Paper sx={{ borderRadius: 3, mb: 3, bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
          <Tabs 
            value={tabValue} 
            onChange={(e, v) => setTabValue(v)}
            sx={{ 
              borderBottom: 1, 
              borderColor: 'divider',
              '& .MuiTab-root': {
                color: darkMode ? '#aaa' : 'inherit'
              },
              '& .Mui-selected': {
                color: darkMode ? '#667eea' : 'primary.main'
              }
            }}
          >
            <Tab label={`All (${submissions.length})`} />
            <Tab label={`Pending Grading (${submissions.filter(s => s.submittedAt && !s.isGraded).length})`} />
            <Tab label={`Ready to Publish (${submissions.filter(s => s.isGraded && !s.resultsPublished).length})`} />
            <Tab label={`Published (${submissions.filter(s => s.resultsPublished).length})`} />
          </Tabs>
        </Paper>

        {/* Submissions List */}
        {getFilteredSubmissions().length === 0 ? (
          <Alert severity="info" sx={{ borderRadius: 3 }}>
            No submissions found in this category.
          </Alert>
        ) : (
          getFilteredSubmissions().map((submission) => (
            <Accordion 
              key={submission.id} 
              id={`submission-${submission.id}`}
              expanded={expandedAccordion === submission.id}
              onChange={(event, isExpanded) => {
                setExpandedAccordion(isExpanded ? submission.id : null);
              }}
              sx={{ mb: 2, borderRadius: 3, overflow: 'hidden', '&:before': { display: 'none' } }}
            >
              <AccordionSummary expandIcon={<ExpandMore />} sx={{ bgcolor: '#f5f7fa' }}>
                <Box display="flex" alignItems="center" gap={2} width="100%">
                  <Person color="primary" />
                  <Box flexGrow={1}>
                    <Typography variant="h6" sx={{ fontWeight: 600 }}>{submission.studentName}</Typography>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <AccessTime fontSize="small" color="action" />
                      <Typography variant="body2" color="textSecondary">
                        {submission.submittedAt 
                          ? `Submitted: ${new Date(submission.submittedAt).toLocaleString()}`
                          : `Started: ${new Date(submission.startedAt).toLocaleString()} (In Progress)`
                        }
                      </Typography>
                    </Stack>
                  </Box>
                  <Box sx={{ mr: 2 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Score fontSize="small" />
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {submission.totalMarks || submission.autoGradedMarks}/{submission.maxMarks}
                      </Typography>
                    </Stack>
                  </Box>
                  {submission.totalStrikes > 0 && (
                    <Chip 
                      icon={<Security sx={{ fontSize: '1rem !important' }} />} 
                      label={`${submission.totalStrikes} Strikes`} 
                      color="error" 
                      variant="outlined" 
                      size="small" 
                      sx={{ mr: 1, fontWeight: 700, borderColor: 'error.main', color: 'error.main' }} 
                    />
                  )}
                  {getStatusChip(submission)}
                </Box>
              </AccordionSummary>
              <AccordionDetails sx={{ p: 3 }}>
                {/* Progress Bar */}
                <Box sx={{ mb: 3 }}>
                  <Typography variant="body2" color="textSecondary" gutterBottom>
                    Score: {((submission.totalMarks || submission.autoGradedMarks) / submission.maxMarks * 100).toFixed(1)}%
                  </Typography>
                  <LinearProgress 
                    variant="determinate" 
                    value={((submission.totalMarks || submission.autoGradedMarks) / submission.maxMarks * 100)}
                    sx={{ height: 10, borderRadius: 5 }}
                  />
                </Box>

                {/* Action Buttons */}
                <Stack direction="row" spacing={2} sx={{ mb: 3 }} flexWrap="wrap">
                  {/* Mark as Graded button - show when not yet graded */}
                  {submission.submittedAt && !submission.isGraded && (
                    <Button
                      variant="contained"
                      startIcon={<Check />}
                      onClick={() => handleMarkAsGraded(submission)}
                      sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
                    >
                      Mark as Graded
                    </Button>
                  )}
                  
                  {/* Publish Results button - show when graded OR allow teacher to publish anyway */}
                  {submission.submittedAt && !submission.resultsPublished && (
                    <Button
                      variant="contained"
                      startIcon={<Publish />}
                      onClick={() => handlePublishResults(submission)}
                      sx={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' }}
                    >
                      {submission.isGraded ? 'Publish Results' : 'Publish Results (Force)'}
                    </Button>
                  )}
                  
                  <Button
                    variant="outlined"
                    startIcon={<Delete />}
                    color="error"
                    onClick={() => handleRevokeSubmission(submission)}
                  >
                    Revoke (Allow Retake)
                  </Button>
                </Stack>

                {/* Proctoring & Security Report */}
                <Box sx={{ 
                  mb: 4, 
                  p: 3, 
                  borderRadius: 3, 
                  bgcolor: darkMode ? 'rgba(244, 67, 54, 0.05)' : 'rgba(244, 67, 54, 0.02)',
                  border: '1px solid',
                  borderColor: submission.totalStrikes > 0 ? 'error.light' : 'divider'
                }}>
                  <Box display="flex" alignItems="center" gap={1.5} mb={2}>
                    <Security color={submission.totalStrikes > 0 ? "error" : "action"} />
                    <Typography variant="h6" sx={{ fontWeight: 700, color: submission.totalStrikes > 0 ? 'error.main' : 'inherit' }}>
                      Proctoring & Security Report
                    </Typography>
                    {submission.totalStrikes >= 3 && (
                      <Chip label="AUTO-SUBMITTED" color="error" size="small" sx={{ fontWeight: 800 }} />
                    )}
                  </Box>

                  <Grid container spacing={3}>
                    <Grid item xs={12} md={4}>
                      <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 2, bgcolor: 'transparent' }}>
                        <Typography variant="body2" color="textSecondary">Total Security Strikes</Typography>
                        <Typography variant="h4" sx={{ fontWeight: 800, color: submission.totalStrikes > 0 ? 'error.main' : 'success.main' }}>
                          {submission.totalStrikes} / 3
                        </Typography>
                        <LinearProgress 
                          variant="determinate" 
                          value={(submission.totalStrikes / 3) * 100} 
                          color={submission.totalStrikes >= 2 ? "error" : "warning"}
                          sx={{ mt: 1, height: 6, borderRadius: 3 }}
                        />
                      </Paper>
                    </Grid>
                    <Grid item xs={12} md={8}>
                      <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <History fontSize="small" /> Security Event Log
                      </Typography>
                      <Box sx={{ 
                        maxHeight: 200, 
                        overflow: 'auto', 
                        pr: 1,
                        '&::-webkit-scrollbar': { width: 6 },
                        '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(0,0,0,0.1)', borderRadius: 3 }
                      }}>
                        {submission.proctoringLogs && submission.proctoringLogs.length > 0 ? (
                          <Stack spacing={1}>
                            {submission.proctoringLogs.map((log, lIdx) => (
                              <Paper key={lIdx} variant="outlined" sx={{ p: 1.5, borderRadius: 2, borderLeft: '4px solid #f44336' }}>
                                <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{log.reason}</Typography>
                                  <Typography variant="caption" color="textSecondary">
                                    {new Date(log.timestamp).toLocaleTimeString()}
                                  </Typography>
                                </Box>
                              </Paper>
                            ))}
                          </Stack>
                        ) : (
                          <Box sx={{ py: 2, textAlign: 'center' }}>
                            <CheckCircle sx={{ color: 'success.light', mb: 1 }} />
                            <Typography variant="body2" color="textSecondary">No suspicious activity detected.</Typography>
                          </Box>
                        )}
                      </Box>
                    </Grid>
                  </Grid>
                </Box>

                <Divider sx={{ my: 2 }} />

                {/* Answers */}
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600 }}>Answers</Typography>
                
                {submission.answers && submission.answers.length > 0 ? (
                  submission.answers.map((answer, idx) => {
                    const question = findQuestionById(answer.questionId);
                    if (!question) return null;

                    return (
                      <Card key={idx} sx={{ mb: 2, borderRadius: 2, border: '1px solid #e0e0e0' }}>
                        <CardContent>
                          <Box display="flex" alignItems="flex-start" gap={2}>
                            {getQuestionTypeIcon(answer.questionType || question.type)}
                            <Box flexGrow={1}>
                              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                                Q{idx + 1}: {question.questionText}
                              </Typography>
                              <Chip 
                                label={answer.questionType || question.type} 
                                size="small" 
                                sx={{ mt: 1 }}
                              />
                              
                              {/* Show answer based on type */}
                              <Box sx={{ mt: 2, p: 2, bgcolor: '#f5f7fa', borderRadius: 2 }}>
                                {(answer.questionType === 'QUIZ' || question.type === 'QUIZ') && (
                                  <>
                                    <Typography variant="body2" color="textSecondary">Selected Answer:</Typography>
                                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                                      {answer.selectedOptionIndex !== null && question.options 
                                        ? question.options[answer.selectedOptionIndex] 
                                        : 'No answer'}
                                    </Typography>
                                    <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
                                      Correct Answer: {question.options?.[question.correctAnswerIndex]}
                                    </Typography>
                                  </>
                                )}
                                
                                {(answer.questionType === 'CODING' || question.type === 'CODING') && (
                                  <>
                                    <Typography variant="body2" color="textSecondary">
                                      Language: {answer.selectedLanguage || 'Not specified'}
                                    </Typography>
                                    <Box sx={{ 
                                      mt: 1, 
                                      p: 2, 
                                      bgcolor: '#1e1e1e', 
                                      borderRadius: 1,
                                      fontFamily: 'monospace',
                                      fontSize: '0.85rem',
                                      color: '#d4d4d4',
                                      whiteSpace: 'pre-wrap',
                                      maxHeight: 300,
                                      overflow: 'auto'
                                    }}>
                                      {answer.codeSubmission || 'No code submitted'}
                                    </Box>
                                    {answer.testResults && (
                                      <Box sx={{ mt: 2 }}>
                                        <Typography variant="body2" sx={{ fontWeight: 600 }}>Test Results:</Typography>
                                        {answer.testResults.map((test, tIdx) => (
                                          <Box key={tIdx} sx={{ mt: 1, p: 1, bgcolor: test.passed ? '#e8f5e9' : '#ffebee', borderRadius: 1 }}>
                                            <Typography variant="body2">
                                              {test.passed ? '✅' : '❌'} Test Case {tIdx + 1}
                                            </Typography>
                                            <Typography variant="caption" display="block">
                                              Input: {test.input} | Expected: {test.expectedOutput} | Got: {test.actualOutput || 'Error'}
                                            </Typography>
                                          </Box>
                                        ))}
                                      </Box>
                                    )}
                                  </>
                                )}
                                
                                {(answer.questionType === 'TEXT' || question.type === 'TEXT') && (
                                  <>
                                    <Typography variant="body2" color="textSecondary">Student's Answer:</Typography>
                                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                                      {answer.textAnswer || 'No answer provided'}
                                    </Typography>
                                    {answer.teacherComment && (
                                      <Box sx={{ mt: 2, p: 2, bgcolor: '#fff3e0', borderRadius: 1 }}>
                                        <Typography variant="body2" color="textSecondary">Teacher's Comment:</Typography>
                                        <Typography variant="body1">{answer.teacherComment}</Typography>
                                      </Box>
                                    )}
                                  </>
                                )}
                              </Box>
                            </Box>
                            
                            {/* Marks & Grading */}
                            <Box sx={{ textAlign: 'right', minWidth: 140 }}>
                              <Chip 
                                label={answer.status || 'PENDING_REVIEW'} 
                                color={getAnswerStatusColor(answer.status)}
                                size="small"
                                sx={{ mb: 1 }}
                              />
                              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                {answer.marksAwarded}/{answer.maxMarks || question.points}
                              </Typography>
                              
                              {/* Edit button for ALL question types */}
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<Edit />}
                                onClick={() => handleGradeQuestion(submission, question, answer)}
                                sx={{ mt: 1 }}
                              >
                                Edit Marks
                              </Button>
                            </Box>
                          </Box>
                        </CardContent>
                      </Card>
                    );
                  })
                ) : (
                  <Alert severity="info">No answers submitted yet.</Alert>
                )}
              </AccordionDetails>
            </Accordion>
          ))
        )}
      </Container>

      {/* Grade Dialog */}
      <Dialog open={gradeDialogOpen} onClose={() => setGradeDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Edit Marks - {selectedQuestion?.answer?.questionType || selectedQuestion?.type} Question
        </DialogTitle>
        <DialogContent>
          {selectedQuestion && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                {selectedQuestion.questionText}
              </Typography>
              
              <Box sx={{ p: 2, bgcolor: '#f5f7fa', borderRadius: 2, mb: 3 }}>
                <Typography variant="body2" color="textSecondary" gutterBottom>Student's Answer:</Typography>
                
                {/* Show answer based on type */}
                {(selectedQuestion.answer?.questionType === 'QUIZ' || selectedQuestion.type === 'QUIZ') && (
                  <>
                    <Typography variant="body1" sx={{ fontWeight: 600 }}>
                      Selected: {selectedQuestion.answer?.selectedOptionIndex !== null && selectedQuestion.options 
                        ? selectedQuestion.options[selectedQuestion.answer.selectedOptionIndex] 
                        : 'No answer'}
                    </Typography>
                    <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
                      Correct Answer: {selectedQuestion.options?.[selectedQuestion.correctAnswerIndex]}
                    </Typography>
                  </>
                )}
                
                {(selectedQuestion.answer?.questionType === 'CODING' || selectedQuestion.type === 'CODING') && (
                  <>
                    <Typography variant="body2" color="textSecondary">
                      Language: {selectedQuestion.answer?.selectedLanguage || 'Not specified'}
                    </Typography>
                    <Box sx={{ 
                      mt: 1, 
                      p: 2, 
                      bgcolor: '#1e1e1e', 
                      borderRadius: 1,
                      fontFamily: 'monospace',
                      fontSize: '0.85rem',
                      color: '#d4d4d4',
                      whiteSpace: 'pre-wrap',
                      maxHeight: 200,
                      overflow: 'auto'
                    }}>
                      {selectedQuestion.answer?.codeSubmission || 'No code submitted'}
                    </Box>
                    {selectedQuestion.answer?.testResults && (
                      <Box sx={{ mt: 2 }}>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          Test Results: {selectedQuestion.answer.testResults.filter(t => t.passed).length}/{selectedQuestion.answer.testResults.length} passed
                        </Typography>
                      </Box>
                    )}
                  </>
                )}
                
                {(selectedQuestion.answer?.questionType === 'TEXT' || selectedQuestion.type === 'TEXT') && (
                  <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                    {selectedQuestion.answer?.textAnswer || 'No answer provided'}
                  </Typography>
                )}
              </Box>
              
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <TextField
                    label="Marks Awarded"
                    type="number"
                    value={gradeData.marks}
                    onChange={(e) => setGradeData({ ...gradeData, marks: Math.max(0, Math.min(parseInt(e.target.value) || 0, selectedQuestion.points)) })}
                    fullWidth
                    inputProps={{ min: 0, max: selectedQuestion.points }}
                    helperText={`Max marks: ${selectedQuestion.points}`}
                  />
                </Grid>
                <Grid item xs={12} sm={8}>
                  <TextField
                    label="Comment/Feedback (optional)"
                    value={gradeData.comment}
                    onChange={(e) => setGradeData({ ...gradeData, comment: e.target.value })}
                    fullWidth
                    multiline
                    rows={2}
                    placeholder="Add feedback for the student..."
                  />
                </Grid>
              </Grid>
              
              {/* Quick marks buttons */}
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" color="textSecondary" gutterBottom>Quick Set:</Typography>
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="outlined" onClick={() => setGradeData({ ...gradeData, marks: 0 })}>
                    0
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => setGradeData({ ...gradeData, marks: Math.floor(selectedQuestion.points * 0.25) })}>
                    25%
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => setGradeData({ ...gradeData, marks: Math.floor(selectedQuestion.points * 0.5) })}>
                    50%
                  </Button>
                  <Button size="small" variant="outlined" onClick={() => setGradeData({ ...gradeData, marks: Math.floor(selectedQuestion.points * 0.75) })}>
                    75%
                  </Button>
                  <Button size="small" variant="outlined" color="success" onClick={() => setGradeData({ ...gradeData, marks: selectedQuestion.points })}>
                    Full ({selectedQuestion.points})
                  </Button>
                </Stack>
              </Box>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setGradeDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={submitGrade}
            disabled={actionLoading}
            sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
          >
            {actionLoading ? <CircularProgress size={24} /> : 'Save Marks'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Publish Results Dialog */}
      <Dialog open={publishDialogOpen} onClose={() => setPublishDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Publish Results
        </DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2 }}>
            Publishing results will notify the student and make their results visible.
          </Alert>
          
          {selectedSubmission && (
            <Box sx={{ mb: 3, p: 2, bgcolor: '#f5f7fa', borderRadius: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                {selectedSubmission.studentName}
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 700, color: 'primary.main' }}>
                {selectedSubmission.totalMarks}/{selectedSubmission.maxMarks}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                ({((selectedSubmission.totalMarks / selectedSubmission.maxMarks) * 100).toFixed(1)}%)
              </Typography>
            </Box>
          )}
          
          <TextField
            label="Overall Feedback (optional)"
            value={publishFeedback}
            onChange={(e) => setPublishFeedback(e.target.value)}
            fullWidth
            multiline
            rows={4}
            placeholder="Add overall feedback for the student..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPublishDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            onClick={submitPublishResults}
            disabled={actionLoading}
            sx={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)' }}
          >
            {actionLoading ? <CircularProgress size={24} /> : 'Publish Results'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Revoke Dialog */}
      <Dialog open={revokeDialogOpen} onClose={() => setRevokeDialogOpen(false)}>
        <DialogTitle sx={{ fontWeight: 700, color: 'error.main' }}>
          Revoke Submission
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This will delete the student's submission and allow them to retake the exam.
            This action cannot be undone!
          </Alert>
          
          {selectedSubmission && (
            <Typography>
              Are you sure you want to revoke <strong>{selectedSubmission.studentName}</strong>'s submission?
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRevokeDialogOpen(false)}>Cancel</Button>
          <Button 
            variant="contained" 
            color="error"
            onClick={submitRevoke}
            disabled={actionLoading}
          >
            {actionLoading ? <CircularProgress size={24} /> : 'Revoke Submission'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default ExamSubmissions;
