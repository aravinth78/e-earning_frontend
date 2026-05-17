import React, { useState, useEffect, useCallback } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import { wishlistAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';

const WishlistButton = ({ courseId, size = 'medium' }) => {
  const { user } = useAuth();
  const { showWarning, showError } = useNotification();
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [loading, setLoading] = useState(false);

  const checkWishlistStatus = useCallback(async () => {
    try {
      const response = await wishlistAPI.isInWishlist(courseId);
      setIsWishlisted(response.data.inWishlist);
    } catch (error) {
      console.error('Error checking wishlist:', error);
    }
  }, [courseId]);

  useEffect(() => {
    if (user) {
      checkWishlistStatus();
    }
  }, [courseId, user, checkWishlistStatus]);

  const toggleWishlist = async (e) => {
    e.stopPropagation(); // Prevent card click
    if (!user) {
      showWarning('Please login to add to wishlist');
      return;
    }

    setLoading(true);
    try {
      if (isWishlisted) {
        await wishlistAPI.removeFromWishlist(courseId);
        setIsWishlisted(false);
      } else {
        await wishlistAPI.addToWishlist(courseId);
        setIsWishlisted(true);
      }
    } catch (error) {
      console.error('Error toggling wishlist:', error);
      showError('Error updating wishlist');
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  return (
    <Tooltip title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}>
      <IconButton
        onClick={toggleWishlist}
        disabled={loading}
        size={size}
        color={isWishlisted ? 'error' : 'default'}
      >
        {isWishlisted ? <FavoriteIcon /> : <FavoriteBorderIcon />}
      </IconButton>
    </Tooltip>
  );
};

export default WishlistButton;
