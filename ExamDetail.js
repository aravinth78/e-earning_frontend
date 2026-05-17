import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Paper, Typography, Button, Box, Grid, Card, CardContent, Chip, TextField, Dialog, DialogTitle, DialogContent, DialogActions, Alert, CircularProgress, Divider, Stack } from '@mui/material';
import { Assignment, Schedule, AttachMoney, TrendingUp, EventAvailable, Videocam, CardGiftcard, PlayArrow, CheckCircle, HourglassEmpty, Visibility } from '@mui/icons-material';
import { examAPI, examSubmissionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const ExamDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showError } = useNotification();
  const [exam, setExam] = useState(null);
  const [mySubmission, setMySubmission] = useState(null);
  const [loadingSubmission, setLoadingSubmission] = useState(true);
  const [couponDialogOpen, setCouponDialogOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponError, setCouponError] = useState('');

  const loadExam = useCallback(async () => {
    const response = await examAPI.getExamById(id);
    setExam(response.data);
  }, [id]);

  const loadMySubmission = useCallback(async () => {
    if (user?.role === 'STUDENT') {
      try {
        setLoadingSubmission(true);
        const response = await examSubmissionAPI.getMySubmission(id);
        setMySubmission(response.data);
      } catch (error) {
        // No submission exists
        setMySubmission(null);
      } finally {
        setLoadingSubmission(false);
      }
    } else {
      setLoadingSubmission(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadExam();
    loadMySubmission();
  }, [loadExam, loadMySubmission]);

  const isTeacher = user?.role === 'TEACHER' || user?.role === 'ADMIN';
  const hasSubmitted = mySubmission?.submittedAt != null;
  const resultsPublished = mySubmission?.resultsPublished;

  if (!exam) return <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
    <Typography variant="h5">Loading...</Typography>
  </Box>;

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' 
    }}>
      <Box sx={{
        background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 30px 30px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
      }}>
        <Container>
          <Box display="flex" alignItems="flex-start" gap={3}>
            <Assignment sx={{ fontSize: 70, color: 'white' }} />
            <Box flexGrow={1}>
              <Chip 
                label="Exam Details" 
                sx={{ 
                  mb: 2, 
                  background: 'rgba(255,255,255,0.2)', 
                  color: 'white',
                  fontWeight: 600,
                  backdropFilter: 'blur(10px)'
                }} 
              />
              <Typography variant="h3" sx={{
                fontWeight: 800,
                color: 'white',
                mb: 2
              }}>
                {exam.title}
              </Typography>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)', lineHeight: 1.6 }}>
                {exam.description}
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      <Container sx={{ mt: 0, pb: 6 }}>
        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            <Paper elevation={8} sx={{ 
              p: 4, 
              borderRadius: 4,
              background: darkMode ? '#1e1e2f' : 'white',
              boxShadow: darkMode ? '0 8px 32px rgba(0,0,0,0.3)' : '0 8px 32px rgba(0,0,0,0.1)',
              color: darkMode ? '#fff' : 'inherit'
            }}>
              <Typography variant="h5\" sx={{ fontWeight: 700, mb: 4, color: darkMode ? '#fff' : 'inherit' }}>
                Exam Details
              </Typography>

              <Grid container spacing={3}>
                <Grid item xs={12} sm={6}>
                  <Card sx={{ 
                    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                    color: 'white',
                    borderRadius: 3
                  }}>
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={2}>
                        <AttachMoney sx={{ fontSize: 40 }} />
                        <Box>
                          <Typography variant="body2" sx={{ opacity: 0.9 }}>Exam Fee</Typography>
                          <Typography variant="h4" sx={{ fontWeight: 700 }}>₹{exam.fee}</Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Card sx={{ 
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    color: 'white',
                    borderRadius: 3
                  }}>
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={2}>
                        <Schedule sx={{ fontSize: 40 }} />
                        <Box>
                          <Typography variant="body2" sx={{ opacity: 0.9 }}>Duration</Typography>
                          <Typography variant="h4" sx={{ fontWeight: 700 }}>{exam.durationMinutes} min</Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6}>
                  <Card sx={{ 
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    color: 'white',
                    borderRadius: 3
                  }}>
                    <CardContent>
                      <Box display="flex" alignItems="center" gap={2}>
                        <TrendingUp sx={{ fontSize: 40 }} />
                        <Box>
                          <Typography variant="body2" sx={{ opacity: 0.9 }}>Passing Score</Typography>
                          <Typography variant="h4" sx={{ fontWeight: 700 }}>{exam.passingScore}%</Typography>
                        </Box>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>

                {exam.scheduledAt && (
                  <Grid item xs={12} sm={6}>
                    <Card sx={{ 
                      background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
                      borderRadius: 3
                    }}>
                      <CardContent>
                        <Box display="flex" alignItems="center" gap={2}>
                          <EventAvailable sx={{ fontSize: 40, color: '#764ba2' }} />
                          <Box>
                            <Typography variant="body2" color="textSecondary">Scheduled</Typography>
                            <Typography variant="body1" sx={{ fontWeight: 700, color: '#764ba2' }}>
                              {new Date(exam.scheduledAt).toLocaleString()}
                            </Typography>
                          </Box>
                        </Box>
                      </CardContent>
                    </Card>
                  </Grid>
                )}
              </Grid>

              {/* Student Submission Status */}
              {user?.role === 'STUDENT' && !loadingSubmission && mySubmission && (
                <Box sx={{ mt: 4 }}>
                  {hasSubmitted ? (
                    <Card sx={{ 
                      background: resultsPublished 
                        ? 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
                        : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
                      borderRadius: 3,
                      p: 3
                    }}>
                      <Box display="flex" alignItems="center" gap={2}>
                        {resultsPublished ? (
                          <CheckCircle sx={{ fontSize: 50, color: 'white' }} />
                        ) : (
                          <HourglassEmpty sx={{ fontSize: 50, color: '#764ba2' }} />
                        )}
                        <Box flexGrow={1}>
                          <Typography variant="h5" sx={{ fontWeight: 700, color: resultsPublished ? 'white' : '#764ba2' }}>
                            {resultsPublished ? '✅ Results Published!' : '⏳ Exam Submitted - Awaiting Results'}
                          </Typography>
                          <Typography variant="body1" sx={{ color: resultsPublished ? 'rgba(255,255,255,0.9)' : '#666', mt: 1 }}>
                            {resultsPublished 
                              ? `Your Score: ${mySubmission.totalMarks}/${mySubmission.maxMarks} (${((mySubmission.totalMarks / mySubmission.maxMarks) * 100).toFixed(1)}%)`
                              : 'Your exam has been submitted. Please wait for the teacher to publish your results.'
                            }
                          </Typography>
                          {resultsPublished && mySubmission.feedback && (
                            <Box sx={{ mt: 2, p: 2, bgcolor: 'rgba(255,255,255,0.2)', borderRadius: 2 }}>
                              <Typography variant="body2" sx={{ color: 'white', fontWeight: 600 }}>Teacher's Feedback:</Typography>
                              <Typography variant="body1" sx={{ color: 'white' }}>{mySubmission.feedback}</Typography>
                            </Box>
                          )}
                        </Box>
                        {resultsPublished && (
                          <Chip 
                            label={mySubmission.totalMarks >= (exam.passingMarks || exam.totalMarks * 0.4) ? 'PASSED' : 'FAILED'}
                            sx={{ 
                              bgcolor: mySubmission.totalMarks >= (exam.passingMarks || exam.totalMarks * 0.4) ? '#fff' : '#ffcdd2',
                              color: mySubmission.totalMarks >= (exam.passingMarks || exam.totalMarks * 0.4) ? '#43e97b' : '#c62828',
                              fontWeight: 700,
                              fontSize: '1rem',
                              py: 2,
                              px: 1
                            }}
                          />
                        )}
                      </Box>
                    </Card>
                  ) : mySubmission.startedAt && !mySubmission.submittedAt ? (
                    // Exam in progress
                    <Alert 
                      severity="warning" 
                      sx={{ borderRadius: 2 }}
                      action={
                        <Button 
                          color="inherit" 
                          size="small"
                          onClick={() => navigate(`/take-exam/${exam.id}/${mySubmission.id}`)}
                        >
                          Resume Exam
                        </Button>
                      }
                    >
                      You have an exam in progress. Click to resume.
                    </Alert>
                  ) : null}
                </Box>
              )}

              {/* Teacher Controls */}
              {isTeacher && (
                <Box sx={{ mt: 4 }}>
                  <Divider sx={{ mb: 3 }} />
                  <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, color: '#667eea' }}>
                    📋 Teacher Controls
                  </Typography>
                  <Stack direction="row" spacing={2} flexWrap="wrap">
                    <Button
                      variant="contained"
                      startIcon={<Visibility />}
                      onClick={() => navigate(`/exams/${exam.id}/submissions`)}
                      sx={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        fontWeight: 600
                      }}
                    >
                      View Submissions & Grade
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => navigate(`/exams/${exam.id}/edit`)}
                      sx={{ borderColor: '#667eea', color: '#667eea' }}
                    >
                      Edit Exam
                    </Button>
                  </Stack>
                </Box>
              )}

              {/* Student Action Buttons - Only show if not submitted */}
              {user?.role === 'STUDENT' && !hasSubmitted && (
                <Box mt={4} display="flex" gap={2} flexWrap="wrap">
                  {loadingSubmission ? (
                    <CircularProgress />
                  ) : (
                    <>
                      {/* Show different buttons based on exam fee */}
                      {exam.fee > 0 ? (
                        // Paid exam - show both Register and Have Coupon Code buttons
                        <>
                          {/* Register Button - for payment */}
                          <Button
                            variant="contained"
                            size="large"
                            startIcon={<PlayArrow />}
                            onClick={() => navigate(`/payment/${exam.id}`)}
                            sx={{
                              borderRadius: 2,
                              px: 4,
                              py: 1.5,
                              background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                              fontWeight: 600,
                              fontSize: '1.1rem',
                              textTransform: 'none',
                              boxShadow: '0 4px 15px rgba(67, 233, 123, 0.3)',
                              '&:hover': {
                                background: 'linear-gradient(135deg, #38f9d7 0%, #43e97b 100%)',
                                boxShadow: '0 6px 20px rgba(67, 233, 123, 0.4)'
                              }
                            }}
                          >
                            Register & Pay
                          </Button>

                          {/* Have Coupon Code Button - only show if exam has a coupon code */}
                          {exam.couponCode && (
                            <Button
                              variant="outlined"
                              size="large"
                              startIcon={<CardGiftcard />}
                              onClick={() => setCouponDialogOpen(true)}
                              sx={{
                                borderRadius: 2,
                                px: 4,
                                py: 1.5,
                                borderColor: '#4caf50',
                                color: '#4caf50',
                                fontWeight: 600,
                                fontSize: '1.1rem',
                                textTransform: 'none',
                                '&:hover': {
                                  borderColor: '#45a049',
                                  background: 'rgba(76, 175, 80, 0.1)',
                                }
                              }}
                            >
                              Have Coupon Code
                            </Button>
                          )}
                        </>
                      ) : (
                        // Free exam - direct start (opens in platform)
                        <Button
                          variant="contained"
                          size="large"
                          startIcon={<PlayArrow />}
                          onClick={async () => {
                            try {
                              console.log('Starting free exam:', id);
                              const response = await examSubmissionAPI.startExam(id);
                              
                              if (response.data && response.data.id) {
                                // Navigate to internal exam taking page
                                const isResuming = response.data.startedAt && !response.data.submittedAt;
                                const message = isResuming 
                                  ? 'Resuming your exam session...' 
                                  : 'Starting exam...';
                                
                                console.log(message);
                                
                                // Navigate to internal TakeExam page
                                navigate(`/take-exam/${exam.id}/${response.data.id}`);
                              }
                            } catch (error) {
                              console.error('Error starting exam:', error);
                              const errorMessage = error.response?.data?.message || error.response?.data || error.message || 'Failed to start exam';
                              showError('Error: ' + errorMessage);
                            }
                          }}
                          sx={{
                            borderRadius: 2,
                            px: 4,
                            py: 1.5,
                            background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                            fontWeight: 600,
                            fontSize: '1.1rem',
                            textTransform: 'none',
                            boxShadow: '0 4px 15px rgba(67, 233, 123, 0.3)',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #38f9d7 0%, #43e97b 100%)',
                              boxShadow: '0 6px 20px rgba(67, 233, 123, 0.4)'
                            }
                          }}
                        >
                          Take Exam (Free)
                        </Button>
                      )}

                      {/* Show GMeet link if teacher configured proctoring */}
                      {exam.meetLink && (
                        <Button
                          variant="outlined"
                          size="large"
                          startIcon={<Videocam />}
                          onClick={() => window.open(exam.meetLink, '_blank')}
                          sx={{
                            borderRadius: 2,
                            px: 4,
                            py: 1.5,
                            borderWidth: 2,
                            borderColor: '#667eea',
                            color: '#667eea',
                            fontWeight: 600,
                            fontSize: '1.1rem',
                            textTransform: 'none',
                            '&:hover': {
                              borderWidth: 2,
                              borderColor: '#764ba2',
                              background: 'rgba(102, 126, 234, 0.1)'
                            }
                          }}
                        >
                          Proctor Meet Link
                        </Button>
                      )}
                    </>
                  )}
                </Box>
              )}
            </Paper>
          </Grid>

          <Grid item xs={12} md={4}>
            <Paper elevation={8} sx={{ 
              p: 3, 
              borderRadius: 4,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              boxShadow: '0 8px 32px rgba(102, 126, 234, 0.3)'
            }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 3 }}>
                📝 Quick Info
              </Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5 }}>Total Marks</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>{exam.totalMarks || 100}</Typography>
                </Box>
                <Box>
                  <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5 }}>Passing Marks</Typography>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>{exam.passingMarks || 40}</Typography>
                </Box>
                {exam.fee > 0 && (
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5 }}>Exam Fee</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>₹{exam.fee}</Typography>
                  </Box>
                )}
                {(exam.courseName || exam.courseId) && (
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5 }}>Associated Course</Typography>
                    <Chip 
                      label={exam.courseName || 'Course'}
                      sx={{ 
                        background: 'rgba(255,255,255,0.2)',
                        color: 'white',
                        fontWeight: 600
                      }}
                    />
                  </Box>
                )}
                {exam.meetLink && (
                  <Box>
                    <Typography variant="body2" sx={{ opacity: 0.9, mb: 0.5 }}>Proctoring</Typography>
                    <Chip 
                      icon={<Videocam sx={{ color: 'white !important' }} />}
                      label="Proctored Exam"
                      sx={{ 
                        background: 'rgba(67, 233, 123, 0.3)',
                        color: 'white',
                        fontWeight: 600
                      }}
                    />
                  </Box>
                )}
              </Box>
            </Paper>
          </Grid>
        </Grid>

        {/* Coupon Code Dialog */}
        <Dialog open={couponDialogOpen} onClose={() => setCouponDialogOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ fontWeight: 700, fontSize: '1.5rem' }}>
            🎁 Enter Coupon Code
          </DialogTitle>
          <DialogContent>
            <Box sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="Coupon Code"
                value={couponCode}
                onChange={(e) => {
                  setCouponCode(e.target.value.toUpperCase());
                  setCouponError('');
                }}
                placeholder="Enter your coupon code"
                error={!!couponError}
                helperText={couponError || "Enter the code provided by your teacher"}
                sx={{ mb: 2 }}
              />
              {couponError && (
                <Alert severity="error" sx={{ mt: 2 }}>
                  {couponError}
                </Alert>
              )}
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 2, gap: 1 }}>
            <Button onClick={() => {
              setCouponDialogOpen(false);
              setCouponCode('');
              setCouponError('');
            }}>
              Cancel
            </Button>
            <Button 
              variant="contained" 
              onClick={async () => {
                if (!couponCode.trim()) {
                  setCouponError('Please enter a coupon code');
                  return;
                }
                
                try {
                  console.log('=== COUPON VALIDATION ===');
                  console.log('Validating coupon:', couponCode.trim());
                  console.log('Expected coupon:', exam.couponCode);
                  console.log('Exam ID:', id);
                  console.log('Exam Title:', exam.title);
                  
                  // Send coupon to backend for validation
                  const response = await examSubmissionAPI.startExam(id, couponCode.trim());
                  
                  console.log('✓ Coupon validation successful!');
                  console.log('Response:', response.data);
                  
                  if (response.data && response.data.id) {
                    setCouponDialogOpen(false);
                    setCouponCode('');
                    setCouponError('');
                    
                    // Navigate to internal exam taking page
                    const isResuming = response.data.startedAt && !response.data.submittedAt;
                    const message = isResuming 
                      ? 'Resuming your exam session...' 
                      : 'Coupon applied successfully! Starting exam...';
                    
                    console.log(message);
                    
                    // Navigate to internal TakeExam page
                    navigate(`/take-exam/${exam.id}/${response.data.id}`);
                  }
                } catch (error) {
                  console.error('❌ Error applying coupon:', error);
                  console.error('Error response:', error.response);
                  
                  let errorMessage = 'Failed to validate coupon';
                  
                  if (error.response?.data) {
                    if (typeof error.response.data === 'string') {
                      errorMessage = error.response.data;
                    } else if (error.response.data.message) {
                      errorMessage = error.response.data.message;
                    }
                  } else if (error.message) {
                    errorMessage = error.message;
                  }
                  
                  console.error('Error message:', errorMessage);
                  setCouponError(errorMessage);
                }
              }}
              sx={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                fontWeight: 600
              }}
            >
              Apply Coupon
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default ExamDetail;
