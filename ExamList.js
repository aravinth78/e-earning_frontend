import React, { useState, useEffect } from 'react';
import { Container, Grid, Card, CardContent, Typography, Button, Box, Stack, Chip, Skeleton } from '@mui/material';
import { Assignment, Schedule, AttachMoney, TrendingUp, CheckCircle, HourglassEmpty, Visibility, Lock } from '@mui/icons-material';
import { examAPI, examSubmissionAPI } from '../utils/api';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

const ExamList = () => {
  const [exams, setExams] = useState([]);
  const [submissions, setSubmissions] = useState({});
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();

  const loadExams = async () => {
    setLoading(true);
    try {
      console.log('[ExamList] Loading exams for user:', user);
      
      if (user.role === 'STUDENT') {
        // For students: use new college-filtered endpoint
        console.log('[ExamList] Student - using getExamsForStudent endpoint');
        console.log('[ExamList] Student ID:', user.id);
        const response = await examAPI.getExamsForStudent(user.id);
        const studentExams = response.data || [];
        console.log('[ExamList] Received exams from server:', studentExams.length, 'exams');
        console.log('[ExamList] Exam details:', studentExams);
        
        // Backend already filters by published status
        console.log('[ExamList] Setting exams to state');
        setExams(studentExams);
        
        // Load submission status for each exam
        await loadSubmissionStatuses(studentExams);
      } else {
        // For teachers/admin: show all published exams
        console.log('[ExamList] Teacher/Admin - using getAllExams endpoint');
        const response = await examAPI.getAllExams();
        const allExams = response.data || [];
        const publishedExams = allExams.filter(e => e.isPublished);
        console.log('[ExamList] Published exams for teacher/admin:', publishedExams);
        setExams(publishedExams);
      }
    } catch (error) {
      console.error('[ExamList] Error loading exams:', error);
      console.error('[ExamList] Error details:', error.response?.data || error.message);
      setExams([]);
    } finally {
      setLoading(false);
    }
  };

  const loadSubmissionStatuses = async (exams) => {
    if (user.role !== 'STUDENT') return;
    
    const submissionMap = {};
    
    // Load all submissions in parallel for better performance
    const promises = exams.map(async (exam) => {
      try {
        const response = await examSubmissionAPI.getMySubmission(exam.id);
        if (response.data) {
          return { examId: exam.id, submission: response.data };
        }
      } catch (error) {
        // No submission exists or error - ignore silently
        console.log(`No submission for exam ${exam.id}`);
      }
      return null;
    });
    
    const results = await Promise.all(promises);
    results.forEach(result => {
      if (result) {
        submissionMap[result.examId] = result.submission;
      }
    });
    
    setSubmissions(submissionMap);
  };

  useEffect(() => {
    loadExams();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const getExamStatus = (exam) => {
    if (exam.locked || exam.isLocked) {
      return { 
        label: 'Locked', 
        color: 'default', 
        icon: <Lock />,
        disabled: true,
        reason: exam.lockedReason || 'Complete all course modules to unlock.'
      };
    }

    const submission = submissions[exam.id];
    if (!submission) return null;
    
    if (submission.submittedAt) {
      if (submission.resultsPublished) {
        return { 
          label: `Score: ${submission.totalMarks}/${submission.maxMarks}`, 
          color: 'success', 
          icon: <CheckCircle />,
          disabled: true 
        };
      }
      return { 
        label: 'Awaiting Results', 
        color: 'warning', 
        icon: <HourglassEmpty />,
        disabled: true 
      };
    } else if (submission.startedAt) {
      return { 
        label: 'In Progress', 
        color: 'info', 
        icon: <HourglassEmpty />,
        disabled: false,
        resumable: true
      };
    }
    return null;
  };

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
          <Box display="flex" alignItems="center" gap={2}>
            <Assignment sx={{ fontSize: 60, color: 'white' }} />
            <Box>
              <Typography variant="h3" sx={{
                fontWeight: 800,
                color: 'white',
                mb: 1
              }}>
                Available Exams
              </Typography>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                Test your knowledge and earn certifications
              </Typography>
            </Box>
          </Box>
        </Container>
      </Box>

      <Container sx={{ mt: 0, pb: 6 }}>
        <Grid container spacing={4} sx={{ mt: 1 }}>
          {loading && [...Array(6)].map((_, i) => (
            <Grid item xs={12} md={4} key={`exam-skel-${i}`}>
              <Card sx={{ borderRadius: 4, overflow: 'hidden', bgcolor: 'background.paper' }}>
                <Skeleton variant="rectangular" height={140} animation="wave" sx={{ bgcolor: 'rgba(79,172,254,0.1)' }} />
                <CardContent sx={{ p: 3 }}>
                  <Skeleton variant="text" height={28} width="80%" animation="wave" sx={{ mb: 1 }} />
                  <Skeleton variant="text" height={20} animation="wave" />
                  <Skeleton variant="text" height={20} width="55%" animation="wave" sx={{ mb: 2 }} />
                  <Skeleton variant="rounded" height={44} animation="wave" sx={{ borderRadius: 2, bgcolor: 'rgba(79,172,254,0.12)' }} />
                </CardContent>
              </Card>
            </Grid>
          ))}
          {!loading && exams.map((exam) => {
            const status = getExamStatus(exam);
            
            return (
            <Grid item xs={12} md={4} key={exam.id}>
              <Card sx={{
                borderRadius: 4,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                bgcolor: darkMode ? '#1e1e2f' : '#fff',
                border: status?.disabled ? '2px solid #e0e0e0' : '2px solid transparent',
                opacity: status?.disabled ? 0.85 : 1,
                '&:hover': {
                  transform: status?.disabled ? 'none' : 'translateY(-8px)',
                  boxShadow: status?.disabled ? '0 4px 20px rgba(0,0,0,0.08)' : '0 12px 40px rgba(79, 172, 254, 0.3)',
                  borderColor: status?.disabled ? '#e0e0e0' : '#4facfe'
                }
              }}>
                <Box sx={{
                  background: status?.disabled 
                    ? 'linear-gradient(135deg, #b0bec5 0%, #78909c 100%)'
                    : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  p: 3,
                  textAlign: 'center',
                  position: 'relative'
                }}>
                  {status && (
                    <Chip
                      icon={status.icon}
                      label={status.label}
                      color={status.color}
                      size="small"
                      sx={{
                        position: 'absolute',
                        top: 10,
                        right: 10,
                        fontWeight: 600
                      }}
                    />
                  )}
                  <Assignment sx={{ fontSize: 50, color: 'white', mb: 1 }} />
                  <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>
                    {exam.title}
                  </Typography>
                </Box>
                <CardContent sx={{ p: 3, flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                  <Typography variant="body2" gutterBottom sx={{ mb: 3, flexGrow: 1, fontSize: '0.95rem', color: darkMode ? '#aaa' : 'text.secondary' }}>
                    {exam.description}
                  </Typography>
                  
                  {status?.reason && (
                    <Typography variant="body2" sx={{ mb: 2, p: 1.5, borderRadius: 1, bgcolor: darkMode ? 'rgba(255, 152, 0, 0.1)' : '#fff3e0', color: '#ed6c02', fontWeight: 500, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Lock fontSize="small" />
                      {status.reason}
                    </Typography>
                  )}
                  
                  <Stack spacing={2} sx={{ mb: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <AttachMoney sx={{ color: '#43e97b' }} />
                      <Typography variant="body1" sx={{ fontWeight: 600, color: darkMode ? '#e0e0e0' : 'inherit' }}>Fee: ₹{exam.fee}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Schedule sx={{ color: '#667eea' }} />
                      <Typography variant="body1" sx={{ fontWeight: 600, color: darkMode ? '#e0e0e0' : 'inherit' }}>Duration: {exam.durationMinutes} mins</Typography>
                    </Box>
                    {exam.passingScore > 0 && (
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <TrendingUp sx={{ color: '#f5576c' }} />
                        <Typography variant="body1" sx={{ fontWeight: 600, color: darkMode ? '#e0e0e0' : 'inherit' }}>Passing: {exam.passingScore}%</Typography>
                      </Box>
                    )}
                  </Stack>

                  {/* Button based on status */}
                  {status?.disabled ? (
                    <Button
                      variant="outlined"
                      fullWidth
                      startIcon={<Visibility />}
                      onClick={() => navigate(`/exams/${exam.id}`)}
                      sx={{
                        borderRadius: 2,
                        py: 1.5,
                        fontWeight: 600,
                        fontSize: '1rem',
                        textTransform: 'none'
                      }}
                    >
                      {status.label === 'Locked' ? 'Locked' : (status.label === 'Awaiting Results' ? 'View Status' : 'View Results')}
                    </Button>
                  ) : status?.resumable ? (
                    <Button
                      variant="contained"
                      fullWidth
                      onClick={() => navigate(`/take-exam/${exam.id}/${submissions[exam.id]?.id}`)}
                      sx={{
                        borderRadius: 2,
                        py: 1.5,
                        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                        fontWeight: 600,
                        fontSize: '1rem',
                        textTransform: 'none',
                        boxShadow: '0 4px 15px rgba(240, 147, 251, 0.3)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)',
                          boxShadow: '0 6px 20px rgba(240, 147, 251, 0.4)'
                        }
                      }}
                    >
                      Resume Exam →
                    </Button>
                  ) : (
                    <Button
                      variant="contained"
                      fullWidth
                      onClick={() => navigate(`/exams/${exam.id}`)}
                      sx={{
                        borderRadius: 2,
                        py: 1.5,
                        background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                        fontWeight: 600,
                        fontSize: '1rem',
                        textTransform: 'none',
                        boxShadow: '0 4px 15px rgba(79, 172, 254, 0.3)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)',
                          boxShadow: '0 6px 20px rgba(79, 172, 254, 0.4)'
                        }
                      }}
                    >
                      View Details →
                    </Button>
                  )}
                </CardContent>
              </Card>
            </Grid>
          )})}
        </Grid>

        {exams.length === 0 && (
          <Box textAlign="center" py={12} sx={{
            background: darkMode ? 'linear-gradient(135deg, #2d2d44 0%, #1e1e2f 100%)' : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
            borderRadius: 4,
            mt: 2,
            boxShadow: '0 4px 20px rgba(0,0,0,0.08)'
          }}>
            <Assignment sx={{ fontSize: 80, color: '#4facfe', mb: 3 }} />
            <Typography variant="h4" sx={{ mb: 2, fontWeight: 700, color: darkMode ? '#fff' : 'inherit' }}>
              No Exams Available
            </Typography>
            <Typography variant="body1" sx={{ fontSize: '1.1rem', color: darkMode ? '#aaa' : 'text.secondary' }}>
              Check back later for new examination opportunities!
            </Typography>
          </Box>
        )}
      </Container>
    </Box>
  );
};

export default ExamList;
