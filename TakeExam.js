import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Paper, Typography, Button, Box, Grid, Card, CardContent,
  Radio, RadioGroup, FormControlLabel, FormControl, TextField, Chip,
  LinearProgress, Dialog, DialogTitle, DialogContent, DialogActions,
  Alert, IconButton, Divider, CircularProgress, Select, MenuItem, InputLabel,
  Tabs, Tab, Collapse, Tooltip
} from '@mui/material';
import {
  Timer, Warning, CheckCircle, Send, Code, QuizOutlined,
  TextFields, Videocam, NavigateBefore, NavigateNext, Flag,
  PlayArrow, CheckBox, CheckBoxOutlineBlank, ExpandMore, ExpandLess,
  Cancel, LockOutlined, LockOpen
} from '@mui/icons-material';
import { examAPI, examSubmissionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import CameraProctor from '../components/CameraProctor';

const TakeExam = () => {
  const { examId, submissionId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  
  const [exam, setExam] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set());
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [warningDialogOpen, setWarningDialogOpen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [proctoringLogs, setProctoringLogs] = useState([]);
  const [examEnded, setExamEnded] = useState(false);
  const [proctorDialogOpen, setProctorDialogOpen] = useState(false);
  const [examReady, setExamReady] = useState(false); // New state to track when exam is ready
  const [codeRunResults, setCodeRunResults] = useState({}); // Store run results per question
  const [runningCode, setRunningCode] = useState({}); // Track which questions are running code
  const [activeTestTab, setActiveTestTab] = useState({}); // Track active tab for test results
  const [expandedTestCases, setExpandedTestCases] = useState({}); // Track expanded test cases
  
  const examContainerRef = useRef(null);
  const timerRef = useRef(null);
  const isSubmittingRef = useRef(false); // Ref to prevent double submission
  const answersRef = useRef(answers); // Ref to hold latest answers
  const proctoringLogsRef = useRef([]); // Ref to hold latest proctoring logs
  const warningCountRef = useRef(0);
  const examEndedRef = useRef(examEnded);
  const examReadyRef = useRef(examReady);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    proctoringLogsRef.current = proctoringLogs;
  }, [proctoringLogs]);

  useEffect(() => {
    warningCountRef.current = warningCount;
  }, [warningCount]);

  useEffect(() => {
    examEndedRef.current = examEnded;
    examReadyRef.current = examReady;
  }, [examEnded, examReady]);

  // Handle SPA navigation (exiting page without submitting)
  useEffect(() => {
    return () => {
      if (examReadyRef.current && !examEndedRef.current && !isSubmittingRef.current) {
        isSubmittingRef.current = true;
        const currentAnswers = answersRef.current;
        const answersArray = Object.values(currentAnswers).map(ans => ({
          questionId: ans.questionId,
          questionType: ans.questionType,
          selectedOptionIndex: ans.selectedOptionIndex,
          textAnswer: ans.textAnswer,
          codeSubmission: ans.codeSubmission,
          selectedLanguage: ans.selectedLanguage
        }));
        
        const payload = {
          answers: answersArray,
          proctoringLogs: proctoringLogsRef.current,
          totalStrikes: warningCountRef.current
        };
        // Fire and forget submission
        examSubmissionAPI.submitExam(submissionId, payload).catch(e => console.error('Auto-submit on unmount failed:', e));
      }
    };
  }, [submissionId]);

  // Default code templates for coding questions
  const getDefaultCode = (lang) => {
    const templates = {
      java: `public class Solution {
    public static void main(String[] args) {
        // Write your code here
        
    }
}`,
      python: `# Write your code here

def main():
    pass

if __name__ == "__main__":
    main()`,
      javascript: `// Write your code here

function main() {
    
}

main();`,
      c: `#include <stdio.h>

int main() {
    // Write your code here
    
    return 0;
}`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    // Write your code here
    
    return 0;
}`
    };
    return templates[lang] || '// Write your code here\n';
  };

  // Load exam and submission data
  const loadExamData = useCallback(async () => {
    try {
      setLoading(true);
      // Use student endpoint to get exam with filtered hidden test cases
      const examResponse = await examAPI.getExamForStudent(examId);
      setExam(examResponse.data);
      
      // Get submission details
      const subResponse = await examSubmissionAPI.getSubmission(submissionId);
      setSubmission(subResponse.data);
      
      // Calculate remaining time
      const startTime = new Date(subResponse.data.startedAt);
      const durationMs = examResponse.data.durationMinutes * 60 * 1000;
      const endTime = new Date(startTime.getTime() + durationMs);
      const remaining = Math.max(0, Math.floor((endTime - new Date()) / 1000));
      setTimeRemaining(remaining);
      
      // Initialize answers if resuming
      if (subResponse.data.answers && subResponse.data.answers.length > 0) {
        const savedAnswers = {};
        subResponse.data.answers.forEach(ans => {
          savedAnswers[ans.questionId] = ans;
        });
        setAnswers(savedAnswers);
      }
      
      // show proctor dialog if GMeet link exists
      if (examResponse.data.meetLink) {
        setProctorDialogOpen(true);
      }
      
      // Wait for user to click Start Exam to enter fullscreen and set examReady
    } catch (error) {
      console.error('Error loading exam:', error);
      showError('Failed to load exam. Please try again.');
      navigate('/exams');
    } finally {
      setLoading(false);
    }
  }, [examId, submissionId, navigate]);

  useEffect(() => {
    loadExamData();
  }, [loadExamData]);

  // Timer countdown - only start when exam is ready and has valid time
  useEffect(() => {
    if (timeRemaining === null || timeRemaining <= 0 || examEnded || !examReady) return;
    
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          // Use timeout to avoid state update issues
          setTimeout(() => {
            if (!isSubmittingRef.current) {
              handleAutoSubmit();
            }
          }, 100);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [timeRemaining, examEnded, examReady]);

  // Security measures - prevent navigation, copy, paste, right-click
  // Only activate after exam is ready to prevent false triggers on page load
  useEffect(() => {
    if (!examReady) return; // Don't set up security until exam is ready
    
    const handleBeforeUnload = (e) => {
      if (!examEnded) {
        e.preventDefault();
        e.returnValue = 'You are in the middle of an exam. Are you sure you want to leave?';
        return e.returnValue;
      }
    };

    const handleVisibilityChange = () => {
      // Only trigger if exam is ready, not ended, and document is actually hidden
      if (document.hidden && !examEnded && examReady) {
        setProctoringLogs(prev => [...prev, { timestamp: new Date().toISOString(), reason: 'Tab switched' }]);
        setWarningCount(prev => {
          const newCount = prev + 1;
          if (newCount >= 3) {
            if (!isSubmittingRef.current) {
              setTimeout(() => {
                handleAutoSubmit();
                showWarning('Exam auto-submitted due to multiple tab switches.');
              }, 100);
            }
          } else {
            setWarningDialogOpen(true);
          }
          return newCount;
        });
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      return false;
    };

    const handleCopy = (e) => {
      e.preventDefault();
      return false;
    };

    const handlePaste = (e) => {
      // Allow paste only in coding questions text area
      const activeElement = document.activeElement;
      if (activeElement && activeElement.tagName === 'TEXTAREA' && activeElement.closest('.code-editor-container')) {
        return; // Allow paste in code editor
      }
      e.preventDefault();
      return false;
    };

    const handleCut = (e) => {
      e.preventDefault();
      return false;
    };

    const handleKeyDown = (e) => {
      // Prevent common shortcuts
      if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x', 'a', 'p', 's'].includes(e.key.toLowerCase())) {
        // Allow in code editor textarea
        const activeElement = document.activeElement;
        if (activeElement && activeElement.tagName === 'TEXTAREA' && activeElement.closest('.code-editor-container')) {
          return;
        }
        e.preventDefault();
        return false;
      }
      // Prevent F12, Ctrl+Shift+I (Developer tools)
      if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && e.key === 'I')) {
        e.preventDefault();
        return false;
      }
    };

    // Disable text selection
    const handleSelectStart = (e) => {
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT')) {
        return;
      }
      e.preventDefault();
      return false;
    };

    const handleFullscreenChange = () => {
      // If the document is no longer in fullscreen, close the exam and give a strike
      if (!document.fullscreenElement && !examEnded && examReady) {
        setExamReady(false);
        setProctoringLogs(prev => [...prev, { timestamp: new Date().toISOString(), reason: 'Exited Full Screen' }]);
        setWarningCount(prev => {
          const newCount = prev + 1;
          if (newCount >= 3) {
            if (!isSubmittingRef.current) {
              setTimeout(() => {
                handleAutoSubmit();
                showWarning('Exam auto-submitted due to exiting full-screen mode.');
              }, 100);
            }
          } else {
            setWarningDialogOpen(true);
          }
          return newCount;
        });
      }
    };

    // Add event listeners
    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    document.addEventListener('cut', handleCut);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('selectstart', handleSelectStart);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange);

    // Fullscreen is now handled by the Start Exam button click

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      document.removeEventListener('cut', handleCut);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('selectstart', handleSelectStart);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
      
      // Exit fullscreen
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, [examEnded, examReady]);

  const handleAutoSubmit = async () => {
    // Prevent multiple auto-submits
    if (examEnded || isSubmittingRef.current || !examReady) return;
    isSubmittingRef.current = true;
    setExamEnded(true);
    await handleSubmitExam(true);
  };

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerChange = (questionId, value, type = 'quiz') => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: {
        questionId,
        questionType: type,
        ...(type === 'QUIZ' ? { selectedOptionIndex: value } : {}),
        ...(type === 'CODING' ? { codeSubmission: value.code, selectedLanguage: value.language } : {}),
        ...(type === 'TEXT' ? { textAnswer: value } : {})
      }
    }));
  };

  const toggleFlagQuestion = (index) => {
    setFlaggedQuestions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  // Handle Run Code - HackerRank style
  const handleRunCode = async (questionId) => {
    const answer = answers[questionId];
    if (!answer?.codeSubmission) {
      showWarning('Please write some code before running.');
      return;
    }

    const question = exam.questions.find(q => q.id === questionId);
    if (!question?.testCases || question.testCases.length === 0) {
      showWarning('No test cases available for this question.');
      return;
    }

    setRunningCode(prev => ({ ...prev, [questionId]: true }));

    try {
      const response = await examSubmissionAPI.runCode({
        examId: exam.id,
        questionId,
        code: answer.codeSubmission,
        language: answer.selectedLanguage || question.allowedLanguages?.[0] || 'java'
      });

      setCodeRunResults(prev => ({ ...prev, [questionId]: response.data }));
      setActiveTestTab(prev => ({ ...prev, [questionId]: 0 }));
    } catch (error) {
      console.error('Error running code:', error);
      setCodeRunResults(prev => ({ 
        ...prev, 
        [questionId]: { 
          error: error.response?.data?.message || 'Failed to run code. Please try again.'
        } 
      }));
    } finally {
      setRunningCode(prev => ({ ...prev, [questionId]: false }));
    }
  };

  const toggleTestCaseExpand = (questionId, index) => {
    const key = `${questionId}-${index}`;
    setExpandedTestCases(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const handleSubmitExam = async (isAutoSubmit = false) => {
    try {
      setSubmitting(true);
      
      const currentAnswers = answersRef.current;
      const answersArray = Object.values(currentAnswers).map(ans => ({
        questionId: ans.questionId,
        questionType: ans.questionType,
        selectedOptionIndex: ans.selectedOptionIndex,
        textAnswer: ans.textAnswer,
        codeSubmission: ans.codeSubmission,
        selectedLanguage: ans.selectedLanguage
      }));
      
      const payload = {
        answers: answersArray,
        proctoringLogs: proctoringLogsRef.current,
        totalStrikes: warningCountRef.current
      };
      
      await examSubmissionAPI.submitExam(submissionId, payload);
      
      setExamEnded(true);
      clearInterval(timerRef.current);
      
      showSuccess(isAutoSubmit ? 'Exam auto-submitted!' : 'Exam submitted successfully!');
      navigate('/dashboard');
    } catch (error) {
      console.error('Error submitting exam:', error);
      showError('Failed to submit exam: ' + (error.response?.data?.message || error.message));
    } finally {
      setSubmitting(false);
      setConfirmSubmitOpen(false);
    }
  };

  const currentQuestion = exam?.questions?.[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = exam?.questions?.length || 0;
  const progress = totalQuestions > 0 ? (answeredCount / totalQuestions) * 100 : 0;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: darkMode ? '#1a1a2e' : '#f5f7fa' }}>
        <CircularProgress sx={{ color: '#4facfe' }} />
      </Box>
    );
  }

  if (!exam || !submission) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <Alert severity="error">Failed to load exam data</Alert>
      </Box>
    );
  }

  const handleStartExam = () => {
    try {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch((err) => console.log('Fullscreen error:', err));
      }
    } catch (err) {
      console.log('Fullscreen not available');
    }
    setExamReady(true);
  };

  if (!examReady) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', bgcolor: darkMode ? '#1a1a2e' : '#f5f7fa', p: 4, textAlign: 'center' }}>
        <Warning sx={{ fontSize: 80, color: '#ff9800', mb: 2 }} />
        <Typography variant="h4" sx={{ fontWeight: 800, color: darkMode ? 'white' : '#1a1a2e', mb: 2 }}>
          Ready to Start Exam?
        </Typography>
        <Typography variant="body1" sx={{ color: darkMode ? 'rgba(255,255,255,0.7)' : 'text.secondary', maxWidth: 600, mb: 4 }}>
          This exam requires FULL SCREEN MODE. Once you start:
          <br /><br />
          ⚠️ <b>Do not exit full screen.</b><br />
          ⚠️ <b>Do not switch tabs or windows.</b><br />
          ⚠️ <b>Do not attempt to navigate back or leave the page.</b><br />
          <br />
          Doing any of the above will result in the exam being <b>automatically submitted</b> immediately.
        </Typography>
        <Button 
          variant="contained" 
          size="large" 
          onClick={handleStartExam}
          sx={{ 
            py: 1.5, px: 6, fontSize: '1.2rem', fontWeight: 800,
            background: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
            color: '#1a1a2e',
            '&:hover': { transform: 'scale(1.05)' },
            transition: 'transform 0.2s'
          }}
        >
          Enter Full Screen & Start Exam
        </Button>
      </Box>
    );
  }

  return (
    <Box 
      ref={examContainerRef}
      sx={{ 
        minHeight: '100vh', 
        bgcolor: darkMode ? '#0f0f23' : '#f5f7fa',
        color: darkMode ? 'white' : '#1a1a2e',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        MozUserSelect: 'none',
        msUserSelect: 'none'
      }}
    >
      {/* Header - Timer and Info */}
      <Paper 
        elevation={0}
        sx={{ 
          position: 'sticky',
          top: 0,
          zIndex: 1000,
          bgcolor: darkMode ? '#1a1a2e' : '#ffffff',
          borderRadius: 0,
          borderBottom: '2px solid #4facfe',
          py: 2,
          px: 3
        }}
      >
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, color: '#4facfe' }}>
              {exam.title}
            </Typography>
            <Typography variant="body2" sx={{ color: darkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)' }}>
              {user?.name || user?.fullName}
            </Typography>
          </Box>
          
          <Box display="flex" alignItems="center" gap={3}>
            {/* Progress */}
            <Box sx={{ minWidth: 200 }}>
              <Typography variant="caption" sx={{ color: darkMode ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.6)' }}>
                Progress: {answeredCount}/{totalQuestions}
              </Typography>
              <LinearProgress 
                variant="determinate" 
                value={progress} 
                sx={{ 
                  height: 8, 
                  borderRadius: 4,
                  bgcolor: 'rgba(255,255,255,0.1)',
                  '& .MuiLinearProgress-bar': {
                    background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                    borderRadius: 4
                  }
                }}
              />
            </Box>
            
            {/* Timer */}
            <Box 
              sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 1,
                px: 3,
                py: 1,
                borderRadius: 2,
                bgcolor: timeRemaining < 300 ? 'rgba(244, 67, 54, 0.2)' : 'rgba(79, 172, 254, 0.2)',
                border: `2px solid ${timeRemaining < 300 ? '#f44336' : '#4facfe'}`
              }}
            >
              <Timer sx={{ color: timeRemaining < 300 ? '#f44336' : '#4facfe' }} />
              <Typography 
                variant="h5" 
                sx={{ 
                  fontWeight: 700, 
                  fontFamily: 'monospace',
                  color: timeRemaining < 300 ? '#f44336' : '#4facfe'
                }}
              >
                {formatTime(timeRemaining || 0)}
              </Typography>
            </Box>
            
            {/* GMeet Proctor Link */}
            {exam.meetLink && (
              <Button
                variant="outlined"
                startIcon={<Videocam />}
                onClick={() => window.open(exam.meetLink, '_blank')}
                sx={{
                  borderColor: '#43e97b',
                  color: '#43e97b',
                  '&:hover': {
                    borderColor: '#38f9d7',
                    bgcolor: 'rgba(67, 233, 123, 0.1)'
                  }
                }}
              >
                Join Proctor
              </Button>
            )}
          </Box>
        </Box>
      </Paper>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Grid container spacing={3}>
          {/* Question Navigation Panel */}
          <Grid item xs={12} md={3}>
            <Paper sx={{ 
              p: 3, 
              bgcolor: darkMode ? '#1a1a2e' : '#ffffff', 
              borderRadius: 3,
              position: 'sticky',
              top: 100
            }}>
              <Typography variant="h6" sx={{ mb: 2, color: '#4facfe', fontWeight: 700 }}>
                Questions
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {exam.questions.map((q, index) => {
                  const isAnswered = answers[q.id];
                  const isFlagged = flaggedQuestions.has(index);
                  const isCurrent = currentQuestionIndex === index;
                  
                  return (
                    <Button
                      key={q.id}
                      onClick={() => setCurrentQuestionIndex(index)}
                      sx={{
                        minWidth: 45,
                        height: 45,
                        borderRadius: 2,
                        fontWeight: 700,
                        bgcolor: isCurrent ? '#4facfe' : 
                                isAnswered ? 'rgba(67, 233, 123, 0.3)' : 
                                'rgba(255,255,255,0.1)',
                        color: 'white',
                        border: isFlagged ? '2px solid #ff9800' : 'none',
                        '&:hover': {
                          bgcolor: isCurrent ? '#4facfe' : 'rgba(79, 172, 254, 0.3)'
                        }
                      }}
                    >
                      {index + 1}
                    </Button>
                  );
                })}
              </Box>
              
              {/* Legend */}
              <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box sx={{ width: 16, height: 16, bgcolor: '#4facfe', borderRadius: 1 }} />
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Current</Typography>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box sx={{ width: 16, height: 16, bgcolor: 'rgba(67, 233, 123, 0.3)', borderRadius: 1 }} />
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Answered</Typography>
                </Box>
                <Box display="flex" alignItems="center" gap={1}>
                  <Box sx={{ width: 16, height: 16, border: '2px solid #ff9800', borderRadius: 1 }} />
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Flagged</Typography>
                </Box>
              </Box>
              
              <Divider sx={{ my: 3, borderColor: 'rgba(255,255,255,0.1)' }} />
              
              <Button
                fullWidth
                variant="contained"
                startIcon={<Send />}
                onClick={() => setConfirmSubmitOpen(true)}
                disabled={submitting}
                sx={{
                  py: 1.5,
                  background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                  fontWeight: 700,
                  '&:hover': {
                    background: 'linear-gradient(135deg, #38f9d7 0%, #43e97b 100%)'
                  }
                }}
              >
                Submit Exam
              </Button>
            </Paper>
          </Grid>

          {/* Question Content */}
          <Grid item xs={12} md={9}>
            <Paper sx={{ p: 4, bgcolor: darkMode ? '#1a1a2e' : '#ffffff', borderRadius: 3, minHeight: 500 }}>
              {/* Question Header */}
              <Box display="flex" justifyContent="space-between" alignItems="flex-start" mb={3}>
                <Box>
                  <Box display="flex" alignItems="center" gap={2} mb={1}>
                    {currentQuestion.type === 'QUIZ' && <QuizOutlined sx={{ color: '#4facfe' }} />}
                    {currentQuestion.type === 'CODING' && <Code sx={{ color: '#f093fb' }} />}
                    {currentQuestion.type === 'TEXT' && <TextFields sx={{ color: '#43e97b' }} />}
                    <Typography variant="h6" sx={{ color: '#4facfe', fontWeight: 700 }}>
                      Question {currentQuestionIndex + 1}
                    </Typography>
                    <Chip 
                      label={`${currentQuestion.points} marks`}
                      size="small"
                      sx={{ bgcolor: 'rgba(79, 172, 254, 0.2)', color: '#4facfe' }}
                    />
                    <Chip 
                      label={currentQuestion.type}
                      size="small"
                      sx={{ bgcolor: 'rgba(240, 147, 251, 0.2)', color: '#f093fb' }}
                    />
                  </Box>
                </Box>
                
                <IconButton 
                  onClick={() => toggleFlagQuestion(currentQuestionIndex)}
                  sx={{ 
                    color: flaggedQuestions.has(currentQuestionIndex) ? '#ff9800' : 'rgba(255,255,255,0.5)',
                    '&:hover': { color: '#ff9800' }
                  }}
                >
                  <Flag />
                </IconButton>
              </Box>

              {/* Question Text */}
              <Typography 
                variant="body1" 
                sx={{ 
                  mb: 4, 
                  color: 'white', 
                  fontSize: '1.1rem',
                  lineHeight: 1.8,
                  whiteSpace: 'pre-wrap'
                }}
              >
                {currentQuestion.questionText}
              </Typography>

              {/* Answer Input based on question type */}
              {currentQuestion.type === 'QUIZ' && (
                <FormControl component="fieldset" fullWidth>
                  <RadioGroup
                    value={answers[currentQuestion.id]?.selectedOptionIndex ?? ''}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, parseInt(e.target.value), 'QUIZ')}
                  >
                    {currentQuestion.options?.map((option, index) => (
                      <Paper
                        key={index}
                        sx={{
                          p: 2,
                          mb: 2,
                          bgcolor: answers[currentQuestion.id]?.selectedOptionIndex === index 
                            ? 'rgba(79, 172, 254, 0.2)' 
                            : 'rgba(255,255,255,0.05)',
                          borderRadius: 2,
                          border: answers[currentQuestion.id]?.selectedOptionIndex === index 
                            ? '2px solid #4facfe' 
                            : '2px solid transparent',
                          cursor: 'pointer',
                          transition: 'all 0.2s ease',
                          '&:hover': {
                            bgcolor: 'rgba(79, 172, 254, 0.1)',
                            borderColor: 'rgba(79, 172, 254, 0.5)'
                          }
                        }}
                        onClick={() => handleAnswerChange(currentQuestion.id, index, 'QUIZ')}
                      >
                        <FormControlLabel
                          value={index}
                          control={<Radio sx={{ color: '#4facfe', '&.Mui-checked': { color: '#4facfe' } }} />}
                          label={
                            <Typography sx={{ color: 'white' }}>
                              {String.fromCharCode(65 + index)}. {option}
                            </Typography>
                          }
                          sx={{ width: '100%', m: 0 }}
                        />
                      </Paper>
                    ))}
                  </RadioGroup>
                </FormControl>
              )}

              {currentQuestion.type === 'CODING' && (
                <Box className="code-editor-container">
                  <Box sx={{ mb: 2 }}>
                    <Typography variant="subtitle2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                      Select Programming Language:
                    </Typography>
                    <FormControl sx={{ minWidth: 200, mb: 2 }}>
                      <Select
                        value={answers[currentQuestion.id]?.selectedLanguage || currentQuestion.allowedLanguages?.[0] || 'java'}
                        onChange={(e) => handleAnswerChange(currentQuestion.id, { 
                          code: answers[currentQuestion.id]?.codeSubmission || getDefaultCode(e.target.value), 
                          language: e.target.value 
                        }, 'CODING')}
                        sx={{
                          bgcolor: 'rgba(255,255,255,0.05)',
                          color: 'white',
                          '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.2)' },
                          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#4facfe' },
                          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#4facfe' },
                          '& .MuiSelect-icon': { color: 'white' }
                        }}
                      >
                        {currentQuestion.allowedLanguages?.map(lang => (
                          <MenuItem key={lang} value={lang}>{lang.toUpperCase()}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                    <Box display="flex" gap={1} mb={2}>
                      {currentQuestion.allowedLanguages?.map(lang => (
                        <Chip 
                          key={lang} 
                          label={lang.toUpperCase()} 
                          size="small"
                          sx={{ 
                            bgcolor: answers[currentQuestion.id]?.selectedLanguage === lang 
                              ? 'rgba(79, 172, 254, 0.3)' 
                              : 'rgba(240, 147, 251, 0.2)', 
                            color: answers[currentQuestion.id]?.selectedLanguage === lang 
                              ? '#4facfe' 
                              : '#f093fb',
                            border: answers[currentQuestion.id]?.selectedLanguage === lang 
                              ? '1px solid #4facfe' 
                              : 'none'
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                  
                  <TextField
                    fullWidth
                    multiline
                    rows={15}
                    value={answers[currentQuestion.id]?.codeSubmission || getDefaultCode(answers[currentQuestion.id]?.selectedLanguage || currentQuestion.allowedLanguages?.[0] || 'java')}
                    onChange={(e) => handleAnswerChange(currentQuestion.id, { 
                      code: e.target.value, 
                      language: answers[currentQuestion.id]?.selectedLanguage || currentQuestion.allowedLanguages?.[0] || 'java' 
                    }, 'CODING')}
                    placeholder="Write your code here..."
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        bgcolor: '#1e1e3f',
                        color: '#d4d4d4',
                        fontFamily: 'Consolas, Monaco, "Courier New", monospace',
                        fontSize: '14px',
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                        '&:hover fieldset': { borderColor: '#4facfe' },
                        '&.Mui-focused fieldset': { borderColor: '#4facfe' }
                      },
                      '& .MuiInputBase-input': { 
                        color: '#d4d4d4',
                        fontFamily: 'Consolas, Monaco, "Courier New", monospace',
                      }
                    }}
                  />
                  
                  {/* Run Code Button - HackerRank Style */}
                  <Box sx={{ mt: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
                    <Button
                      variant="contained"
                      startIcon={runningCode[currentQuestion.id] ? <CircularProgress size={20} sx={{ color: 'white' }} /> : <PlayArrow />}
                      onClick={() => handleRunCode(currentQuestion.id)}
                      disabled={runningCode[currentQuestion.id]}
                      sx={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        px: 4,
                        py: 1.2,
                        fontWeight: 600,
                        '&:hover': {
                          background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                        },
                        '&.Mui-disabled': {
                          background: 'rgba(102, 126, 234, 0.5)',
                          color: 'rgba(255,255,255,0.7)'
                        }
                      }}
                    >
                      {runningCode[currentQuestion.id] ? 'Running...' : 'Run Code'}
                    </Button>
                    
                    {currentQuestion.testCases && (
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                        {currentQuestion.testCases.filter(tc => !tc.isHidden).length} public test cases, {' '}
                        {currentQuestion.testCases.filter(tc => tc.isHidden).length} hidden test cases
                      </Typography>
                    )}
                  </Box>

                  {/* Test Results Panel - HackerRank Style */}
                  {codeRunResults[currentQuestion.id] && (
                    <Paper sx={{ 
                      mt: 3, 
                      bgcolor: '#161625', 
                      borderRadius: 2,
                      border: '1px solid rgba(255,255,255,0.1)',
                      overflow: 'hidden'
                    }}>
                      {/* Error Message */}
                      {codeRunResults[currentQuestion.id].error && (
                        <Box sx={{ p: 3, bgcolor: 'rgba(244, 67, 54, 0.1)' }}>
                          <Alert severity="error" sx={{ bgcolor: 'transparent', color: '#f44336' }}>
                            {codeRunResults[currentQuestion.id].error}
                          </Alert>
                        </Box>
                      )}

                      {/* Success Results */}
                      {!codeRunResults[currentQuestion.id].error && (
                        <>
                          {/* Summary Header */}
                          <Box sx={{ 
                            p: 2, 
                            bgcolor: codeRunResults[currentQuestion.id].allPassed 
                              ? 'rgba(67, 233, 123, 0.1)' 
                              : 'rgba(244, 67, 54, 0.1)',
                            borderBottom: '1px solid rgba(255,255,255,0.1)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between'
                          }}>
                            <Box display="flex" alignItems="center" gap={2}>
                              {codeRunResults[currentQuestion.id].allPassed ? (
                                <CheckCircle sx={{ color: '#43e97b', fontSize: 28 }} />
                              ) : (
                                <Cancel sx={{ color: '#f44336', fontSize: 28 }} />
                              )}
                              <Typography variant="h6" sx={{ 
                                fontWeight: 700,
                                color: codeRunResults[currentQuestion.id].allPassed ? '#43e97b' : '#f44336'
                              }}>
                                {codeRunResults[currentQuestion.id].allPassed 
                                  ? 'All Test Cases Passed!' 
                                  : 'Some Test Cases Failed'}
                              </Typography>
                            </Box>
                            
                            <Box display="flex" gap={3}>
                              <Chip
                                icon={<LockOpen sx={{ fontSize: 16 }} />}
                                label={`Public: ${codeRunResults[currentQuestion.id].publicPassed}/${codeRunResults[currentQuestion.id].publicTotal}`}
                                sx={{ 
                                  bgcolor: 'rgba(79, 172, 254, 0.2)', 
                                  color: '#4facfe',
                                  fontWeight: 600
                                }}
                              />
                              <Chip
                                icon={<LockOutlined sx={{ fontSize: 16 }} />}
                                label={`Hidden: ${codeRunResults[currentQuestion.id].privatePassed}/${codeRunResults[currentQuestion.id].privateTotal}`}
                                sx={{ 
                                  bgcolor: 'rgba(240, 147, 251, 0.2)', 
                                  color: '#f093fb',
                                  fontWeight: 600
                                }}
                              />
                            </Box>
                          </Box>

                          {/* Tab Navigation */}
                          <Tabs 
                            value={activeTestTab[currentQuestion.id] || 0}
                            onChange={(e, newVal) => setActiveTestTab(prev => ({ ...prev, [currentQuestion.id]: newVal }))}
                            sx={{
                              borderBottom: '1px solid rgba(255,255,255,0.1)',
                              '& .MuiTab-root': { 
                                color: 'rgba(255,255,255,0.6)',
                                '&.Mui-selected': { color: '#4facfe' }
                              },
                              '& .MuiTabs-indicator': { bgcolor: '#4facfe' }
                            }}
                          >
                            <Tab label={`Public Test Cases (${codeRunResults[currentQuestion.id].publicPassed}/${codeRunResults[currentQuestion.id].publicTotal})`} />
                            <Tab label={`Hidden Test Cases (${codeRunResults[currentQuestion.id].privatePassed}/${codeRunResults[currentQuestion.id].privateTotal})`} />
                          </Tabs>

                          {/* Public Test Cases Tab */}
                          {(activeTestTab[currentQuestion.id] || 0) === 0 && (
                            <Box sx={{ p: 2 }}>
                              {codeRunResults[currentQuestion.id].publicTestCases?.length === 0 ? (
                                <Typography sx={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', py: 3 }}>
                                  No public test cases for this question
                                </Typography>
                              ) : (
                                codeRunResults[currentQuestion.id].publicTestCases?.map((tc, idx) => {
                                  const expandKey = `${currentQuestion.id}-public-${idx}`;
                                  return (
                                    <Paper key={idx} sx={{ 
                                      mb: 2, 
                                      bgcolor: tc.passed ? 'rgba(67, 233, 123, 0.05)' : 'rgba(244, 67, 54, 0.05)',
                                      border: `1px solid ${tc.passed ? 'rgba(67, 233, 123, 0.3)' : 'rgba(244, 67, 54, 0.3)'}`,
                                      borderRadius: 2,
                                      overflow: 'hidden'
                                    }}>
                                      {/* Test Case Header */}
                                      <Box 
                                        sx={{ 
                                          p: 2, 
                                          display: 'flex', 
                                          alignItems: 'center', 
                                          justifyContent: 'space-between',
                                          cursor: 'pointer',
                                          '&:hover': { bgcolor: 'rgba(255,255,255,0.02)' }
                                        }}
                                        onClick={() => toggleTestCaseExpand(currentQuestion.id, `public-${idx}`)}
                                      >
                                        <Box display="flex" alignItems="center" gap={2}>
                                          {tc.passed ? (
                                            <CheckCircle sx={{ color: '#43e97b' }} />
                                          ) : (
                                            <Cancel sx={{ color: '#f44336' }} />
                                          )}
                                          <Typography sx={{ fontWeight: 600, color: 'white' }}>
                                            Test Case {idx + 1}
                                          </Typography>
                                          <Chip 
                                            label={tc.passed ? 'PASSED' : 'FAILED'}
                                            size="small"
                                            sx={{ 
                                              bgcolor: tc.passed ? 'rgba(67, 233, 123, 0.2)' : 'rgba(244, 67, 54, 0.2)',
                                              color: tc.passed ? '#43e97b' : '#f44336',
                                              fontWeight: 600
                                            }}
                                          />
                                        </Box>
                                        <IconButton size="small" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                                          {expandedTestCases[expandKey] ? <ExpandLess /> : <ExpandMore />}
                                        </IconButton>
                                      </Box>
                                      
                                      {/* Expanded Details */}
                                      <Collapse in={expandedTestCases[expandKey]}>
                                        <Box sx={{ px: 2, pb: 2 }}>
                                          <Grid container spacing={2}>
                                            <Grid item xs={12} md={4}>
                                              <Typography variant="caption" sx={{ color: '#4facfe', fontWeight: 600 }}>
                                                INPUT
                                              </Typography>
                                              <Paper sx={{ 
                                                mt: 0.5, 
                                                p: 1.5, 
                                                bgcolor: '#1e1e3f', 
                                                fontFamily: 'monospace',
                                                fontSize: '13px',
                                                color: 'white',
                                                borderRadius: 1,
                                                whiteSpace: 'pre-wrap',
                                                wordBreak: 'break-all'
                                              }}>
                                                {tc.input || '(empty)'}
                                              </Paper>
                                            </Grid>
                                            <Grid item xs={12} md={4}>
                                              <Typography variant="caption" sx={{ color: '#43e97b', fontWeight: 600 }}>
                                                EXPECTED OUTPUT
                                              </Typography>
                                              <Paper sx={{ 
                                                mt: 0.5, 
                                                p: 1.5, 
                                                bgcolor: '#1e1e3f', 
                                                fontFamily: 'monospace',
                                                fontSize: '13px',
                                                color: 'white',
                                                borderRadius: 1,
                                                whiteSpace: 'pre-wrap',
                                                wordBreak: 'break-all'
                                              }}>
                                                {tc.expectedOutput || '(empty)'}
                                              </Paper>
                                            </Grid>
                                            <Grid item xs={12} md={4}>
                                              <Typography variant="caption" sx={{ color: tc.passed ? '#43e97b' : '#f44336', fontWeight: 600 }}>
                                                YOUR OUTPUT
                                              </Typography>
                                              <Paper sx={{ 
                                                mt: 0.5, 
                                                p: 1.5, 
                                                bgcolor: '#1e1e3f', 
                                                fontFamily: 'monospace',
                                                fontSize: '13px',
                                                color: tc.passed ? '#43e97b' : '#f44336',
                                                borderRadius: 1,
                                                whiteSpace: 'pre-wrap',
                                                wordBreak: 'break-all',
                                                border: `1px solid ${tc.passed ? 'rgba(67, 233, 123, 0.3)' : 'rgba(244, 67, 54, 0.3)'}`
                                              }}>
                                                {tc.actualOutput || '(no output)'}
                                              </Paper>
                                            </Grid>
                                          </Grid>
                                        </Box>
                                      </Collapse>
                                    </Paper>
                                  );
                                })
                              )}
                            </Box>
                          )}

                          {/* Hidden Test Cases Tab */}
                          {(activeTestTab[currentQuestion.id] || 0) === 1 && (
                            <Box sx={{ p: 2 }}>
                              {codeRunResults[currentQuestion.id].privateTestCases?.length === 0 ? (
                                <Typography sx={{ color: 'rgba(255,255,255,0.5)', textAlign: 'center', py: 3 }}>
                                  No hidden test cases for this question
                                </Typography>
                              ) : (
                                <>
                                  <Alert 
                                    severity="info" 
                                    icon={<LockOutlined />}
                                    sx={{ 
                                      mb: 2, 
                                      bgcolor: 'rgba(79, 172, 254, 0.1)', 
                                      color: '#4facfe',
                                      '& .MuiAlert-icon': { color: '#4facfe' }
                                    }}
                                  >
                                    Hidden test cases are used to verify your solution. Input/output details are not shown.
                                  </Alert>
                                  
                                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                                    {codeRunResults[currentQuestion.id].privateTestCases?.map((tc, idx) => (
                                      <Paper key={idx} sx={{ 
                                        p: 2.5, 
                                        minWidth: 150,
                                        bgcolor: tc.passed ? 'rgba(67, 233, 123, 0.1)' : 'rgba(244, 67, 54, 0.1)',
                                        border: `2px solid ${tc.passed ? 'rgba(67, 233, 123, 0.4)' : 'rgba(244, 67, 54, 0.4)'}`,
                                        borderRadius: 2,
                                        textAlign: 'center'
                                      }}>
                                        <Box display="flex" alignItems="center" justifyContent="center" gap={1} mb={1}>
                                          <LockOutlined sx={{ fontSize: 20, color: 'rgba(255,255,255,0.5)' }} />
                                          {tc.passed ? (
                                            <CheckCircle sx={{ color: '#43e97b' }} />
                                          ) : (
                                            <Cancel sx={{ color: '#f44336' }} />
                                          )}
                                        </Box>
                                        <Typography variant="body2" sx={{ 
                                          color: 'white', 
                                          fontWeight: 600 
                                        }}>
                                          Hidden Test {tc.testNumber || idx + 1}
                                        </Typography>
                                        <Chip 
                                          label={tc.passed ? 'PASSED' : 'FAILED'}
                                          size="small"
                                          sx={{ 
                                            mt: 1,
                                            bgcolor: tc.passed ? 'rgba(67, 233, 123, 0.2)' : 'rgba(244, 67, 54, 0.2)',
                                            color: tc.passed ? '#43e97b' : '#f44336',
                                            fontWeight: 600
                                          }}
                                        />
                                      </Paper>
                                    ))}
                                  </Box>
                                </>
                              )}
                            </Box>
                          )}
                        </>
                      )}
                    </Paper>
                  )}
                  
                  {/* Sample Test Cases (shown before running) */}
                  {!codeRunResults[currentQuestion.id] && currentQuestion.testCases && currentQuestion.testCases.filter(tc => !tc.isHidden).length > 0 && (
                    <Box sx={{ mt: 3 }}>
                      <Typography variant="subtitle2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                        <LockOpen sx={{ fontSize: 18 }} />
                        Sample Test Cases (Public)
                      </Typography>
                      {currentQuestion.testCases.filter(tc => !tc.isHidden).map((tc, idx) => (
                        <Paper key={idx} sx={{ 
                          p: 2, 
                          mb: 1, 
                          bgcolor: 'rgba(255,255,255,0.05)', 
                          borderRadius: 2,
                          border: '1px solid rgba(79, 172, 254, 0.2)'
                        }}>
                          <Grid container spacing={2}>
                            <Grid item xs={6}>
                              <Typography variant="caption" sx={{ color: '#4facfe', fontWeight: 600 }}>Input:</Typography>
                              <Typography variant="body2" sx={{ 
                                color: 'white', 
                                fontFamily: 'monospace', 
                                bgcolor: '#1e1e3f',
                                p: 1,
                                borderRadius: 1,
                                mt: 0.5
                              }}>
                                {tc.input}
                              </Typography>
                            </Grid>
                            <Grid item xs={6}>
                              <Typography variant="caption" sx={{ color: '#43e97b', fontWeight: 600 }}>Expected Output:</Typography>
                              <Typography variant="body2" sx={{ 
                                color: 'white', 
                                fontFamily: 'monospace',
                                bgcolor: '#1e1e3f',
                                p: 1,
                                borderRadius: 1,
                                mt: 0.5
                              }}>
                                {tc.expectedOutput}
                              </Typography>
                            </Grid>
                          </Grid>
                        </Paper>
                      ))}
                      
                      {currentQuestion.testCases.filter(tc => tc.isHidden).length > 0 && (
                        <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                          <LockOutlined sx={{ fontSize: 16, color: 'rgba(255,255,255,0.4)' }} />
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.4)' }}>
                            + {currentQuestion.testCases.filter(tc => tc.isHidden).length} hidden test cases
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  )}
                </Box>
              )}

              {currentQuestion.type === 'TEXT' && (
                <TextField
                  fullWidth
                  multiline
                  rows={8}
                  value={answers[currentQuestion.id]?.textAnswer || ''}
                  onChange={(e) => handleAnswerChange(currentQuestion.id, e.target.value, 'TEXT')}
                  placeholder="Type your answer here..."
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      bgcolor: 'rgba(255,255,255,0.05)',
                      color: 'white',
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.2)' },
                      '&:hover fieldset': { borderColor: '#4facfe' },
                      '&.Mui-focused fieldset': { borderColor: '#4facfe' }
                    },
                    '& .MuiInputBase-input': { color: 'white' }
                  }}
                />
              )}

              {/* Navigation Buttons */}
              <Box display="flex" justifyContent="space-between" mt={4}>
                <Button
                  variant="outlined"
                  startIcon={<NavigateBefore />}
                  disabled={currentQuestionIndex === 0}
                  onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                  sx={{
                    borderColor: 'rgba(255,255,255,0.3)',
                    color: 'white',
                    '&:hover': { borderColor: '#4facfe', bgcolor: 'rgba(79, 172, 254, 0.1)' },
                    '&.Mui-disabled': { borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)' }
                  }}
                >
                  Previous
                </Button>
                
                <Button
                  variant="outlined"
                  endIcon={<NavigateNext />}
                  disabled={currentQuestionIndex === totalQuestions - 1}
                  onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                  sx={{
                    borderColor: 'rgba(255,255,255,0.3)',
                    color: 'white',
                    '&:hover': { borderColor: '#4facfe', bgcolor: 'rgba(79, 172, 254, 0.1)' },
                    '&.Mui-disabled': { borderColor: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)' }
                  }}
                >
                  Next
                </Button>
              </Box>
            </Paper>
          </Grid>
        </Grid>
      </Container>

      {/* Confirm Submit Dialog */}
      <Dialog 
        open={confirmSubmitOpen} 
        onClose={() => setConfirmSubmitOpen(false)}
        PaperProps={{ sx: { bgcolor: darkMode ? '#1a1a2e' : '#ffffff', color: darkMode ? 'white' : '#1a1a2e', borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          <CheckCircle sx={{ mr: 1, verticalAlign: 'middle', color: '#43e97b' }} />
          Submit Exam?
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            You have answered {answeredCount} out of {totalQuestions} questions.
          </Typography>
          {answeredCount < totalQuestions && (
            <Alert severity="warning" sx={{ bgcolor: 'rgba(255, 152, 0, 0.1)' }}>
              You have {totalQuestions - answeredCount} unanswered questions!
            </Alert>
          )}
          <Typography sx={{ mt: 2, color: 'rgba(255,255,255,0.7)' }}>
            Are you sure you want to submit? This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            onClick={() => setConfirmSubmitOpen(false)}
            sx={{ color: 'rgba(255,255,255,0.7)' }}
          >
            Cancel
          </Button>
          <Button 
            variant="contained" 
            onClick={() => handleSubmitExam(false)}
            disabled={submitting}
            sx={{
              background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
              fontWeight: 600
            }}
          >
            {submitting ? <CircularProgress size={24} /> : 'Submit'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Warning Dialog - Tab Switch */}
      <Dialog 
        open={warningDialogOpen} 
        onClose={() => setWarningDialogOpen(false)}
        PaperProps={{ sx: { bgcolor: darkMode ? '#1a1a2e' : '#ffffff', color: darkMode ? 'white' : '#1a1a2e', borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: '#f44336' }}>
          <Warning sx={{ mr: 1, verticalAlign: 'middle' }} />
          Warning!
        </DialogTitle>
        <DialogContent>
          <Typography>
            Tab switching detected! This is warning {warningCount} of 3.
          </Typography>
          <Typography sx={{ mt: 2, color: 'rgba(255,255,255,0.7)' }}>
            Your exam will be automatically submitted after 3 warnings.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button 
            variant="contained" 
            onClick={() => setWarningDialogOpen(false)}
            sx={{ background: 'linear-gradient(135deg, #f44336 0%, #ff9800 100%)' }}
          >
            I Understand
          </Button>
        </DialogActions>
      </Dialog>

      {/* Proctor Info Dialog */}
      <Dialog 
        open={proctorDialogOpen} 
        onClose={() => setProctorDialogOpen(false)}
        PaperProps={{ sx: { bgcolor: darkMode ? '#1a1a2e' : '#ffffff', color: darkMode ? 'white' : '#1a1a2e', borderRadius: 3 } }}
      >
        <DialogTitle sx={{ fontWeight: 700 }}>
          <Videocam sx={{ mr: 1, verticalAlign: 'middle', color: '#43e97b' }} />
          Proctored Exam
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ mb: 2 }}>
            This exam is being proctored. Your teacher has provided a Google Meet link for supervision.
          </Typography>
          <Alert severity="info" sx={{ bgcolor: 'rgba(79, 172, 254, 0.1)' }}>
            Please join the Google Meet session before starting the exam. The link is available in the top bar.
          </Alert>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button 
            variant="outlined"
            onClick={() => {
              window.open(exam.meetLink, '_blank');
              setProctorDialogOpen(false);
            }}
            startIcon={<Videocam />}
            sx={{ borderColor: '#43e97b', color: '#43e97b' }}
          >
            Join Google Meet
          </Button>
          <Button 
            variant="contained" 
            onClick={() => setProctorDialogOpen(false)}
            sx={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)' }}
          >
            Continue to Exam
          </Button>
        </DialogActions>
      </Dialog>

      {/* Proctoring Camera */}
      {examReady && !examEnded && (
        <CameraProctor 
          onSuspiciousActivity={(reason) => {
            setProctoringLogs(prev => [...prev, { timestamp: new Date().toISOString(), reason }]);
            setWarningCount(prev => {
              const newCount = prev + 1;
              if (newCount >= 3) {
                if (!isSubmittingRef.current) {
                  setTimeout(() => {
                    handleAutoSubmit();
                    showWarning('Exam auto-submitted due to suspicious webcam activity.');
                  }, 100);
                }
              } else {
                setWarningDialogOpen(true);
              }
              return newCount;
            });
          }}
        />
      )}
    </Box>
  );
};

export default TakeExam;
