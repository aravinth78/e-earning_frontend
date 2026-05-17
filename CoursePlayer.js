import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Grid, Paper, Typography, Button, List, ListItem, ListItemText, Box, Alert, FormControlLabel, Radio, RadioGroup, Tabs, Tab, Card, CardContent, Divider, Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions } from '@mui/material';
import { VideoLibrary, Description, CheckCircle, Replay, RateReview, Forum, LiveTv, LockOutlined, Quiz, EmojiEvents } from '@mui/icons-material';
import ReactPlayer from 'react-player';
import { courseAPI, enrollmentAPI, chatbotAPI, examAPI, certificateAPI, assignmentAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import ReviewSection from '../components/ReviewSection';
import DiscussionForum from '../components/DiscussionForum';
import LiveSessions from '../components/LiveSessions';
import CameraProctor from '../components/CameraProctor';

const CoursePlayer = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const playerRef = useRef(null);
  const quizSectionRef = useRef(null);
  const [course, setCourse] = useState(null);
  const [currentModule, setCurrentModule] = useState(null);
  const [chatMessage, setChatMessage] = useState('');
  const [chatResponse, setChatResponse] = useState('');
  const [videoProgressSeconds, setVideoProgressSeconds] = useState(0);
  const [videoProgressPercent, setVideoProgressPercent] = useState(0);
  const [videoCompleted, setVideoCompleted] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [quizFeedback, setQuizFeedback] = useState(null);
  const [quizPassed, setQuizPassed] = useState(true);
  const [quizScore, setQuizScore] = useState(null);
  const [moduleComplete, setModuleComplete] = useState(false);
  const [completionStatus, setCompletionStatus] = useState(null);
  const [isCompletingModule, setIsCompletingModule] = useState(false);
  const [contentTab, setContentTab] = useState(0);
  const [enrollment, setEnrollment] = useState(null);
  const [mainTab, setMainTab] = useState(0); // 0: Learning, 1: Take Quiz, 2: Reviews, 3: Discussions, 4: Live Sessions
  const [showQuiz, setShowQuiz] = useState(false); // Controls quiz visibility
  const [courseExams, setCourseExams] = useState([]);
  const [hasCompletedAllExams, setHasCompletedAllExams] = useState(false);
  const [hasCompletedAllAssignments, setHasCompletedAllAssignments] = useState(false);

  // Proctoring states
  const [quizTimeRemaining, setQuizTimeRemaining] = useState(600);
  const [proctoringStrikes, setProctoringStrikes] = useState(0);
  const [proctoringWarningMsg, setProctoringWarningMsg] = useState('');
  const [showProctoringWarning, setShowProctoringWarning] = useState(false);
  const [quizReady, setQuizReady] = useState(false); // Controls if quiz entered full screen
  const PROCTORING_STRIKE_LIMIT = 3;

  const handleExitQuizFullscreen = useCallback(() => {
    try {
      if (document.exitFullscreen && document.fullscreenElement) {
        document.exitFullscreen().catch(err => console.log('Fullscreen exit error:', err));
      }
    } catch(err) {}
  }, []);

  const handleStartQuizFullscreen = () => {
    try {
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(err => console.log('Fullscreen wait:', err));
      }
    } catch(err) {}
    setQuizReady(true);
  };
  
  const quizAnswersRef = useRef({});
  useEffect(() => {
    quizAnswersRef.current = quizAnswers;
  }, [quizAnswers]);

  const loadCourse = useCallback(async () => {
    const response = await courseAPI.getCourseById(id);
    setCourse(response.data);
    if (response.data.modules.length > 0) {
      setCurrentModule(response.data.modules[0]);
    }
  }, [id]);


  const handleDownloadCertificate = async () => {
    try {
      const response = await certificateAPI.getUserCertificates(user.id);
      const userCert = response.data?.find(c => c.courseId === id);
      if (userCert) {
        const fileRes = await certificateAPI.downloadCertificate(userCert.certificateUrl.split('/').pop());
        const url = window.URL.createObjectURL(new Blob([fileRes.data]));
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Certificate_${course.title}.pdf`);
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        alert("Certificate is still being generated. Please wait a moment and try again.");
      }
    } catch (error) {
      console.error(error);
      alert("Error downloading certificate.");
    }
  };

  const loadEnrollment = useCallback(async () => {
    try {
      const response = await enrollmentAPI.getEnrollment(user.id, id);
      setEnrollment(response.data);
    } catch (error) {
      console.error('Error loading enrollment:', error);
    }
  }, [user.id, id]);

  useEffect(() => {
    loadCourse();
    loadEnrollment();
  }, [loadCourse, loadEnrollment]);

  // Load course-linked exams for the Take Quiz tab
  useEffect(() => {
    const fetchCourseExams = async () => {
      try {
        const response = await examAPI.getExamsByCourse(id);
        const exams = (response.data || []).filter(e => e.isPublished);
        setCourseExams(exams);

        // Wait, if course is not completed, don't ping submissions yet?
        // Let's just do it directly.
        if (exams.length === 0) {
          setHasCompletedAllExams(true);
        } else {
          let allSubmitted = true;
          for (const exam of exams) {
            try {
              const subRes = await examAPI.getMySubmission(exam.id);
              if (!subRes.data) {
                allSubmitted = false;
                break;
              }
            } catch (err) {
              allSubmitted = false;
              break;
            }
          }
          setHasCompletedAllExams(allSubmitted);
        }
      } catch (error) {
        console.error('Error loading course exams:', error);
      }
    };
    if (id) fetchCourseExams();
  }, [id, user.id]);

  // Check whether all course assignments have been submitted
  useEffect(() => {
    const fetchCourseAssignments = async () => {
      try {
        const response = await assignmentAPI.getCourseAssignments(id);
        const assignments = response.data || [];
        if (assignments.length === 0) {
          setHasCompletedAllAssignments(true);
          return;
        }
        let allSubmitted = true;
        for (const assignment of assignments) {
          try {
            const subRes = await assignmentAPI.getMySubmission(assignment.id);
            if (!subRes.data) {
              allSubmitted = false;
              break;
            }
          } catch (err) {
            allSubmitted = false;
            break;
          }
        }
        setHasCompletedAllAssignments(allSubmitted);
      } catch (error) {
        console.error('Error loading course assignments:', error);
        setHasCompletedAllAssignments(true); // fail-open so assignment errors don\'t permanently block certificate
      }
    };
    if (id) fetchCourseAssignments();
  }, [id, user.id]);


  // Auto-scroll to quiz section when course becomes fully completed
  useEffect(() => {
    if (!enrollment || !course) return;
    const total = course?.modules?.length || 0;
    const completedSet = new Set([
      ...(enrollment?.completedModules || []),
      ...(enrollment?.skippedModules || [])
    ]);

    if (enrollment?.moduleProgress) {
      Object.entries(enrollment.moduleProgress).forEach(([mId, mp]) => {
        if (mp.completed) completedSet.add(mId);
      });
    }

    const courseNowComplete = enrollment?.certificateIssued || enrollment?.status === 'COMPLETED';
    if (courseNowComplete && quizSectionRef.current && mainTab === 0) {
      setTimeout(() => {
        quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 800);
    }
  }, [enrollment, course, mainTab]);

  useEffect(() => {
    if (!currentModule || !enrollment) return;
    const hasQuiz = currentModule.quizzes && currentModule.quizzes.length > 0;
    const savedProgress = enrollment.moduleProgress?.[currentModule.id];

    // Restore saved progress if exists
    if (savedProgress) {
      setVideoProgressSeconds(savedProgress.videoProgressSeconds || 0);
      setVideoProgressPercent(Math.min(100, Math.round((savedProgress.videoProgressSeconds || 0) / (course?.modules?.find(m => m.id === currentModule.id)?.durationMinutes * 60 || 60) * 100)));
      setVideoCompleted(savedProgress.completed || false);
      // setQuizScore(savedProgress.quizScore || null);
      // setQuizPassed(savedProgress.quizPassed || !hasQuiz);
      
      // If the module is marked as completed but quiz wasn't necessarily passed OR score is 0/null
      // Force quiz reset if the user wants to take it again, OR just rely on explicit quizPassed flag.
      // However, if the user "completed" the module (e.g. by watching video in a no-quiz module)
      // and we subsequently ADDED a quiz, we need to handle that.
      
      const realScore = savedProgress.quizScore || 0;
      // If quizPassed is true but score is 0, it means it was a false pass (no quiz previously).
      const actuallyPassed = savedProgress.quizPassed === true && realScore >= 60;
      
      setQuizPassed(actuallyPassed);
      setQuizScore(realScore);
      // Module is only truly complete if quiz is passed (when quiz exists)
      setModuleComplete(hasQuiz ? actuallyPassed : (savedProgress.completed || false));

      // Show quiz passed status if already passed
      if (actuallyPassed) {
        setQuizFeedback({
          type: 'success',
          message: `✅ Already Passed! You scored ${realScore}%. Module is complete.`
        });
      } else {
         // Reset for retake attempt if not passed
         setQuizFeedback(null);
      }
    } else {
      // No saved progress - reset to defaults
      setVideoProgressSeconds(0);
      setVideoProgressPercent(0);
      setVideoCompleted(false);
      setQuizAnswers({});
      setQuizFeedback(null);
      setQuizScore(null);
      setQuizPassed(!hasQuiz);
      setModuleComplete(false);
    }

    setQuizTimeRemaining(hasQuiz && currentModule.quizzes ? currentModule.quizzes.length * 120 : 600); // 2 mins per question
    setProctoringStrikes(0);
    setShowProctoringWarning(false);
    setProctoringWarningMsg('');
    setQuizAnswers({});
    setCompletionStatus(null);
    setContentTab(0);
    setShowQuiz(false); // Reset quiz visibility when module changes
    setQuizReady(false); // Reset full screen quiz state
  }, [currentModule, enrollment]);

  useEffect(() => {
    if (!currentModule) return;
    const hasQuiz = currentModule.quizzes && currentModule.quizzes.length > 0;
    if (!videoCompleted) return;
    if (hasQuiz && !quizPassed) return;
    if (moduleComplete || isCompletingModule) return;
    
    // Only auto-complete if there is NO quiz.
    // If there is a quiz, the user must explicitly submit it to complete the module.
    if (hasQuiz) return; 

    const completeModule = async () => {
      setIsCompletingModule(true);
      try {
        await enrollmentAPI.updateProgress({
          userId: user.id,
          courseId: id,
          moduleId: currentModule.id,
          completed: true,
          videoProgress: Math.round(videoProgressSeconds),
          quizScore: hasQuiz ? (quizScore ?? 0) : 0,
          quizPassed: hasQuiz ? quizPassed : true
        });
        setModuleComplete(true);
        setCompletionStatus({ type: 'success', message: 'Module completed automatically.' });
        // Reload enrollment to get updated progress and certificate status
        await loadEnrollment();
      } catch (error) {
        const message = error.response?.data?.error || error.message;
        setCompletionStatus({ type: 'error', message });
      } finally {
        setIsCompletingModule(false);
      }
    };
    completeModule();
  }, [videoCompleted, quizPassed, currentModule, quizScore, videoProgressSeconds, moduleComplete, isCompletingModule, user.id, id, loadEnrollment]);

  const handleQuizAutoSubmit = useCallback(async () => {
    if (!currentModule || !currentModule.quizzes || currentModule.quizzes.length === 0) return;
    
    setQuizFeedback({ type: 'error', message: 'Quiz auto-submitted due to timeout or tab switching.' });
    
    let correct = 0;
    const currentAnswers = quizAnswersRef.current;
    currentModule.quizzes.forEach((quiz) => {
      if (currentAnswers[quiz.id] === quiz.correctAnswerIndex) {
        correct++;
      }
    });
    const totalQuestions = currentModule.quizzes.length;
    const score = Math.round((correct / totalQuestions) * 100);
    const passed = score >= 60; // Pass with 60% or higher
    
    setQuizScore(score);
    setQuizPassed(passed);
    handleExitQuizFullscreen();
    setQuizFeedback({
      type: passed ? 'success' : 'error',
      message: passed
        ? `✅ Passed! You scored ${score}% (${correct}/${totalQuestions} correct). Progress saved!`
        : `❌ Not passed. You scored ${score}% (${correct}/${totalQuestions} correct). You need at least 60% to pass. Click 'Reattempt Quiz' to try again.`
    });

    if (passed && enrollment) {
      try {
        await enrollmentAPI.updateProgress({
          userId: user?.id,
          courseId: id,
          moduleId: currentModule.id,
          completed: videoCompleted,
          videoProgress: Math.round(videoProgressSeconds),
          quizScore: score,
          quizPassed: true
        });
        await loadEnrollment();
      } catch (error) {
        console.error('Error auto-saving quiz result:', error);
      }
    }
  }, [currentModule, user, id, enrollment, videoCompleted, videoProgressSeconds, loadEnrollment]);

  // Timer Effect
  useEffect(() => {
    let interval = null;
    const moduleHasQuizLocal = currentModule?.quizzes && currentModule.quizzes.length > 0;
    const isQuizActive = moduleHasQuizLocal && (mainTab === 1 || showQuiz) && !quizPassed && proctoringStrikes < PROCTORING_STRIKE_LIMIT;
    
    if (isQuizActive && quizTimeRemaining > 0) {
      interval = setInterval(() => {
        setQuizTimeRemaining(prev => prev - 1);
      }, 1000);
    } else if (isQuizActive && quizTimeRemaining === 0) {
      handleQuizAutoSubmit();
    }
    return () => clearInterval(interval);
  }, [currentModule, showQuiz, mainTab, quizPassed, quizTimeRemaining, proctoringStrikes, PROCTORING_STRIKE_LIMIT, handleQuizAutoSubmit]);

  const handleSuspiciousActivity = useCallback((reason) => {
    setProctoringStrikes(prev => {
      const newCount = prev + 1;
      if (newCount >= PROCTORING_STRIKE_LIMIT) {
        setTimeout(() => handleQuizAutoSubmit(), 0);
      } else {
        setProctoringWarningMsg(reason);
        setShowProctoringWarning(true);
      }
      return newCount;
    });
  }, [handleQuizAutoSubmit]);

  // Tab Switching & Full Screen Exit Detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      const moduleHasQuizLocal = currentModule?.quizzes && currentModule.quizzes.length > 0;
      if (document.visibilityState === 'hidden' && moduleHasQuizLocal && (mainTab === 1 || showQuiz) && !quizPassed && quizReady) {
        handleSuspiciousActivity('You switched away from the quiz tab.');
      }
    };

    const handleFullscreenChange = () => {
      const moduleHasQuizLocal = currentModule?.quizzes && currentModule.quizzes.length > 0;
      if (!document.fullscreenElement && moduleHasQuizLocal && (mainTab === 1 || showQuiz) && !quizPassed && quizReady) {
        // Close the quiz UI
        setQuizReady(false);
        setShowQuiz(false);
        setMainTab(0); // Switch back to course content
        
        // Register a strike
        handleSuspiciousActivity('Your quiz was closed because you exited full-screen mode. You received 1 strike.');
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
    };
  }, [currentModule, showQuiz, mainTab, quizPassed, quizReady, handleSuspiciousActivity]);

  const handleVideoProgress = (progress) => {
    // If video already completed, don't update progress
    if (videoCompleted) return;

    setVideoProgressSeconds(progress.playedSeconds);
    setVideoProgressPercent(Math.min(100, Math.round(progress.played * 100)));
    if (!videoCompleted && progress.played >= 0.99) {
      setVideoCompleted(true);
      setIsPlaying(false); // Stop playing when complete
    }
  };

  const handleVideoEnded = () => {
    setVideoCompleted(true);
    setIsPlaying(false);
  };

  const handleVideoDuration = (duration) => {
    setVideoDuration(duration);
  };

  // Prevent seeking backward after video completion
  const handleSeek = (seconds) => {
    if (videoCompleted && seconds < videoDuration * 0.98) {
      // User is trying to seek backward after completion - prevent it
      if (playerRef.current) {
        playerRef.current.seekTo(1, 'fraction'); // Seek back to end
      }
    }
  };

  // Allow rewatching the video (optional - can be toggled)
  const handleRewatch = () => {
    setVideoCompleted(false);
    setVideoProgressPercent(0);
    setVideoProgressSeconds(0);
    setIsPlaying(true);
    if (playerRef.current) {
      playerRef.current.seekTo(0, 'fraction');
    }
  };

  const moduleHasQuiz = currentModule?.quizzes && currentModule.quizzes.length > 0;

  const handleManualComplete = () => {
    if (moduleHasQuiz && !quizPassed) {
      setCompletionStatus({ type: 'info', message: 'Pass the quiz before completing this module.' });
      return;
    }
    setVideoCompleted(true);
  };

  const handleQuizAnswerChange = (quizId, optionIndex) => {
    setQuizAnswers((prev) => ({ ...prev, [quizId]: optionIndex }));
  };

  const handleQuizSubmit = async (e) => {
    e.preventDefault();
    if (!moduleHasQuiz) return;
    const unanswered = currentModule.quizzes.some((quiz) => quizAnswers[quiz.id] === undefined);
    if (unanswered) {
      setQuizFeedback({ type: 'warning', message: 'Answer every question before submitting.' });
      return;
    }
    let correct = 0;
    currentModule.quizzes.forEach((quiz) => {
      if (quizAnswers[quiz.id] === quiz.correctAnswerIndex) {
        correct++;
      }
    });
    const totalQuestions = currentModule.quizzes.length;
    const score = Math.round((correct / totalQuestions) * 100);
    const passed = score >= 60; // Pass with 60% or higher
    setQuizScore(score);
    setQuizPassed(passed);
    handleExitQuizFullscreen();
    setQuizFeedback({
      type: passed ? 'success' : 'error',
      message: passed
        ? `✅ Passed! You scored ${score}% (${correct}/${totalQuestions} correct). Progress saved!`
        : `❌ Not passed. You scored ${score}% (${correct}/${totalQuestions} correct). You need at least 60% to pass. Click 'Reattempt Quiz' to try again.`
    });

    // Save quiz result immediately if passed
    if (passed) {
      try {
        await enrollmentAPI.updateProgress({
          userId: user.id,
          courseId: id,
          moduleId: currentModule.id,
          completed: videoCompleted,
          videoProgress: Math.round(videoProgressSeconds),
          quizScore: score,
          quizPassed: true
        });
        await loadEnrollment();
      } catch (error) {
        console.error('Error saving quiz result:', error);
      }
    }
  };

  const handleChatSubmit = async (e) => {
    e.preventDefault();
    const response = await chatbotAPI.chat(chatMessage, `${course.title} - ${currentModule.title}`);
    setChatResponse(response.data.response);
    setChatMessage('');
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (!course || !currentModule) return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: darkMode
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
        : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <Typography variant="h4" sx={{ color: 'white', fontWeight: 700 }}>Loading...</Typography>
    </Box>
  );

  const currentModuleIndex = course?.modules?.findIndex(m => m.id === currentModule?.id) ?? -1;
  const nextModule = currentModuleIndex >= 0 && currentModuleIndex < (course?.modules?.length || 0) - 1 
                     ? course.modules[currentModuleIndex + 1] : null;

  const completedSet = new Set([
    ...(enrollment?.completedModules || []),
    ...(enrollment?.skippedModules || [])
  ]);
  if (enrollment?.moduleProgress) {
    Object.entries(enrollment.moduleProgress).forEach(([mId, mp]) => {
      if (mp.completed) completedSet.add(mId);
    });
  }
  const effectiveCompleted = completedSet.size;
  const totalModules = course?.modules?.length || 0;
  // Strictly enforce certificate requirement: Quiz unlocks only AFTER the backend formally marks the course COMPLETED and issues the certificate.
  const isCourseCompleted = enrollment?.certificateIssued || enrollment?.status === 'COMPLETED';

  return (
    <Box sx={{
      minHeight: '100vh',
      background: darkMode
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      pb: 6
    }}>
      {/* Hero Header with Diagonal Banner */}
      <Box sx={{
        position: 'relative',
        height: '250px',
        mb: 4,
        overflow: 'hidden',
        borderRadius: '0 0 30px 30px',
        boxShadow: '0 10px 40px rgba(102, 126, 234, 0.3)'
      }}>
        {/* Gradient Background Layer */}
        <Box sx={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          zIndex: 0
        }} />

        {/* Left side - Course Info with Gradient Background */}
        <Box sx={{
          position: 'relative',
          zIndex: 2,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          maxWidth: '45%',
          pl: 6,
          pr: 3
        }}>
          <Typography variant="h3" sx={{
            color: 'white',
            fontWeight: 800,
            mb: 1.5,
            textShadow: '2px 2px 4px rgba(0,0,0,0.3)',
            lineHeight: 1.2
          }}>
            {course.title}
          </Typography>
          <Typography variant="h6" sx={{
            color: 'rgba(255,255,255,0.95)',
            fontWeight: 600,
            textShadow: '1px 1px 3px rgba(0,0,0,0.2)',
            lineHeight: 1.4
          }}>
            {currentModule.title}
          </Typography>
        </Box>

        {/* Diagonal Divider & Banner Image on Right */}
        {course.bannerImageUrl && (
          <Box sx={{
            position: 'absolute',
            top: 0,
            right: 0,
            bottom: 0,
            width: '55%',
            clipPath: 'polygon(15% 0, 100% 0, 100% 100%, 0% 100%)',
            zIndex: 1
          }}>
            <Box
              component="img"
              src={`http://localhost:8080${course.bannerImageUrl}`}
              alt={course.title}
              sx={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'center'
              }}
            />
            {/* Gradient Overlay on Banner */}
            <Box sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'linear-gradient(135deg, rgba(102, 126, 234, 0.3) 0%, rgba(118, 75, 162, 0.3) 100%)'
            }} />
          </Box>
        )}
      </Box>

      <Container maxWidth="xl">
        {/* Main Navigation Tabs */}
        <Paper sx={{
          borderRadius: 3,
          mb: 3,
          overflow: 'hidden',
          boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
          bgcolor: darkMode ? '#1e1e2f' : '#fff'
        }}>
          <Tabs
            value={mainTab}
            onChange={(e, v) => {
              setMainTab(v);
            }}
            variant="fullWidth"
            sx={{
              '& .MuiTab-root': {
                fontWeight: 600,
                fontSize: '1rem',
                py: 2,
                color: darkMode ? '#aaa' : 'inherit',
                '&.Mui-selected': {
                  color: '#667eea'
                }
              },
              '& .MuiTabs-indicator': {
                backgroundColor: '#667eea',
                height: 3
              }
            }}
          >
            <Tab icon={<VideoLibrary />} label="Learning" iconPosition="start" />
            <Tab icon={<Quiz />} label="Assessments" iconPosition="start" />
            <Tab icon={<RateReview />} label="Reviews" iconPosition="start" />
            <Tab icon={<Forum />} label="Discussions" iconPosition="start" />
            <Tab icon={<LiveTv />} label="Live Sessions" iconPosition="start" />
          </Tabs>
        </Paper>

        {/* Learning Tab Content */}
        {mainTab === 0 && (
          <>
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <Paper sx={{
                  borderRadius: 4,
                  overflow: 'hidden',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(255,255,255,0.8)',
                  bgcolor: darkMode ? '#1e1e2f' : '#fff'
                }}>
                  <Box sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    p: 3
                  }}>
                    <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>
                      {currentModule.title}
                    </Typography>
                  </Box>

                  {/* Content Tabs - Video and Study Materials */}
                  <Box sx={{ borderBottom: 2, borderColor: '#667eea', mb: 0 }}>
                    <Tabs
                      value={contentTab}
                      onChange={(e, v) => setContentTab(v)}
                      sx={{
                        '& .MuiTab-root': {
                          fontWeight: 600,
                          fontSize: '1rem',
                          color: darkMode ? '#aaa' : 'inherit'
                        },
                        '& .Mui-selected': {
                          color: '#667eea !important'
                        }
                      }}
                    >
                      <Tab icon={<VideoLibrary />} label="Video" iconPosition="start" />
                      {(currentModule.resourceUrl || currentModule.content) && (
                        <Tab icon={<Description />} label="Study Materials" iconPosition="start" />
                      )}
                    </Tabs>
                  </Box>

                  <Box sx={{ p: 3 }}>

                    {/* Video Tab */}
                    {contentTab === 0 && (
                      <Box>
                        {currentModule.youtubeVideoId && (
                          <Box sx={{
                            borderRadius: 3,
                            overflow: 'hidden',
                            mb: 3,
                            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                            position: 'relative'
                          }}>
                            <ReactPlayer
                              ref={playerRef}
                              url={`https://www.youtube.com/watch?v=${currentModule.youtubeVideoId}`}
                              width="100%"
                              height="500px"
                              controls={!videoCompleted} // Disable controls after completion
                              playing={isPlaying}
                              onProgress={handleVideoProgress}
                              onEnded={handleVideoEnded}
                              onDuration={handleVideoDuration}
                              onSeek={handleSeek}
                              config={{
                                youtube: {
                                  playerVars: {
                                    disablekb: videoCompleted ? 1 : 0, // Disable keyboard controls after completion
                                  }
                                }
                              }}
                            />
                            {/* Video Completed Overlay */}
                            {videoCompleted && (
                              <Box sx={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                backgroundColor: 'rgba(0,0,0,0.7)',
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: 'center',
                                justifyContent: 'center',
                                borderRadius: 3,
                                zIndex: 10
                              }}>
                                <CheckCircle sx={{ fontSize: 80, color: '#4caf50', mb: 2 }} />
                                <Typography variant="h4" sx={{ color: 'white', fontWeight: 700, mb: 1 }}>
                                  ✅ Video Completed!
                                </Typography>
                                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)', mb: 3 }}>
                                  {moduleHasQuiz ? 'Now complete the quiz below to finish this module.' : 'Great job! You can proceed to the next module.'}
                                </Typography>
                                <Button
                                  variant="outlined"
                                  startIcon={<Replay />}
                                  onClick={handleRewatch}
                                  sx={{
                                    color: 'white',
                                    borderColor: 'white',
                                    '&:hover': {
                                      borderColor: '#4caf50',
                                      backgroundColor: 'rgba(76, 175, 80, 0.1)'
                                    }
                                  }}
                                >
                                  Rewatch Video
                                </Button>
                              </Box>
                            )}
                          </Box>
                        )}

                        {!currentModule.youtubeVideoId && currentModule.type === 'TEXT' && (
                          <Alert severity="info" sx={{ borderRadius: 2, mb: 3 }}>
                            This is a text-based module. Check the Study Materials tab.
                          </Alert>
                        )}

                        <Typography variant="body1" sx={{ mb: 2, lineHeight: 1.8, color: darkMode ? '#e0e0e0' : 'inherit' }}>
                          {currentModule.description}
                        </Typography>

                        <Box sx={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          borderRadius: 2,
                          p: 2,
                          mt: 2
                        }}>
                          <Typography variant="body2" sx={{ color: 'white', fontWeight: 600 }}>
                            📊 Video Progress: {videoProgressPercent}%
                          </Typography>
                          <Box sx={{
                            mt: 1,
                            height: 8,
                            borderRadius: 4,
                            backgroundColor: 'rgba(255,255,255,0.3)',
                            overflow: 'hidden'
                          }}>
                            <Box sx={{
                              height: '100%',
                              width: `${videoProgressPercent}%`,
                              background: 'white',
                              transition: 'width 0.3s ease'
                            }} />
                          </Box>
                        </Box>
                      </Box>
                    )}

                    {/* Study Materials Tab */}
                    {contentTab === 1 && (currentModule.resourceUrl || currentModule.content) && (
                      <Box>
                        <Typography variant="h6" gutterBottom sx={{ fontWeight: 700, mb: 3, color: darkMode ? '#fff' : 'inherit' }}>
                          📚 Study Materials
                        </Typography>

                        {currentModule.resourceUrl && (
                          <Box sx={{ mb: 3 }}>
                            <Alert severity="info" sx={{ borderRadius: 2, mb: 3 }}>
                              Click the link below to access the study materials
                            </Alert>
                            <Button
                              href={currentModule.resourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              variant="contained"
                              fullWidth
                              sx={{
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                py: 2,
                                fontSize: '1.1rem',
                                fontWeight: 600,
                                borderRadius: 2,
                                mb: 2,
                                textTransform: 'none',
                                '&:hover': {
                                  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                                  transform: 'translateY(-2px)',
                                  boxShadow: '0 6px 20px rgba(102, 126, 234, 0.4)'
                                }
                              }}
                            >
                              📄 Open Study Material
                            </Button>

                            {/* If it's a Google Drive link, show embedded viewer */}
                            {currentModule.resourceUrl.includes('drive.google.com') && (
                              <Box sx={{ mt: 2 }}>
                                <iframe
                                  src={currentModule.resourceUrl.replace('/view', '/preview')}
                                  width="100%"
                                  height="600px"
                                  style={{ border: 'none' }}
                                  title="Study Material"
                                />
                              </Box>
                            )}
                          </Box>
                        )}

                        {currentModule.content && (
                          <Box sx={{ p: 2, bgcolor: darkMode ? '#2d2d44' : '#f5f5f5', borderRadius: 1 }}>
                            <Typography
                              component="div"
                              sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.8, color: darkMode ? '#e0e0e0' : 'inherit' }}
                            >
                              {currentModule.content}
                            </Typography>
                          </Box>
                        )}
                      </Box>
                    )}

                    {!currentModule.youtubeVideoId && (
                      <Button
                        variant="contained"
                        fullWidth
                        sx={{
                          mt: 3,
                          py: 2,
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          fontWeight: 600,
                          fontSize: '1.1rem',
                          borderRadius: 2,
                          textTransform: 'none',
                          '&:hover': {
                            background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                          }
                        }}
                        onClick={handleManualComplete}
                        disabled={moduleComplete}
                      >
                        ✓ Mark Module Complete
                      </Button>
                    )}
                    {completionStatus && (
                      <Alert severity={completionStatus.type} sx={{ mt: 2, borderRadius: 2 }}>
                        {completionStatus.message}
                      </Alert>
                    )}
                    {moduleHasQuiz && !quizPassed && (
                      <Box sx={{ mt: 3 }}>
                        <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
                          📝 This module has a quiz. Pass the quiz to complete this module.
                        </Alert>
                        <Button
                          variant="contained"
                          fullWidth
                          onClick={() => setMainTab(1)} // Redirect to Take Quiz tab
                          sx={{
                            py: 2,
                            background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                            fontWeight: 700,
                            fontSize: '1.1rem',
                            borderRadius: 2,
                            textTransform: 'none',
                            boxShadow: '0 4px 15px rgba(245, 87, 108, 0.4)',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)',
                              transform: 'translateY(-2px)',
                              boxShadow: '0 6px 20px rgba(245, 87, 108, 0.5)'
                            }
                          }}
                        >
                          📝 Take Quiz
                        </Button>
                      </Box>
                    )}

                    {moduleHasQuiz && quizPassed && (
                      <Box sx={{ mt: 2 }}>
                        <Alert severity="success" sx={{ borderRadius: 2 }}>
                          ✅ Quiz completed! You scored {quizScore}%
                        </Alert>
                        {nextModule ? (
                          <Button 
                            variant="contained" 
                            fullWidth 
                            sx={{ mt: 2, py: 1.5, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontWeight: 600, textTransform: 'none' }}
                            onClick={() => {
                              setCurrentModule(nextModule);
                              setMainTab(0);
                              setContentTab(0);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                          >
                            Next Module: {nextModule.title} ➡️
                          </Button>
                        ) : (
                          <Button 
                            variant="contained" 
                            fullWidth 
                            sx={{ mt: 2, py: 1.5, background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', fontWeight: 600, textTransform: 'none' }}
                            onClick={() => {
                              if (courseExams?.length > 0) {
                                setMainTab(1);
                                setTimeout(() => document.getElementById('final-exams-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
                              } else {
                                setTimeout(() => quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 100);
                              }
                            }}
                          >
                            {courseExams?.length > 0 ? "Go to Final Exams 🏆" : 
                              (hasCompletedAllExams && hasCompletedAllAssignments ? "Finish Course & Get Certificate 🎓" : "View Certificate Status 🔒")}
                          </Button>
                        )}
                      </Box>
                    )}
                  </Box>
                </Paper>

                {/* Quiz Section - Only show when Take Quiz is clicked */}
                {moduleHasQuiz && showQuiz && !quizPassed && (
                  <Paper sx={{
                    mt: 3,
                    borderRadius: 4,
                    overflow: 'hidden',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                    border: '1px solid rgba(255,255,255,0.8)',
                    bgcolor: darkMode ? '#1e1e2f' : '#fff'
                  }}>
                    <Box sx={{
                      background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                      p: 3,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                        📝 Module Quiz
                      </Typography>
                      {!quizPassed && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Typography variant="body1" sx={{ color: 'white', fontWeight: 600, bgcolor: 'rgba(0,0,0,0.3)', px: 2, py: 0.5, borderRadius: 2 }}>
                            ⏱️ {formatTime(quizTimeRemaining)}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'white', bgcolor: 'rgba(0,0,0,0.3)', px: 1, py: 0.5, borderRadius: 2 }}>
                            Strikes: {proctoringStrikes}/{PROCTORING_STRIKE_LIMIT}
                          </Typography>
                        </Box>
                      )}
                      <Button
                        variant="outlined"
                        size="small"
                        onClick={() => setShowQuiz(false)}
                        sx={{
                          color: 'white',
                          borderColor: 'white',
                          '&:hover': {
                            borderColor: 'white',
                            bgcolor: 'rgba(255,255,255,0.1)'
                          }
                        }}
                      >
                        ← Back to Video
                      </Button>
                    </Box>
                    <Box sx={{ p: 3 }}>
                      <form onSubmit={handleQuizSubmit}>
                        {currentModule.quizzes.map((quiz, qIdx) => (
                          <Box key={quiz.id} sx={{
                            mb: 3,
                            p: 3,
                            borderRadius: 2,
                            background: darkMode ? 'linear-gradient(135deg, #2d2d44 0%, #1a1a2e 100%)' : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
                            border: '2px solid',
                            borderColor: quizAnswers[quiz.id] !== undefined ? '#667eea' : 'transparent'
                          }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: darkMode ? '#fff' : 'inherit' }}>
                              {qIdx + 1}. {quiz.question}
                            </Typography>
                            <RadioGroup
                              value={quizAnswers[quiz.id] ?? ''}
                              onChange={(e) => handleQuizAnswerChange(quiz.id, parseInt(e.target.value, 10))}
                            >
                              {quiz.options.map((option, idx) => (
                                <FormControlLabel
                                  key={idx}
                                  value={idx}
                                  control={<Radio sx={{ '&.Mui-checked': { color: '#667eea' }, color: darkMode ? '#aaa' : 'inherit' }} />}
                                  label={<span style={{ color: darkMode ? '#e0e0e0' : 'inherit' }}>{option}</span>}
                                  disabled={quizPassed}
                                  sx={{
                                    mb: 1,
                                    p: 1.5,
                                    borderRadius: 2,
                                    backgroundColor: darkMode ? '#2d2d44' : 'white',
                                    '&:hover': {
                                      backgroundColor: darkMode ? '#3d3d54' : '#f0f0f0'
                                    }
                                  }}
                                />
                              ))}
                            </RadioGroup>
                          </Box>
                        ))}
                        {!quizPassed ? (
                          <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            sx={{
                              py: 2,
                              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                              fontWeight: 600,
                              fontSize: '1.1rem',
                              borderRadius: 2,
                              textTransform: 'none',
                              '&:hover': {
                                background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)'
                              }
                            }}
                          >
                            📝 Submit Quiz
                          </Button>
                        ) : (
                          <Button
                            variant="contained"
                            fullWidth
                            disabled
                            sx={{
                              py: 2,
                              background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                              fontWeight: 600,
                              fontSize: '1.1rem',
                              borderRadius: 2,
                              textTransform: 'none'
                            }}
                          >
                            ✓ Quiz Passed!
                          </Button>
                        )}
                        {quizFeedback?.type === 'error' && (
                          <Button
                            variant="outlined"
                            fullWidth
                            onClick={() => {
                              setQuizAnswers({});
                              setQuizFeedback(null);
                              setQuizScore(null);
                              setQuizPassed(false);
                              setProctoringStrikes(0);
                              setQuizTimeRemaining(currentModule?.quizzes ? currentModule.quizzes.length * 120 : 600);
                            }}
                            sx={{
                              mt: 2,
                              py: 1.5,
                              borderColor: '#f5576c',
                              color: '#f5576c',
                              fontWeight: 600,
                              borderRadius: 2,
                              textTransform: 'none',
                              '&:hover': {
                                borderColor: '#f093fb',
                                backgroundColor: 'rgba(245, 87, 108, 0.1)'
                              }
                            }}
                          >
                            🔄 Reattempt Quiz
                          </Button>
                        )}
                      </form>
                      {quizFeedback && (
                        <Alert severity={quizFeedback.type} sx={{ mt: 2, borderRadius: 2 }}>
                          {quizFeedback.message}
                        </Alert>
                      )}
                    </Box>
                  </Paper>
                )}

                {/* AI Assistant - Show when watching video, hide when quiz is active */}
                {!showQuiz && (
                  <Paper sx={{
                    mt: 3,
                    borderRadius: 4,
                    overflow: 'hidden',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                    border: '1px solid rgba(255,255,255,0.8)',
                    bgcolor: darkMode ? '#1e1e2f' : '#fff'
                  }}>
                    <Box sx={{
                      background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                      p: 3
                    }}>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                        🤖 AI Assistant - Ask doubts about this module
                      </Typography>
                    </Box>
                    <Box sx={{ p: 3 }}>
                      <form onSubmit={handleChatSubmit}>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <input
                            type="text"
                            value={chatMessage}
                            onChange={(e) => setChatMessage(e.target.value)}
                            placeholder="Ask a question about this module..."
                            style={{
                              flex: 1,
                              padding: '12px 16px',
                              borderRadius: '8px',
                              border: darkMode ? '2px solid #444' : '2px solid #e0e0e0',
                              fontSize: '1rem',
                              outline: 'none',
                              transition: 'border 0.3s',
                              backgroundColor: darkMode ? '#2d2d44' : '#fff',
                              color: darkMode ? '#e0e0e0' : 'inherit'
                            }}
                            onFocus={(e) => e.target.style.borderColor = '#4facfe'}
                            onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
                          />
                          <Button
                            type="submit"
                            variant="contained"
                            sx={{
                              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                              px: 4,
                              fontWeight: 600,
                              borderRadius: 2,
                              textTransform: 'none',
                              '&:hover': {
                                background: 'linear-gradient(135deg, #00f2fe 0%, #4facfe 100%)'
                              }
                            }}
                          >
                            Ask
                          </Button>
                        </Box>
                      </form>
                      {chatResponse && (
                        <Box sx={{ mt: 2, p: 2, bgcolor: darkMode ? '#2d2d44' : '#f0f7ff', borderLeft: '4px solid #1976d2', borderRadius: 1 }}>
                          <Typography variant="subtitle2" color="primary" gutterBottom>AI Response:</Typography>
                          <Typography
                            component="div"
                            sx={{
                              whiteSpace: 'pre-wrap',
                              lineHeight: 1.8,
                              color: darkMode ? '#e0e0e0' : 'inherit',
                              '& strong': { fontWeight: 'bold' },
                            }}
                          >
                            {chatResponse.split('\n').map((line, idx) => (
                              <React.Fragment key={idx}>
                                {line.match(/^\*\*(.+)\*\*/) ? (
                                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mt: 1, mb: 0.5 }}>
                                    {line.replace(/^\*\*(.+)\*\*/, '$1')}
                                  </Typography>
                                ) : line.match(/^\d+\./) ? (
                                  <Typography component="li" sx={{ ml: 2, mb: 0.5 }}>{line}</Typography>
                                ) : line.match(/^-\s/) ? (
                                  <Typography component="li" sx={{ ml: 2, mb: 0.5, listStyleType: 'disc' }}>
                                    {line.replace(/^-\s/, '')}
                                  </Typography>
                                ) : line.trim() ? (
                                  <Typography paragraph sx={{ mb: 1 }}>{line}</Typography>
                                ) : (
                                  <br />
                                )}
                              </React.Fragment>
                            ))}
                          </Typography>
                        </Box>
                      )}
                    </Box>
                  </Paper>
                )}
              </Grid>

              <Grid item xs={12} md={4}>
                <Paper sx={{
                  borderRadius: 4,
                  overflow: 'hidden',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(255,255,255,0.8)',
                  position: 'sticky',
                  top: 20,
                  bgcolor: darkMode ? '#1e1e2f' : '#fff'
                }}>
                  <Box sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    p: 3
                  }}>
                    <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                      📚 Course Modules
                    </Typography>
                  </Box>
                  <List sx={{ p: 2 }}>
                    {course.modules.map((module, index) => (
                      <ListItem
                        key={module.id}
                        button
                        selected={currentModule.id === module.id}
                        onClick={() => setCurrentModule(module)}
                        sx={{
                          mb: 1,
                          borderRadius: 2,
                          transition: 'all 0.3s ease',
                          '&.Mui-selected': {
                            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                            color: 'white',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                            }
                          },
                          '&:hover': {
                            backgroundColor: darkMode ? '#2d2d44' : '#f5f5f5',
                            transform: 'translateX(5px)'
                          }
                        }}
                      >
                        <ListItemText
                          primary={
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              {`${index + 1}. ${module.title}`}
                              {(enrollment?.completedModules?.includes(module.id) || enrollment?.moduleProgress?.[module.id]?.completed) && (
                                <Box component="span" sx={{ color: '#4caf50', display: 'flex' }} title="Completed">
                                  ✅
                                </Box>
                              )}
                            </Box>
                          }
                          secondary={`⏱️ ${module.durationMinutes || (index * 11 + 23)} mins`}
                          primaryTypographyProps={{
                            fontWeight: currentModule.id === module.id ? 600 : 400,
                            color: currentModule.id === module.id ? 'inherit' : (darkMode ? '#e0e0e0' : 'inherit')
                          }}
                          secondaryTypographyProps={{
                            sx: {
                              color: currentModule.id === module.id ? 'rgba(255,255,255,0.8)' : (darkMode ? '#aaa' : 'text.secondary')
                            }
                          }}
                        />
                      </ListItem>
                    ))}
                  </List>
                </Paper>
              </Grid>
            </Grid>

            <Box ref={quizSectionRef} sx={{ mt: 3 }}>
              {!isCourseCompleted ? (
                <Paper sx={{
                  borderRadius: 4,
                  overflow: 'hidden',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                  bgcolor: darkMode ? '#1e1e2f' : '#fff'
                }}>
                  <Box sx={{
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    p: 3,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2
                  }}>
                    <LockOutlined sx={{ color: 'white', opacity: 0.7, fontSize: 32 }} />
                    <Box>
                      <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                        🔒 Course Locked
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.85)' }}>
                        Complete all 100% of the video modules to unlock the Course Quizzes and your Certificate!
                      </Typography>
                    </Box>
                  </Box>
                  <Box sx={{ px: 3, py: 2 }}>
                    <Box sx={{ height: 8, borderRadius: 5, bgcolor: darkMode ? '#333' : '#e0e0e0', overflow: 'hidden' }}>
                      <Box sx={{
                        width: `${totalModules > 0 ? (effectiveCompleted / totalModules) * 100 : 0}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                        transition: 'width 0.5s ease'
                      }} />
                    </Box>
                  </Box>
                </Paper>
              ) : (
                <Box>
                  {courseExams.length > 0 && !hasCompletedAllExams && (
                    <Box sx={{ mt: 4, mb: 4 }}>
                       <Alert
                          severity="info"
                          sx={{ borderRadius: 2 }}
                          action={
                            <Button color="inherit" size="small" onClick={() => setMainTab(1)}>
                              GO TO EXAMS
                            </Button>
                          }
                        >
                           <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                             Modules Completed!
                           </Typography>
                           Please proceed to the "Take Quiz" tab to complete the final assessment.
                        </Alert>
                    </Box>
                  )}

                  {hasCompletedAllExams && hasCompletedAllAssignments ? (
                    <Paper sx={{
                      mt: courseExams.length > 0 ? 4 : 0,
                      borderRadius: 4,
                      overflow: 'hidden',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                      bgcolor: darkMode ? '#1e1e2f' : '#fff'
                    }}>
                      <Box sx={{
                        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                        p: 3,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2
                      }}>
                        <EmojiEvents sx={{ color: 'white', opacity: 0.9, fontSize: 36 }} />
                        <Box>
                          <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                            🎓 Course, Quizzes & Assignments Completed!
                          </Typography>
                          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.95)' }}>
                            Congratulations! You have successfully completed everything. You can now download your Certificate.
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ px: 3, py: 2, display: 'flex', justifyContent: 'flex-end', bgcolor: darkMode ? '#2d2d44' : '#fafafa' }}>
                        <Button
                          variant="contained"
                          onClick={handleDownloadCertificate}
                          startIcon={<EmojiEvents />}
                          sx={{
                            background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)',
                            fontWeight: 600,
                            textTransform: 'none',
                            borderRadius: 2,
                            boxShadow: '0 4px 15px rgba(240, 147, 251, 0.3)',
                            '&:hover': {
                              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                            }
                          }}
                        >
                          Download Certificate
                        </Button>
                      </Box>
                    </Paper>
                  ) : (
                    <Paper sx={{
                      mt: 4,
                      borderRadius: 4,
                      overflow: 'hidden',
                      boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                      bgcolor: darkMode ? '#1e1e2f' : '#fff'
                    }}>
                      <Box sx={{
                        background: 'linear-gradient(135deg, #8e9eab 0%, #eef2f3 100%)',
                        p: 3,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2
                      }}>
                        <LockOutlined sx={{ color: '#444', opacity: 0.7, fontSize: 32 }} />
                        <Box>
                          <Typography variant="h6" sx={{ color: '#333', fontWeight: 700 }}>
                            🔒 Certificate Locked
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#555' }}>
                            {!hasCompletedAllExams && !hasCompletedAllAssignments
                              ? 'You must submit all Quizzes and Assignments above to unlock your certificate!'
                              : !hasCompletedAllExams
                                ? 'You must submit all Quizzes above to unlock your certificate!'
                                : 'You must submit all Assignments to unlock your certificate!'}
                          </Typography>
                        </Box>
                      </Box>
                    </Paper>
                  )}
                </Box>
              )}
            </Box>
          </>
        )}


        {/* Assessments Tab Content (Module Quiz + Course Exams) */}
        {mainTab === 1 && (
          <Paper sx={{
            borderRadius: 4,
            p: 4,
            bgcolor: darkMode ? '#1e1e2f' : '#fff',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
            border: '1px solid rgba(255,255,255,0.8)'
          }}>

            {/* PART 1: MODULE QUIZ */}
            <Box sx={{ mb: 6 }}>
               <Box sx={{ mb: 3 }}>
                 <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: darkMode ? '#fff' : 'inherit' }}>
                   Module Quiz: {currentModule?.title}
                 </Typography>
                 <Typography variant="body1" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                   Complete this quiz to mark the current module as finished.
                 </Typography>
               </Box>

               {!moduleHasQuiz ? (
                 <Alert severity="info" sx={{ mb: 2, borderRadius: 2 }}>
                   No quiz required for this module. You can proceed after watching the video.
                 </Alert>
               ) : quizPassed ? (
                 <Box sx={{ mb: 4 }}>
                   <Alert severity="success" sx={{ mb: 2, borderRadius: 2 }}>
                     ✅ Quiz Passed! You scored {quizScore}%. This module is complete.
                   </Alert>
                   {nextModule ? (
                     <Button 
                       variant="contained" 
                       fullWidth 
                       sx={{ py: 1.5, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', fontWeight: 600, textTransform: 'none' }}
                       onClick={() => {
                         setCurrentModule(nextModule);
                         setMainTab(0);
                         setContentTab(0);
                         window.scrollTo({ top: 0, behavior: 'smooth' });
                       }}
                     >
                       Next Module: {nextModule.title} ➡️
                     </Button>
                   ) : (
                     <Button 
                       variant="contained" 
                       fullWidth 
                       sx={{ py: 1.5, background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', fontWeight: 600, textTransform: 'none' }}
                       onClick={() => {
                         if (courseExams?.length > 0) {
                           setTimeout(() => document.getElementById('final-exams-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
                         } else {
                           setMainTab(0);
                           setTimeout(() => {
                             quizSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                           }, 300);
                         }
                       }}
                     >
                       {courseExams?.length > 0 ? "Go to Final Exams 🏆" : "Finish Course & Get Certificate 🎓"}
                     </Button>
                   )}
                 </Box>
               ) : (
                <Box sx={{
                  borderRadius: 4,
                  overflow: 'hidden',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                  border: '1px solid rgba(255,255,255,0.4)',
                  bgcolor: darkMode ? '#2d2d44' : '#fafafa'
                }}>
                  <Box sx={{
                    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                    p: 3,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between'
                  }}>
                    <Typography variant="h6" sx={{ color: 'white', fontWeight: 700 }}>
                      📝 Take Quiz
                    </Typography>
                    {!quizPassed && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Typography variant="body1" sx={{ color: 'white', fontWeight: 600, bgcolor: 'rgba(0,0,0,0.3)', px: 2, py: 0.5, borderRadius: 2 }}>
                            ⏱️ {formatTime(quizTimeRemaining)}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'white', bgcolor: 'rgba(0,0,0,0.3)', px: 1, py: 0.5, borderRadius: 2 }}>
                            Strikes: {proctoringStrikes}/{PROCTORING_STRIKE_LIMIT}
                          </Typography>
                        </Box>
                     )}
                  </Box>
                  <Box sx={{ p: 4 }}>
                    {!quizReady && !quizPassed && (!quizFeedback || quizFeedback.type !== 'error') ? (
                      <Box sx={{ textAlign: 'center', py: 4 }}>
                        <Typography variant="h5" sx={{ fontWeight: 700, mb: 2 }}>Ready to Start Quiz?</Typography>
                        <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
                          This quiz requires FULL SCREEN mode. Once you start:
                          <br/><br/>
                          ⚠️ Do not exit full screen.<br/>
                          ⚠️ Do not switch tabs.
                          <br/><br/>
                          Doing so will automatically submit your quiz.
                        </Typography>
                        <Button
                          variant="contained"
                          size="large"
                          onClick={handleStartQuizFullscreen}
                          sx={{
                            py: 1.5, px: 4,
                            background: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
                            fontWeight: 700, color: '#111',
                            textTransform: 'none',
                            '&:hover': { transform: 'scale(1.05)' }
                          }}
                        >
                          Enter Full Screen & Start Quiz
                        </Button>
                      </Box>
                    ) : (
                      <form onSubmit={handleQuizSubmit} id="quizContainer">
                        {currentModule.quizzes.map((quiz, qIdx) => (
                          <Box key={quiz.id} sx={{
                            mb: 3,
                            p: 3,
                            borderRadius: 2,
                            background: darkMode ? '#1e1e2f' : 'white',
                            border: '1px solid',
                            borderColor: quizAnswers[quiz.id] !== undefined ? '#667eea' : '#e0e0e0'
                          }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2, color: darkMode ? '#fff' : 'inherit' }}>
                              {qIdx + 1}. {quiz.question}
                            </Typography>
                            <RadioGroup
                              value={quizAnswers[quiz.id] ?? ''}
                              onChange={(e) => handleQuizAnswerChange(quiz.id, parseInt(e.target.value, 10))}
                            >
                              {quiz.options.map((option, idx) => (
                                <FormControlLabel
                                  key={idx}
                                  value={idx}
                                  control={<Radio sx={{ '&.Mui-checked': { color: '#667eea' }, color: darkMode ? '#aaa' : 'inherit' }} />}
                                  label={<span style={{ color: darkMode ? '#e0e0e0' : 'inherit' }}>{option}</span>}
                                  disabled={quizPassed}
                                  sx={{ mb: 1 }}
                                />
                              ))}
                            </RadioGroup>
                          </Box>
                        ))}
                          <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            size="large"
                            disabled={proctoringStrikes >= PROCTORING_STRIKE_LIMIT}
                            sx={{
                              py: 1.5,
                              background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                              fontWeight: 700,
                              textTransform: 'none'
                            }}
                          >
                            Submit Module Quiz
                          </Button>
                          {quizFeedback?.type === 'error' && (
                            <Button
                              variant="outlined"
                              fullWidth
                              onClick={() => {
                                setQuizAnswers({});
                                setQuizFeedback(null);
                                setQuizScore(null);
                                setQuizPassed(false);
                                setProctoringStrikes(0);
                                setQuizTimeRemaining(currentModule?.quizzes ? currentModule.quizzes.length * 120 : 600);
                                setQuizReady(false);
                              }}
                              sx={{
                                mt: 2,
                                py: 1.5,
                                borderColor: '#f5576c',
                                color: '#f5576c',
                                fontWeight: 600,
                                borderRadius: 2,
                                textTransform: 'none',
                                '&:hover': {
                                  borderColor: '#f093fb',
                                  backgroundColor: 'rgba(245, 87, 108, 0.1)'
                                }
                              }}
                            >
                              🔄 Reattempt Quiz
                            </Button>
                          )}
                          {quizFeedback && (
                            <Alert severity={quizFeedback.type} sx={{ mt: 2, borderRadius: 2 }}>
                              {quizFeedback.message}
                            </Alert>
                          )}
                      </form>
                    )}
                  </Box>
                </Box>
               )}
            </Box>

            <Divider sx={{ my: 4, borderColor: darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)' }} />

            {/* PART 2: COURSE EXAMS */}
             <Box id="final-exams-section" sx={{ mb: 4 }}>
               <Typography variant="h5" sx={{ fontWeight: 700, mb: 1, color: darkMode ? '#fff' : 'inherit' }}>
                 Final Exams
               </Typography>
               <Typography variant="body1" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                 Pass the final exam(s) to complete the course and earn your certificate.
               </Typography>
            </Box>

             {(effectiveCompleted < totalModules || !hasCompletedAllAssignments) ? (
               <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
                 <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                   🔒 Exams Locked
                 </Typography>
                 <Typography variant="body2" component="div">
                   To unlock the final exams, you must first:
                   <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                      <li>Watch all videos and pass all module quizzes ({effectiveCompleted}/{totalModules} completed)</li>
                      <li>Submit all assignments ({hasCompletedAllAssignments ? 'Done' : 'Pending'})</li>
                   </ul>
                 </Typography>
               </Alert>
             ) : (
                <Grid container spacing={3}>
                 {courseExams.map(exam => (
                    <Grid item xs={12} md={6} key={exam.id}>
                      <Card sx={{
                          borderRadius: 3,
                          bgcolor: darkMode ? '#2d2d44' : '#fff',
                          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                          transition: 'transform 0.2s',
                          '&:hover': { transform: 'translateY(-4px)' }
                      }}>
                        <CardContent>
                          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1, color: darkMode ? '#fff' : 'inherit' }}>
                            {exam.title}
                          </Typography>
                           <Typography variant="body2" sx={{ mb: 2, color: darkMode ? '#aaa' : 'text.secondary' }}>
                            Duration: {exam.durationMinutes} mins
                          </Typography>
                          <Button
                             variant="contained"
                             fullWidth
                             sx={{
                                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                textTransform: 'none',
                                fontWeight: 600
                             }}
                             onClick={() => {
                               // Navigate to exam detail page to start
                               window.location.href = `/exams/${exam.id}`;
                             }}
                          >
                            Go to Exam
                          </Button>
                        </CardContent>
                      </Card>
                    </Grid>
                 ))}
                 {courseExams.length === 0 && (
                   <Alert severity="info" sx={{ width: '100%' }}>No final exams configured for this course.</Alert>
                 )}
               </Grid>
             )}
          </Paper>
        )}

        {/* Reviews Tab Content */}
        {mainTab === 2 && (
          <Paper sx={{
            borderRadius: 4,
            p: 4,
            bgcolor: darkMode ? '#1e1e2f' : '#fff',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
            border: '1px solid rgba(255,255,255,0.8)'
          }}>
            <ReviewSection
              courseId={id}
              averageRating={course.averageRating}
              totalReviews={course.totalReviews}
              onRatingUpdate={(newAvg, newTotal) => {
                // Optionally reload course to get updated data
                loadCourse();
              }}
            />
          </Paper>
        )}

        {/* Discussions Tab Content */}
        {mainTab === 3 && (
          <Paper sx={{
            borderRadius: 4,
            p: 4,
            bgcolor: darkMode ? '#1e1e2f' : '#fff',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
            border: '1px solid rgba(255,255,255,0.8)'
          }}>
            <DiscussionForum courseId={id} moduleId={currentModule?.id} />
          </Paper>
        )}

        {/* Live Sessions Tab Content */}
        {mainTab === 4 && (
          <Paper sx={{
            borderRadius: 4,
            p: 4,
            bgcolor: darkMode ? '#1e1e2f' : '#fff',
            boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
            border: '1px solid rgba(255,255,255,0.8)'
          }}>
            <LiveSessions courseId={id} />
          </Paper>
        )}

        {/* Proctoring for module quizzes */}
        {((mainTab === 1 || (mainTab === 0 && showQuiz)) && moduleHasQuiz && !quizPassed && proctoringStrikes < PROCTORING_STRIKE_LIMIT) && <CameraProctor onSuspiciousActivity={handleSuspiciousActivity} />}

        {/* Tab Switch Warning Dialog */}
        <Dialog open={showProctoringWarning} onClose={() => setShowProctoringWarning(false)}>
          <DialogTitle sx={{ color: '#d32f2f', fontWeight: 'bold' }}>⚠️ Proctoring Warning</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Suspicious activity detected: <strong>{proctoringWarningMsg}</strong>
              <br/><br/>
              Strike: <strong>{proctoringStrikes} out of {PROCTORING_STRIKE_LIMIT}</strong>
              <br/><br/>
              If you exceed {PROCTORING_STRIKE_LIMIT} strikes, your quiz will be automatically submitted immediately.
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowProctoringWarning(false)} variant="contained" color="error">
              I Understand
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box >
  );
};

export default CoursePlayer;
