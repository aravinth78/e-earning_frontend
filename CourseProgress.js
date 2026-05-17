import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box, Container, Typography, Card, CardContent, Grid, Chip,
  LinearProgress, Button, Skeleton, Avatar, Divider, Stack
} from '@mui/material';
import {
  ArrowBack, CheckCircle, Lock, PlayCircle,
  EmojiEvents, TrendingUp, AccessTime, Assignment
} from '@mui/icons-material';
import { courseAPI, enrollmentAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

/* ─── Small SVG donut ring ─── */
const RingProgress = ({ pct = 0, size = 80, stroke = 8, color = '#667eea' }) => {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - pct / 100);
  return (
    <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke="rgba(0,0,0,0.08)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 1.2s ease' }}
        />
      </svg>
      <Typography variant="caption" sx={{
        position: 'absolute', top: '50%', left: '50%',
        transform: 'translate(-50%,-50%)',
        fontWeight: 800, fontSize: size * 0.17, color
      }}>
        {pct}%
      </Typography>
    </Box>
  );
};

const CourseProgress = () => {
  const { id: courseId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();

  const [course, setCourse] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [courseRes, enrollRes] = await Promise.all([
          courseAPI.getCourseById(courseId),
          enrollmentAPI.getEnrollment(user.id, courseId),
        ]);
        setCourse(courseRes.data);
        setEnrollment(enrollRes.data);
      } catch (err) {
        console.error('Error loading progress:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId, user.id]);

  const progressPct = enrollment?.progressPercentage || 0;
  const completedIds = new Set(enrollment?.completedModuleIds || []);
  const modules = course?.modules || [];

  const cardBg = darkMode ? '#1e1e2f' : '#fff';
  const textColor = darkMode ? '#fff' : 'inherit';
  const subColor = darkMode ? '#b0b0c0' : 'text.secondary';

  return (
    <Box sx={{ minHeight: '100vh', background: darkMode ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' }}>

      {/* Hero Banner */}
      <Box sx={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        py: 6, mb: 5, borderRadius: '0 0 30px 30px',
        boxShadow: '0 4px 30px rgba(102,126,234,0.3)'
      }}>
        <Container>
          <Button startIcon={<ArrowBack />} onClick={() => navigate('/dashboard')}
            sx={{ color: 'rgba(255,255,255,0.85)', mb: 2, textTransform: 'none', fontWeight: 600 }}>
            Back to Dashboard
          </Button>
          {loading ? (
            <>
              <Skeleton variant="text" height={50} width="55%" sx={{ bgcolor: 'rgba(255,255,255,0.2)', mb: 1 }} animation="wave" />
              <Skeleton variant="text" height={28} width="35%" sx={{ bgcolor: 'rgba(255,255,255,0.15)' }} animation="wave" />
            </>
          ) : (
            <>
              <Typography variant="h3" sx={{ color: 'white', fontWeight: 800, mb: 1 }}>
                📊 Course Progress
              </Typography>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                {course?.title}
              </Typography>
            </>
          )}
        </Container>
      </Box>

      <Container sx={{ pb: 8 }}>

        {/* ─── Top Summary Cards ─── */}
        <Grid container spacing={3} sx={{ mb: 5 }}>
          {/* Overall Progress Ring */}
          <Grid item xs={12} md={4}>
            <Card sx={{ borderRadius: 4, bgcolor: cardBg, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', p: 3 }}>
              {loading ? <Skeleton variant="rectangular" height={130} animation="wave" sx={{ borderRadius: 3 }} /> : (
                <Box display="flex" alignItems="center" gap={3}>
                  <RingProgress pct={progressPct} size={90} color="#667eea" />
                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, color: textColor }}>Overall Progress</Typography>
                    <Typography variant="body2" sx={{ color: subColor }}>
                      {completedIds.size} / {modules.length} modules completed
                    </Typography>
                    {progressPct === 100 && (
                      <Chip icon={<EmojiEvents />} label="Completed! 🎉" size="small"
                        sx={{ mt: 1, background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', color: 'white', fontWeight: 700 }} />
                    )}
                  </Box>
                </Box>
              )}
            </Card>
          </Grid>

          {/* Completed Count */}
          <Grid item xs={12} sm={6} md={4}>
            <Card sx={{ borderRadius: 4, bgcolor: cardBg, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
              {loading ? <Skeleton variant="rectangular" height={130} animation="wave" /> : (
                <>
                  <Box sx={{ background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)', p: 2.5 }}>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography variant="h3" sx={{ color: 'white', fontWeight: 800 }}>{completedIds.size}</Typography>
                        <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>Modules Done</Typography>
                      </Box>
                      <CheckCircle sx={{ fontSize: 55, color: 'rgba(255,255,255,0.25)' }} />
                    </Box>
                  </Box>
                </>
              )}
            </Card>
          </Grid>

          {/* Remaining Count */}
          <Grid item xs={12} sm={6} md={4}>
            <Card sx={{ borderRadius: 4, bgcolor: cardBg, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
              {loading ? <Skeleton variant="rectangular" height={130} animation="wave" /> : (
                <>
                  <Box sx={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', p: 2.5 }}>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography variant="h3" sx={{ color: 'white', fontWeight: 800 }}>{modules.length - completedIds.size}</Typography>
                        <Typography sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 600 }}>Remaining</Typography>
                      </Box>
                      <TrendingUp sx={{ fontSize: 55, color: 'rgba(255,255,255,0.25)' }} />
                    </Box>
                  </Box>
                </>
              )}
            </Card>
          </Grid>
        </Grid>

        {/* ─── Module-by-Module Breakdown ─── */}
        <Card sx={{ borderRadius: 4, bgcolor: cardBg, boxShadow: '0 4px 20px rgba(0,0,0,0.08)', overflow: 'hidden', mb: 4 }}>
          <Box sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', p: 3 }}>
            <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>
              📋 Module Breakdown
            </Typography>
          </Box>
          <CardContent sx={{ p: 3 }}>
            {loading && [...Array(5)].map((_, i) => (
              <Box key={i} sx={{ mb: 3 }}>
                <Skeleton variant="text" height={28} width="50%" animation="wave" />
                <Skeleton variant="rounded" height={10} animation="wave" sx={{ my: 1 }} />
                <Skeleton variant="text" height={20} width="30%" animation="wave" />
                <Divider sx={{ mt: 2 }} />
              </Box>
            ))}

            {!loading && modules.length === 0 && (
              <Typography color="text.secondary" sx={{ py: 4, textAlign: 'center' }}>
                No modules found in this course.
              </Typography>
            )}

            {!loading && modules.map((mod, idx) => {
              const done = completedIds.has(mod.id);
              const pctBar = done ? 100 : 0;
              return (
                <Box key={mod.id}>
                  <Box display="flex" alignItems="center" gap={2} sx={{ mb: 1.5 }}>
                    {/* Index badge */}
                    <Avatar sx={{
                      width: 36, height: 36, fontSize: 14, fontWeight: 800,
                      background: done
                        ? 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)'
                        : 'linear-gradient(135deg, #e0e0e0 0%, #bdbdbd 100%)',
                      color: done ? 'white' : '#555'
                    }}>
                      {done ? <CheckCircle sx={{ fontSize: 20 }} /> : idx + 1}
                    </Avatar>

                    <Box flexGrow={1}>
                      <Box display="flex" justifyContent="space-between" alignItems="center">
                        <Typography variant="body1" sx={{ fontWeight: 600, color: textColor }}>
                          {mod.title}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center">
                          {mod.durationMinutes && (
                            <Chip
                              icon={<AccessTime sx={{ fontSize: 14 }} />}
                              label={`${mod.durationMinutes} min`}
                              size="small"
                              variant="outlined"
                            />
                          )}
                          {mod.type && (
                            <Chip label={mod.type} size="small" sx={{ fontWeight: 600 }} />
                          )}
                          <Chip
                            icon={done ? <CheckCircle sx={{ fontSize: 14 }} /> : <Lock sx={{ fontSize: 14 }} />}
                            label={done ? 'Done' : 'Pending'}
                            size="small"
                            color={done ? 'success' : 'default'}
                            sx={{ fontWeight: 700 }}
                          />
                        </Stack>
                      </Box>

                      {/* Progress bar per module */}
                      <LinearProgress
                        variant="determinate"
                        value={pctBar}
                        sx={{
                          mt: 1, height: 8, borderRadius: 4,
                          bgcolor: darkMode ? '#2a2a3e' : '#e0e0e0',
                          '& .MuiLinearProgress-bar': {
                            background: done
                              ? 'linear-gradient(90deg, #11998e 0%, #38ef7d 100%)'
                              : 'linear-gradient(90deg, #667eea 0%, #764ba2 100%)',
                            borderRadius: 4,
                          }
                        }}
                      />
                    </Box>
                  </Box>
                  {idx < modules.length - 1 && <Divider sx={{ my: 2 }} />}
                </Box>
              );
            })}
          </CardContent>
        </Card>

        {/* ─── CTA ─── */}
        <Box display="flex" gap={2} flexWrap="wrap">
          <Button
            variant="contained"
            startIcon={<PlayCircle />}
            onClick={() => navigate(`/courses/${courseId}/play`)}
            sx={{
              borderRadius: 3, py: 1.5, px: 4, fontWeight: 700, textTransform: 'none',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              boxShadow: '0 4px 15px rgba(102,126,234,0.4)',
              '&:hover': { background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)' }
            }}
          >
            Continue Learning
          </Button>
          <Button
            variant="outlined"
            startIcon={<Assignment />}
            onClick={() => navigate('/certificates')}
            sx={{ borderRadius: 3, py: 1.5, px: 4, fontWeight: 700, textTransform: 'none', borderWidth: 2 }}
          >
            My Certificates
          </Button>
        </Box>

      </Container>
    </Box>
  );
};

export default CourseProgress;
