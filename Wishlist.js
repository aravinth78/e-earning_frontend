import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  Button,
  Box,
  IconButton,
  Chip,
  Rating,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useNavigate } from 'react-router-dom';
import { wishlistAPI, courseAPI } from '../utils/api';
import { useThemeMode } from '../context/ThemeContext';

const Wishlist = () => {
  const navigate = useNavigate();
  const { darkMode } = useThemeMode();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchWishlist();
  }, []);

  const fetchWishlist = async () => {
    try {
      const wishlistResponse = await wishlistAPI.getWishlist();
      const courseIds = wishlistResponse.data.courseIds;

      if (courseIds.length > 0) {
        const coursePromises = courseIds.map(id => courseAPI.getCourseById(id));
        const courseResponses = await Promise.all(coursePromises);
        setCourses(courseResponses.map(res => res.data));
      }
    } catch (error) {
      console.error('Error fetching wishlist:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (courseId) => {
    try {
      await wishlistAPI.removeFromWishlist(courseId);
      setCourses(courses.filter(c => c.id !== courseId));
    } catch (error) {
      console.error('Error removing from wishlist:', error);
    }
  };

  const handleClearAll = async () => {
    if (!window.confirm('Are you sure you want to clear your entire wishlist?')) return;

    try {
      await wishlistAPI.clearWishlist();
      setCourses([]);
    } catch (error) {
      console.error('Error clearing wishlist:', error);
    }
  };

  if (loading) {
    return (
      <Container sx={{ py: 4 }}>
        <Typography>Loading...</Typography>
      </Container>
    );
  }

  return (
    <Box sx={{ 
      backgroundColor: darkMode ? '#1a1a2e' : '#f5f7fa', 
      minHeight: '100vh', 
      pb: 6 
    }}>
      <Box sx={{
        background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        py: 8,
        mb: 5,
        borderRadius: '0 0 30px 30px'
      }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Box>
              <Typography variant="h3" sx={{ color: 'white', fontWeight: 800 }}>
                ❤️ My Wishlist ({courses.length})
              </Typography>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)', mt: 2 }}>
                Save courses for later
              </Typography>
            </Box>
            {courses.length > 0 && (
              <Button 
                variant="contained" 
                onClick={handleClearAll}
                sx={{
                  borderRadius: 2,
                  px: 3,
                  py: 1.2,
                  background: 'white',
                  color: '#f5576c',
                  fontWeight: 600,
                  '&:hover': {
                    background: '#ffe0e0',
                    transform: 'translateY(-2px)'
                  }
                }}
              >
                Clear All
              </Button>
            )}
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg">

      {courses.length === 0 ? (
        <Card sx={{ 
          p: 6, 
          textAlign: 'center',
          borderRadius: 4,
          background: darkMode ? 'linear-gradient(135deg, #2d2d44 0%, #1e1e2f 100%)' : 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'
        }}>
          <Typography variant="h4" sx={{ mb: 2, fontWeight: 700, color: darkMode ? '#fff' : 'inherit' }}>
            💔 Your wishlist is empty
          </Typography>
          <Typography variant="body1" sx={{ mb: 3, color: darkMode ? '#aaa' : 'text.secondary' }}>
            Browse courses and add them to your wishlist to save for later
          </Typography>
          <Button 
            variant="contained" 
            size="large"
            onClick={() => navigate('/courses')}
            sx={{
              borderRadius: 2,
              px: 5,
              py: 1.5,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              fontWeight: 600,
              fontSize: '1.05rem',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
              }
            }}
          >
            Explore Courses
          </Button>
        </Card>
      ) : (
        <Grid container spacing={3}>
          {courses.map((course) => (
            <Grid item xs={12} key={course.id}>
              <Card sx={{ 
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                borderRadius: 4,
                overflow: 'hidden',
                transition: 'all 0.3s ease',
                border: '2px solid transparent',
                boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                bgcolor: darkMode ? '#1e1e2f' : '#fff',
                '&:hover': {
                  transform: 'translateY(-5px)',
                  boxShadow: '0 12px 40px rgba(240, 147, 251, 0.3)',
                  borderColor: '#f093fb'
                }
              }}>
                {course.thumbnailUrl ? (
                  <CardMedia
                    component="img"
                    sx={{ 
                      width: { xs: '100%', sm: 280 },
                      height: { xs: 200, sm: 'auto' },
                      objectFit: 'cover'
                    }}
                    image={`http://localhost:8080${course.thumbnailUrl}`}
                    alt={course.title}
                  />
                ) : (
                  <Box sx={{
                    width: { xs: '100%', sm: 280 },
                    minHeight: { xs: 200, sm: '100%' },
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <Typography variant="h1" sx={{ color: 'white', fontWeight: 700, opacity: 0.3 }}>
                      {course.title?.charAt(0) || '📚'}
                    </Typography>
                  </Box>
                )}
                <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0 }}>
                  <CardContent sx={{ flex: 1, p: 3 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                      <Box sx={{ flex: 1, minWidth: 0, pr: 2 }}>
                        <Typography variant="h6" gutterBottom sx={{ fontWeight: 600, color: darkMode ? '#fff' : 'inherit' }}>
                          {course.title}
                        </Typography>
                        <Typography variant="body2" sx={{ mb: 1.5, color: darkMode ? '#aaa' : 'text.secondary' }}>
                          by {course.creatorName}
                        </Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                          <Rating value={course.averageRating || 0} readOnly size="small" precision={0.1} />
                          <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                            {course.averageRating?.toFixed(1) || 0.0} ({course.totalReviews || 0})
                          </Typography>
                        </Box>
                        {course.category && (
                          <Chip 
                            label={course.category} 
                            size="small" 
                            sx={{ 
                              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                              color: 'white',
                              fontWeight: 600
                            }} 
                          />
                        )}
                      </Box>
                      <IconButton 
                        onClick={() => handleRemove(course.id)} 
                        color="error"
                        sx={{
                          '&:hover': {
                            background: 'rgba(244, 67, 54, 0.1)'
                          }
                        }}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </Box>
                    <Typography
                      variant="body2"
                      sx={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        lineHeight: 1.6,
                        color: darkMode ? '#aaa' : 'text.secondary'
                      }}
                    >
                      {course.description}
                    </Typography>
                  </CardContent>
                  <Box sx={{ p: 3, pt: 0 }}>
                    <Button
                      variant="contained"
                      fullWidth
                      onClick={() => navigate(`/courses/${course.id}`)}
                      sx={{
                        borderRadius: 2,
                        py: 1.5,
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        fontWeight: 600,
                        fontSize: '1rem',
                        textTransform: 'none',
                        boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                          boxShadow: '0 6px 20px rgba(102, 126, 234, 0.4)',
                          transform: 'translateY(-2px)'
                        }
                      }}
                    >
                      View Course →
                    </Button>
                  </Box>
                </Box>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
      </Container>
    </Box>
  );
};

export default Wishlist;
