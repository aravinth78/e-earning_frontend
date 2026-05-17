import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Grid, Card, CardContent, CardMedia, Typography, Button, TextField, Box, Chip, Stack, Skeleton, Alert, Rating } from '@mui/material';
import { courseAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import WishlistButton from '../components/WishlistButton';

const CourseList = () => {
  const { user, refreshUser } = useAuth();
  const { darkMode } = useThemeMode();
  const [courses, setCourses] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Refresh user profile on mount to get latest college/role updates
  useEffect(() => {
    if (user) {
      refreshUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      
      console.log('=== LOADING COURSES ===');
      console.log('User ID:', user?.id);
      console.log('User College ID:', user?.collegeId);
      console.log('User College Name:', user?.collegeDisplayName);
      console.log('User Role:', user?.role);
      console.log('Timestamp:', new Date().toLocaleTimeString());
      
      const response = user
        ? await courseAPI.getAvailableCourses(user.id)
        : await courseAPI.getPublishedCourses();
      
      console.log('✅ Courses loaded:', response.data.length);
      console.log('Course titles:', response.data.map(c => c.title).slice(0, 5));
      console.log('Full course details:');
      response.data.forEach((c, idx) => {
        console.log(`  ${idx + 1}. ${c.title}`);
        console.log(`     - Visibility: ${c.visibility}`);
        console.log(`     - Target Colleges: ${c.targetCollegeIds?.join(', ') || 'None'}`);
        console.log(`     - Creator: ${c.creatorName || c.creatorId}`);
      });
      console.log('======================');
      
      setCourses(response.data);
    } catch (error) {
      console.error('❌ Error loading courses:', error);
      console.error('Error details:', error.response?.data);
      setError('Unable to load courses right now.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    console.log('🔄 CourseList useEffect triggered - reloading courses');
    console.log('Trigger reason - collegeId:', user?.collegeId, 'role:', user?.role);
    loadCourses();
  }, [loadCourses, user?.collegeId, user?.role, user?.collegeDisplayName]);

  const handleSearch = async () => {
    const query = searchQuery.trim();
    if (!query) {
      loadCourses();
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = user
        ? await courseAPI.searchCoursesForUser(query, user.id)
        : await courseAPI.searchCourses(query);
      setCourses(response.data);
    } catch (error) {
      console.error('Error searching courses:', error);
      setError('Unable to search courses right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ 
      backgroundColor: darkMode ? '#1a1a2e' : '#f5f7fa', 
      minHeight: '100vh', 
      pb: 6 
    }}>
      <Box sx={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        py: 8,
        borderRadius: '0 0 40px 40px',
        boxShadow: '0 4px 30px rgba(102, 126, 234, 0.3)',
        mb: 5
      }}>
        <Container>
          <Typography variant="h3" sx={{ 
            color: 'white', 
            fontWeight: 800,
            mb: 2 
          }}>
            🎓 Explore Courses
          </Typography>
          <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
            Discover your next learning adventure
          </Typography>
        </Container>
      </Box>

      <Container sx={{ mt: 0, pb: 6 }}>
        {/* Search Box */}
        <Box sx={{ 
          display: 'flex', 
          gap: 2, 
          mb: 5,
          backgroundColor: darkMode ? '#1e1e2f' : 'white',
          p: 3,
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
        }}>
          <TextField
            fullWidth
            placeholder="Search for courses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            sx={{
              backgroundColor: darkMode ? '#2d2d44' : 'white',
              borderRadius: 3,
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                color: darkMode ? '#e0e0e0' : 'inherit',
                '& fieldset': { border: '1px solid', borderColor: darkMode ? '#444' : '#ddd' },
                '&:hover fieldset': { borderColor: '#667eea' },
                '&.Mui-focused fieldset': { border: '2px solid #667eea' }
              },
              '& .MuiInputBase-input::placeholder': {
                color: darkMode ? '#aaa' : '#888',
                opacity: 1
              }
            }}
          />
          <Button 
            variant="contained" 
            onClick={handleSearch}
            sx={{
              borderRadius: 3,
              px: 4,
              minWidth: '120px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              fontWeight: 600,
              boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                boxShadow: '0 6px 20px rgba(102, 126, 234, 0.6)'
              }
            }}
          >
            Search
          </Button>
        </Box>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        {/* Course Grid / Skeleton */}
        <Grid container spacing={4} sx={{ mt: 1 }}>
        {loading && [...Array(6)].map((_, i) => (
          <Grid item xs={12} md={4} key={`skel-${i}`}>
            <Card sx={{ borderRadius: 4, overflow: 'hidden', bgcolor: 'background.paper' }}>
              <Skeleton variant="rectangular" height={200} animation="wave" sx={{ bgcolor: 'rgba(102,126,234,0.08)' }} />
              <CardContent sx={{ p: 3 }}>
                <Skeleton variant="text" height={32} width="75%" animation="wave" sx={{ mb: 1 }} />
                <Skeleton variant="text" height={20} animation="wave" />
                <Skeleton variant="text" height={20} width="60%" animation="wave" sx={{ mb: 2 }} />
                <Skeleton variant="text" height={20} width="40%" animation="wave" sx={{ mb: 2 }} />
                <Skeleton variant="rounded" height={44} animation="wave" sx={{ borderRadius: 2, bgcolor: 'rgba(102,126,234,0.12)' }} />
              </CardContent>
            </Card>
          </Grid>
        ))}
        {!loading && courses.map((course) => (
          <Grid item xs={12} md={4} key={course.id}>
            <Card sx={{
              height: '100%',
              borderRadius: 4,
              overflow: 'hidden',
              transition: 'all 0.3s ease',
              border: '2px solid transparent',
              backgroundColor: darkMode ? '#1e1e2f' : '#fff',
              '&:hover': {
                transform: 'translateY(-8px)',
                boxShadow: '0 12px 40px rgba(102, 126, 234, 0.3)',
                borderColor: '#667eea'
              }
            }}>
              {course.thumbnailUrl && (
                <Box sx={{ position: 'relative' }}>
                  <CardMedia 
                    component="img" 
                    height="200" 
                    image={`http://localhost:8080${course.thumbnailUrl}`} 
                    alt={course.title} 
                    sx={{ objectFit: 'cover' }}
                  />
                  <Box sx={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    height: '50%',
                    background: 'linear-gradient(to top, rgba(0,0,0,0.7), transparent)'
                  }} />
                </Box>
              )}
              {!course.thumbnailUrl && (
                <Box sx={{ 
                  height: 200, 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Typography variant="h4" sx={{ color: 'white', opacity: 0.3, fontWeight: 800 }}>
                    {course.title.substring(0, 1)}
                  </Typography>
                </Box>
              )}
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', mb: 1 }}>
                  <Typography variant="h6" sx={{ fontWeight: 700, flex: 1, color: darkMode ? '#fff' : 'inherit' }}>{course.title}</Typography>
                  <WishlistButton courseId={course.id} size="small" />
                </Box>
                <Typography variant="body2" sx={{ mb: 2, minHeight: 40, color: darkMode ? '#aaa' : 'text.secondary' }}>
                  {course.description?.substring(0, 80)}...
                </Typography>
                <Typography variant="body2" sx={{ mb: 1, fontWeight: 600, color: '#667eea' }}>
                  👨‍🏫 {course.creatorName}
                </Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                  <Rating value={course.averageRating || 0} readOnly size="small" precision={0.1} />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {course.averageRating?.toFixed(1) || 0}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    ({course.totalReviews || 0} reviews)
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ mb: 2, color: darkMode ? '#aaa' : '#666' }}>
                  👥 {course.enrolledCount} students enrolled
                </Typography>
                <Stack direction="row" spacing={1} mb={2} flexWrap="wrap" gap={1}>
                  <Chip
                    label={course.visibility === 'COLLEGE_ONLY' ? '🏫 College Exclusive' : '🌍 Global'}
                    sx={{
                      background: course.visibility === 'COLLEGE_ONLY' 
                        ? 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)'
                        : 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                      color: 'white',
                      fontWeight: 600
                    }}
                    size="small"
                  />
                  <Chip
                    label={course.targetAudience || 'BOTH'}
                    size="small"
                    sx={{ fontWeight: 600 }}
                  />
                </Stack>
                <Button
                  variant="contained"
                  fullWidth
                  onClick={() => navigate(`/courses/${course.id}`)}
                  sx={{
                    borderRadius: 2,
                    py: 1.3,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    fontWeight: 600,
                    fontSize: '0.95rem',
                    boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                      boxShadow: '0 6px 20px rgba(102, 126, 234, 0.5)',
                      transform: 'scale(1.02)'
                    }
                  }}
                >
                  View Course →
                </Button>
              </CardContent>
            </Card>
          </Grid>
        ))}
        {!loading && !courses.length && (
          <Grid item xs={12}>
            <Alert severity="info">No courses match your filters right now.</Alert>
          </Grid>
        )}
        </Grid>
      </Container>
    </Box>
  );
};

export default CourseList;
