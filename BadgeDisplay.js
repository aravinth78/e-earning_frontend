import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Tooltip,
  Chip,
} from '@mui/material';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import StarIcon from '@mui/icons-material/Star';
import LocalFireDepartmentIcon from '@mui/icons-material/LocalFireDepartment';
import SchoolIcon from '@mui/icons-material/School';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import { badgeAPI } from '../utils/api';
import { useThemeMode } from '../context/ThemeContext';

const BADGE_ICONS = {
  COURSE_COMPLETED: SchoolIcon,
  FIRST_COURSE: StarIcon,
  FIVE_COURSES: EmojiEventsIcon,
  TEN_COURSES: EmojiEventsIcon,
  PERFECT_QUIZ: StarIcon,
  STREAK_7_DAYS: LocalFireDepartmentIcon,
  STREAK_30_DAYS: LocalFireDepartmentIcon,
  EARLY_BIRD: StarIcon,
  HELPFUL_REVIEWER: ThumbUpIcon,
  TOP_CONTRIBUTOR: EmojiEventsIcon,
};

const BADGE_COLORS = {
  COURSE_COMPLETED: '#4CAF50',
  FIRST_COURSE: '#FFD700',
  FIVE_COURSES: '#FF9800',
  TEN_COURSES: '#FF5722',
  PERFECT_QUIZ: '#2196F3',
  STREAK_7_DAYS: '#FF6B6B',
  STREAK_30_DAYS: '#FF1744',
  EARLY_BIRD: '#9C27B0',
  HELPFUL_REVIEWER: '#00BCD4',
  TOP_CONTRIBUTOR: '#FFD700',
};

const BadgeDisplay = ({ userId, compact = false }) => {
  const { darkMode } = useThemeMode();
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBadges();
  }, [userId]);

  const fetchBadges = async () => {
    try {
      const response = userId
        ? await badgeAPI.getUserBadgesByUserId(userId)
        : await badgeAPI.getUserBadges();
      setBadges(response.data);
    } catch (error) {
      console.error('Error fetching badges:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return null;

  if (compact) {
    return (
      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
        {badges.slice(0, 5).map((badge) => {
          const IconComponent = BADGE_ICONS[badge.type] || EmojiEventsIcon;
          return (
            <Tooltip key={badge.id} title={`${badge.title}: ${badge.description}`}>
              <Chip
                icon={<IconComponent />}
                label={badge.title}
                size="small"
                sx={{
                  bgcolor: BADGE_COLORS[badge.type],
                  color: 'white',
                }}
              />
            </Tooltip>
          );
        })}
        {badges.length > 5 && (
          <Chip label={`+${badges.length - 5} more`} size="small" />
        )}
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Badges & Achievements ({badges.length})
      </Typography>
      {badges.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No badges earned yet. Keep learning to earn achievements!
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {badges.map((badge) => {
            const IconComponent = BADGE_ICONS[badge.type] || EmojiEventsIcon;
            return (
              <Grid item xs={12} sm={6} md={4} key={badge.id}>
                <Card
                  sx={{
                    height: '100%',
                    borderTop: 3,
                    borderColor: BADGE_COLORS[badge.type],
                    bgcolor: darkMode ? '#2a2a3d' : 'background.paper',
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                      <Box
                        sx={{
                          p: 1,
                          borderRadius: '50%',
                          bgcolor: BADGE_COLORS[badge.type],
                          color: 'white',
                          display: 'flex',
                        }}
                      >
                        <IconComponent />
                      </Box>
                      <Box>
                        <Typography variant="subtitle1" fontWeight="bold" sx={{ color: darkMode ? '#fff' : 'inherit' }}>
                          {badge.title}
                        </Typography>
                        <Typography variant="caption" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                          {new Date(badge.earnedAt).toLocaleDateString()}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                      {badge.description}
                    </Typography>
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Box>
  );
};

export default BadgeDisplay;
