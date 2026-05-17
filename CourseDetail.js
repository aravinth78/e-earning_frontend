import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, Typography, Button, Box, Tabs, Tab, Paper, Chip, Stack } from '@mui/material';
import { Publish, Edit } from '@mui/icons-material';
import { courseAPI, enrollmentAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import ReviewSection from '../components/ReviewSection';
import WishlistButton from '../components/WishlistButton';
import LiveSessions from '../components/LiveSessions';
import DiscussionForum from '../components/DiscussionForum';

const CourseDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError } = useNotification();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [enrolled, setEnrolled] = useState(false);
  const [tabValue, setTabValue] = useState(0);

  const loadCourseDetails = useCallback(async () => {
    const response = await courseAPI.getCourseById(id);
    setCourse(response.data);
  }, [id]);

  const checkEnrollment = useCallback(async () => {
    if (!user?.id) {
      setEnrolled(false);
      return;
    }
    try {
      await enrollmentAPI.getEnrollment(user.id, id);
      setEnrolled(true);
    } catch (error) {
      setEnrolled(false);
    }
  }, [user?.id, id]);

  useEffect(() => {
    loadCourseDetails();
    checkEnrollment();
  }, [loadCourseDetails, checkEnrollment]);

  const handleEnroll = async () => {
    try {
      await enrollmentAPI.enrollStudent(user.id, id);
      setEnrolled(true);
      showSuccess('Successfully enrolled!');
    } catch (error) {
      showError('Enrollment failed: ' + error.message);
    }
  };

  const handlePublishCourse = async () => {
    if (!window.confirm('Are you sure you want to publish this course? It will be visible to all users.')) {
      return;
    }
    try {
      await courseAPI.publishCourse(id);
      showSuccess('Course published successfully! It is now visible in Explore Courses.');
      loadCourseDetails();
    } catch (error) {
      showError('Failed to publish course: ' + error.message);
    }
  };

  const canManageCourse = user && course && (user.id === course.creatorId || user.role === 'ADMIN');

  if (!course) return <div>Loading...</div>;

  return (
    <Box sx={{ 
      backgroundColor: darkMode ? '#1a1a2e' : '#f5f7fa', 
      minHeight: '100vh', 
      pb: 6 
    }}>
      {/* Diagonal Split Header with Banner */}
      <Box sx={{
        position: 'relative',
        height: '250px',
        overflow: 'hidden',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '0 0 30px 30px',
        boxShadow: '0 10px 40px rgba(102, 126, 234, 0.3)',
        mb: 4
      }}>
        <Container sx={{ 
          height: '100%', 
          display: 'flex', 
          alignItems: 'center',
          position: 'relative',
          zIndex: 2
        }}>
          {/* Left Side - Course Info */}
          <Box sx={{ 
            flex: 1, 
            pr: 4,
            color: 'white',
            maxWidth: '50%'
          }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="h3" sx={{ fontWeight: 800, color: 'white' }}>
                {course.title}
              </Typography>
              <WishlistButton courseId={id} size="large" />
            </Box>
            <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.95)', mb: 2 }}>
              👨‍🏫 By {course.creatorName}
            </Typography>
            <Stack direction="row" spacing={1} mb={2} flexWrap="wrap" gap={1}>
              <Chip 
                label={course.isPublished ? '✅ Published' : '📝 Draft'} 
                sx={{
                  background: course.isPublished 
                    ? 'rgba(67, 233, 123, 0.9)'
                    : 'rgba(255, 236, 210, 0.9)',
                  color: course.isPublished ? 'white' : '#333',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  backdropFilter: 'blur(10px)'
                }}
              />
              <Chip 
                label={course.visibility === 'COLLEGE_ONLY' ? '🏫 College Only' : '🌍 Global'} 
                sx={{
                  background: 'rgba(255,255,255,0.25)',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  backdropFilter: 'blur(10px)'
                }}
              />
            </Stack>
            
            {canManageCourse && (
              <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
                <Button 
                  variant="contained" 
                  startIcon={<Publish />}
                  onClick={handlePublishCourse}
                  disabled={course.isPublished}
                  sx={{
                    borderRadius: 2,
                    px: 3,
                    py: 1.2,
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    background: course.isPublished 
                      ? 'rgba(67, 233, 123, 0.9)'
                      : 'rgba(255,255,255,0.95)',
                    color: course.isPublished ? 'white' : '#667eea',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.2)',
                    '&:hover': {
                      background: course.isPublished 
                        ? 'rgba(67, 233, 123, 1)'
                        : 'white',
                    }
                  }}
                >
                  {course.isPublished ? 'PUBLISHED' : 'Publish Course'}
                </Button>
                <Button 
                  variant="outlined" 
                  startIcon={<Edit />}
                  onClick={() => navigate(`/courses/${id}/edit`)}
                  sx={{
                    borderRadius: 2,
                    px: 3,
                    py: 1.2,
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    borderWidth: 2,
                    borderColor: 'white',
                    color: 'white',
                    backgroundColor: 'rgba(255,255,255,0.1)',
                    backdropFilter: 'blur(10px)',
                    '&:hover': {
                      borderWidth: 2,
                      borderColor: 'white',
                      backgroundColor: 'rgba(255,255,255,0.2)'
                    }
                  }}
                >
                  Edit Course
                </Button>
              </Stack>
            )}
          </Box>
        </Container>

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
            {/* Overlay for better contrast */}
            <Box sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'linear-gradient(to right, rgba(102, 126, 234, 0.3), transparent)',
            }} />
          </Box>
        )}
      </Box>

      <Container sx={{ mt: 5, pb: 6 }}>
        <Paper elevation={8} sx={{ 
          p: 5, 
          borderRadius: 4,
          background: darkMode ? '#1e1e2f' : 'white',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)'
        }}>
      
      <Typography variant="body1" paragraph sx={{ color: darkMode ? '#e0e0e0' : '#555', lineHeight: 1.8, mb: 3 }}>
        {course.description}
      </Typography>
      
      {user && user.role !== 'ADMIN' && (
        !enrolled ? (
          <Button 
            variant="contained" 
            size="large" 
            onClick={handleEnroll}
            sx={{
              borderRadius: 2,
              px: 5,
              py: 1.5,
              fontSize: '1.1rem',
              fontWeight: 600,
              background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
              boxShadow: '0 4px 15px rgba(240, 147, 251, 0.4)',
              '&:hover': {
                background: 'linear-gradient(135deg, #f5576c 0%, #f093fb 100%)',
                boxShadow: '0 6px 20px rgba(240, 147, 251, 0.6)',
                transform: 'translateY(-2px)'
              }
            }}
          >
            🎓 Enroll Now
          </Button>
        ) : (
          <Button 
            variant="contained" 
            size="large" 
            onClick={() => navigate(`/courses/${id}/play`)}
            sx={{
              borderRadius: 2,
              px: 5,
              py: 1.5,
              fontSize: '1.1rem',
              fontWeight: 600,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                boxShadow: '0 6px 20px rgba(102, 126, 234, 0.6)',
                transform: 'translateY(-2px)'
              }
            }}
          >
            🚀 Start Learning
          </Button>
        )
      )}
      
      {user && user.role === 'ADMIN' && (
        <Chip label="Admin View - Monitoring Only" color="secondary" size="large" sx={{ mb: 2 }} />
      )}
      
      {user && user.role === 'ADMIN' && (
        <Chip label="Admin View - Monitoring Only" color="secondary" sx={{ mb: 2 }} />
      )}

      <Box sx={{ mt: 4 }}>
        <Tabs 
          value={tabValue} 
          onChange={(e, v) => setTabValue(v)}
          sx={{
            '& .MuiTab-root': {
              fontWeight: 600,
              fontSize: '0.95rem',
              '&.Mui-selected': {
                color: '#667eea'
              }
            },
            '& .MuiTabs-indicator': {
              height: 3,
              borderRadius: '3px 3px 0 0',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
            }
          }}
        >
          <Tab label="Modules" />
          <Tab label="About" />
          <Tab label="Reviews" disabled={!enrolled && user?.role !== 'ADMIN'} />
          <Tab label="Discussions" disabled={!enrolled && user?.role !== 'ADMIN'} />
          <Tab label="Live Sessions" disabled={!enrolled && user?.role !== 'ADMIN'} />
        </Tabs>
        
        {tabValue === 0 && (
          <Paper sx={{ mt: 2, p: 2, bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
            {course.modules.map((module, index) => (
              <Box key={module.id} sx={{ mb: 2, p: 2, border: '1px solid', borderColor: darkMode ? '#444' : '#ddd', borderRadius: 1 }}>
                <Typography variant="h6" sx={{ color: darkMode ? '#fff' : 'inherit' }}>
                  Module {index + 1}: {module.title}
                </Typography>
                <Typography sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>{module.description}</Typography>
                {module.durationMinutes > 0 && (
                  <Typography variant="caption" color="primary" sx={{ mt: 1, display: 'block' }}>
                    ⏱️ Duration: {module.durationMinutes} minutes
                  </Typography>
                )}
                {module.quizzes && module.quizzes.length > 0 && (
                  <Typography variant="caption" color="secondary" sx={{ mt: 0.5, display: 'block' }}>
                    📝 Quiz: {module.quizzes.length} questions
                  </Typography>
                )}
              </Box>
            ))}
          </Paper>
        )}
        
        {tabValue === 1 && (
          <Paper sx={{ mt: 2, p: 2, bgcolor: darkMode ? '#1e1e2f' : '#fff' }}>
            <Typography variant="h6" sx={{ color: darkMode ? '#fff' : 'inherit' }}>Course Information</Typography>
            <Typography sx={{ color: darkMode ? '#e0e0e0' : 'inherit' }}>Total Modules: {course.modules.length}</Typography>
            <Typography sx={{ color: darkMode ? '#e0e0e0' : 'inherit' }}>Enrolled Students: {course.enrolledCount}</Typography>
            <Typography sx={{ color: darkMode ? '#e0e0e0' : 'inherit' }}>Category: {course.category}</Typography>
          </Paper>
        )}
        
        {tabValue === 2 && (
          <ReviewSection 
            courseId={id} 
            averageRating={course.averageRating}
            totalReviews={course.totalReviews}
          />
        )}
        
        {tabValue === 3 && (
          <Box sx={{ mt: 2 }}>
            <DiscussionForum courseId={id} />
          </Box>
        )}
        
        {tabValue === 4 && (
          <Box sx={{ mt: 2 }}>
            <LiveSessions courseId={id} courseName={course?.title} />
          </Box>
        )}
      </Box>
      </Paper>
      </Container>
    </Box>
  );
};

export default CourseDetail;
