import React, { useState, useEffect } from 'react';
import {
  Container, Typography, Box, Paper, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Avatar, CircularProgress,
  Chip, Fade, styled, useTheme
} from '@mui/material';
import { EmojiEvents, LocalFireDepartment, AutoAwesome } from '@mui/icons-material';
import { leaderboardAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const StyledTableRow = styled(TableRow)(({ theme, darkMode }) => ({
  transition: 'all 0.3s ease',
  backgroundColor: darkMode ? '#1a1a2e' : '#ffffff',
  '&:hover': {
    backgroundColor: darkMode ? '#16213e' : '#f5f5f5',
    transform: 'scale(1.01)',
    boxShadow: darkMode ? '0 4px 15px rgba(0,0,0,0.3)' : '0 4px 15px rgba(0,0,0,0.1)',
    zIndex: 1,
    position: 'relative',
  },
}));

const RankBadge = styled(Box)(({ rank }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: 40,
  height: 40,
  borderRadius: '50%',
  fontWeight: 'bold',
  fontSize: '1.1rem',
  background: rank === 1 
    ? 'linear-gradient(135deg, #ffd700 0%, #f79d00 100%)' 
    : rank === 2 
    ? 'linear-gradient(135deg, #e0e0e0 0%, #9e9e9e 100%)'
    : rank === 3 
    ? 'linear-gradient(135deg, #cd7f32 0%, #8b4513 100%)'
    : 'transparent',
  color: rank <= 3 ? '#fff' : 'inherit',
  boxShadow: rank <= 3 ? '0 4px 10px rgba(0,0,0,0.2)' : 'none',
}));

const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const { darkMode } = useThemeMode();
  const theme = useTheme();
  const { user } = useAuth();
  const { showError } = useNotification();

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        const response = await leaderboardAPI.getGlobalLeaderboard();
        setLeaderboard(response.data);
      } catch (error) {
        console.error('Error fetching leaderboard:', error);
        showError('Failed to load leaderboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, [showError]);

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: darkMode ? '#0f0f1a' : '#f5f7fa' }}>
      <Box sx={{ flexGrow: 1, p: { xs: 2, md: 4 }, transition: 'all 0.3s ease' }}>
        <Container maxWidth="lg">
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
            <EmojiEvents sx={{ fontSize: 40, color: '#ffd700', mr: 2 }} />
            <Typography variant="h3" sx={{ 
              fontWeight: 800, 
              background: 'linear-gradient(45deg, #ffd700, #ff8c00)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              Global Leaderboard
            </Typography>
          </Box>

          <Typography variant="subtitle1" sx={{ mb: 4, color: darkMode ? '#aaa' : '#666' }}>
            Compete with students worldwide! Earn XP by passing exams and completing courses. Maintain your learning streak to secure your top spot.
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
              <CircularProgress size={60} thickness={4} sx={{ color: '#ff8c00' }} />
            </Box>
          ) : (
            <Fade in={!loading}>
              <TableContainer component={Paper} elevation={0} sx={{ 
                borderRadius: 4, 
                overflow: 'hidden',
                background: darkMode ? 'rgba(26, 26, 46, 0.8)' : '#ffffff',
                backdropFilter: 'blur(10px)',
                border: `1px solid ${darkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`
              }}>
                <Table>
                  <TableHead sx={{ bgcolor: darkMode ? 'rgba(0,0,0,0.2)' : '#f8f9fa' }}>
                    <TableRow>
                      <TableCell align="center" sx={{ fontWeight: 'bold' }}>Rank</TableCell>
                      <TableCell sx={{ fontWeight: 'bold' }}>Student</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 'bold' }}>Total XP</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 'bold' }}>Current Streak</TableCell>
                      <TableCell align="center" sx={{ fontWeight: 'bold' }}>Longest Streak</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {leaderboard.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                          <Typography variant="body1" color="textSecondary">
                            No data available yet. Start learning to get on the board!
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      leaderboard.map((student, index) => {
                        const rank = index + 1;
                        const isCurrentUser = user && student.id === user.id;

                        return (
                          <StyledTableRow 
                            key={student.id} 
                            darkMode={darkMode}
                            sx={{
                              ...(isCurrentUser && {
                                borderLeft: '4px solid #ff8c00',
                                backgroundColor: darkMode ? 'rgba(255, 140, 0, 0.1)' : 'rgba(255, 140, 0, 0.05)',
                              })
                            }}
                          >
                            <TableCell align="center">
                              <RankBadge rank={rank}>
                                {rank <= 3 ? <EmojiEvents fontSize="small" sx={{ mr: 0.5 }} /> : null}
                                {rank}
                              </RankBadge>
                            </TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                <Avatar src={student.profilePicture} sx={{ width: 40, height: 40, mr: 2 }} />
                                <Box>
                                  <Typography variant="subtitle2" sx={{ fontWeight: isCurrentUser ? 700 : 500 }}>
                                    {student.fullName} {isCurrentUser && '(You)'}
                                  </Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell align="center">
                              <Chip 
                                icon={<AutoAwesome sx={{ color: '#ffd700 !important' }} />}
                                label={student.totalXp}
                                sx={{ 
                                  bgcolor: darkMode ? 'rgba(255, 215, 0, 0.1)' : '#fff8e1',
                                  color: '#ffb300',
                                  fontWeight: 'bold',
                                  px: 1
                                }}
                              />
                            </TableCell>
                            <TableCell align="center">
                              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ff6b6b' }}>
                                <LocalFireDepartment fontSize="small" sx={{ mr: 0.5 }} />
                                <Typography fontWeight="bold">{student.currentStreak} Days</Typography>
                              </Box>
                            </TableCell>
                            <TableCell align="center">
                              <Typography variant="body2" color="textSecondary">
                                {student.longestStreak} Days
                              </Typography>
                            </TableCell>
                          </StyledTableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Fade>
          )}
        </Container>
      </Box>
    </Box>
  );
};

export default Leaderboard;
