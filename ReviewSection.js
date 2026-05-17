import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Rating,
  TextField,
  Button,
  Card,
  CardContent,
  Avatar,
  IconButton,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
} from '@mui/material';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import ThumbDownIcon from '@mui/icons-material/ThumbDown';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { reviewAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const ReviewSection = ({ courseId, averageRating, totalReviews, onRatingUpdate }) => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const [reviews, setReviews] = useState([]);
  const [myReview, setMyReview] = useState(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [ratingDistribution, setRatingDistribution] = useState({ 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  // Local state for dynamic updates
  const [localAverageRating, setLocalAverageRating] = useState(averageRating || 0);
  const [localTotalReviews, setLocalTotalReviews] = useState(totalReviews || 0);

  useEffect(() => {
    fetchReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  // Update local state when props change
  useEffect(() => {
    setLocalAverageRating(averageRating || 0);
    setLocalTotalReviews(totalReviews || 0);
  }, [averageRating, totalReviews]);

  const fetchReviews = async () => {
    try {
      const response = await reviewAPI.getCourseReviews(courseId);
      setReviews(response.data);
      
      // Calculate rating distribution and update local totals
      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      let totalRating = 0;
      response.data.forEach(review => {
        distribution[review.rating]++;
        totalRating += review.rating;
      });
      setRatingDistribution(distribution);
      
      // Update local counts dynamically
      const newTotalReviews = response.data.length;
      const newAverageRating = newTotalReviews > 0 ? totalRating / newTotalReviews : 0;
      setLocalTotalReviews(newTotalReviews);
      setLocalAverageRating(Math.round(newAverageRating * 10) / 10);
      
      // Notify parent component if callback provided
      if (onRatingUpdate) {
        onRatingUpdate(newAverageRating, newTotalReviews);
      }

      // Check if user already reviewed
      if (user?.role === 'STUDENT') {
        const userReview = response.data.find(r => r.userId === user.id);
        if (userReview) {
          setMyReview(userReview);
          setRating(userReview.rating);
          setComment(userReview.comment);
        }
      }
    } catch (error) {
      console.error('Error fetching reviews:', error);
    }
  };

  const handleSubmitReview = async () => {
    if (rating === 0) {
      showWarning('Please select a rating');
      return;
    }

    setLoading(true);
    try {
      if (myReview) {
        await reviewAPI.updateReview(myReview.id, { rating, comment });
        showSuccess('Review updated successfully!');
      } else {
        await reviewAPI.createReview({ courseId, rating, comment, userName: user.name });
        showSuccess('Review submitted successfully!');
      }
      setEditDialogOpen(false);
      fetchReviews();
    } catch (error) {
      showError(error.response?.data?.message || 'Error submitting review');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;

    try {
      await reviewAPI.deleteReview(reviewId);
      showSuccess('Review deleted successfully!');
      setMyReview(null);
      setRating(0);
      setComment('');
      fetchReviews();
    } catch (error) {
      showError('Error deleting review');
    }
  };

  const handleHelpful = async (reviewId) => {
    try {
      await reviewAPI.markHelpful(reviewId);
      fetchReviews();
    } catch (error) {
      console.error('Error marking helpful:', error);
    }
  };

  const handleUnhelpful = async (reviewId) => {
    try {
      await reviewAPI.markUnhelpful(reviewId);
      fetchReviews();
    } catch (error) {
      console.error('Error marking unhelpful:', error);
    }
  };

  const getRatingPercentage = (ratingValue) => {
    const total = Object.values(ratingDistribution).reduce((a, b) => a + b, 0);
    return total > 0 ? (ratingDistribution[ratingValue] / total) * 100 : 0;
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 700, color: darkMode ? '#fff' : 'inherit' }}>
        Student Reviews
      </Typography>

      {/* Rating Summary */}
      <Card sx={{ mb: 3, p: 2, bgcolor: darkMode ? '#2a2a3d' : 'background.paper' }}>
        <Box sx={{ display: 'flex', gap: 4 }}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h2" sx={{ color: darkMode ? '#fff' : 'inherit' }}>{localAverageRating?.toFixed(1) || 0}</Typography>
            <Rating value={localAverageRating || 0} readOnly precision={0.1} />
            <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
              {localTotalReviews || 0} reviews
            </Typography>
          </Box>
          
          <Box sx={{ flex: 1 }}>
            {[5, 4, 3, 2, 1].map((value) => (
              <Box key={value} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Typography variant="body2" sx={{ width: 60, color: darkMode ? '#ddd' : 'inherit' }}>
                  {value} stars
                </Typography>
                <LinearProgress
                  variant="determinate"
                  value={getRatingPercentage(value)}
                  sx={{ flex: 1, height: 8, borderRadius: 1 }}
                />
                <Typography variant="body2" sx={{ width: 40, color: darkMode ? '#ddd' : 'inherit' }}>
                  {Math.round(getRatingPercentage(value))}%
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>
      </Card>

      {/* Write Review (Students Only) */}
      {user?.role === 'STUDENT' && (
        <Card sx={{ mb: 3, p: 2, bgcolor: darkMode ? '#2a2a3d' : 'background.paper' }}>
          <Typography variant="h6" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit' }}>
            {myReview ? 'Your Review' : 'Write a Review'}
          </Typography>
          {myReview && !editDialogOpen ? (
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                <Rating value={myReview.rating} readOnly />
                <IconButton size="small" onClick={() => setEditDialogOpen(true)}>
                  <EditIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" onClick={() => handleDeleteReview(myReview.id)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Box>
              <Typography variant="body2" sx={{ color: darkMode ? '#ddd' : 'inherit' }}>{myReview.comment}</Typography>
            </Box>
          ) : !myReview ? (
            <Box>
              <Rating
                value={rating}
                onChange={(e, newValue) => setRating(newValue)}
                size="large"
                sx={{ mb: 2 }}
              />
              <TextField
                fullWidth
                multiline
                rows={4}
                placeholder="Share your experience with this course..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                sx={{ mb: 2 }}
              />
              <Button
                variant="contained"
                onClick={handleSubmitReview}
                disabled={loading || rating === 0}
              >
                Submit Review
              </Button>
            </Box>
          ) : null}
        </Card>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Your Review</DialogTitle>
        <DialogContent>
          <Rating
            value={rating}
            onChange={(e, newValue) => setRating(newValue)}
            size="large"
            sx={{ mb: 2, mt: 1 }}
          />
          <TextField
            fullWidth
            multiline
            rows={4}
            placeholder="Share your experience with this course..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSubmitReview} disabled={loading}>
            Update Review
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reviews List */}
      <Box>
        {reviews.map((review) => (
          <Card key={review.id} sx={{ mb: 2, bgcolor: darkMode ? '#2a2a3d' : 'background.paper' }}>
            <CardContent>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <Avatar>{review.userName?.[0]?.toUpperCase()}</Avatar>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Typography variant="subtitle1" sx={{ color: darkMode ? '#fff' : 'inherit' }}>{review.userName}</Typography>
                    {!review.approved && (
                      <Chip label="Pending Moderation" size="small" color="warning" />
                    )}
                  </Box>
                  <Rating value={review.rating} readOnly size="small" />
                  <Typography variant="caption" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }} display="block">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1, color: darkMode ? '#ddd' : 'inherit' }}>
                    {review.comment}
                  </Typography>
                  
                  {/* Helpful buttons */}
                  {user && review.userId !== user.id && (
                    <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                      <Button
                        size="small"
                        startIcon={review.helpfulVotes?.includes(user.id) ? <ThumbUpIcon /> : <ThumbUpOutlinedIcon />}
                        onClick={() => handleHelpful(review.id)}
                        color={review.helpfulVotes?.includes(user.id) ? 'primary' : 'inherit'}
                        variant={review.helpfulVotes?.includes(user.id) ? 'contained' : 'outlined'}
                      >
                        Helpful ({review.helpfulVotes?.length || 0})
                      </Button>
                      <Button
                        size="small"
                        startIcon={review.unhelpfulVotes?.includes(user.id) ? <ThumbDownIcon /> : <ThumbDownOutlinedIcon />}
                        onClick={() => handleUnhelpful(review.id)}
                        color={review.unhelpfulVotes?.includes(user.id) ? 'error' : 'inherit'}
                        variant={review.unhelpfulVotes?.includes(user.id) ? 'contained' : 'outlined'}
                      >
                        Not Helpful ({review.unhelpfulVotes?.length || 0})
                      </Button>
                    </Box>
                  )}
                </Box>
              </Box>
            </CardContent>
          </Card>
        ))}
      </Box>
    </Box>
  );
};

export default ReviewSection;
