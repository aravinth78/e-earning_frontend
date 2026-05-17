import React, { useState, useEffect } from 'react';
import { Chip, Box } from '@mui/material';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

/**
 * ExamCountdown
 * Props:
 *   scheduledAt — ISO date string for when the exam starts
 *   size        — 'small' | 'medium' (default 'small')
 */
const ExamCountdown = ({ scheduledAt, size = 'small' }) => {
  const [timeLeft, setTimeLeft] = useState(null);
  const [isUrgent, setIsUrgent] = useState(false);
  const [isStarted, setIsStarted] = useState(false);

  useEffect(() => {
    const compute = () => {
      const now = new Date();
      const target = new Date(scheduledAt);
      const diff = target - now;

      if (diff <= 0) {
        setIsStarted(true);
        setTimeLeft(null);
        return;
      }

      setIsStarted(false);
      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;

      setIsUrgent(diff < 30 * 60 * 1000); // < 30 minutes

      if (days > 0) {
        setTimeLeft(`${days}d ${hours}h ${minutes}m`);
      } else if (hours > 0) {
        setTimeLeft(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
      } else {
        setTimeLeft(`${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
      }
    };

    compute();
    const interval = setInterval(compute, 1000);
    return () => clearInterval(interval);
  }, [scheduledAt]);

  if (isStarted) {
    return (
      <Chip
        icon={<WarningAmberIcon style={{ fontSize: 16 }} />}
        label="Starting now!"
        size={size}
        sx={{
          background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
          color: 'white',
          fontWeight: 700,
          animation: 'pulse-urgent 1s infinite',
        }}
      />
    );
  }

  if (!timeLeft) return null;

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        '@keyframes pulse-urgent': {
          '0%, 100%': { opacity: 1, transform: 'scale(1)' },
          '50%': { opacity: 0.75, transform: 'scale(1.04)' },
        },
      }}
    >
      <Chip
        icon={
          isUrgent
            ? <WarningAmberIcon style={{ fontSize: 16 }} />
            : <AccessTimeIcon style={{ fontSize: 16 }} />
        }
        label={isUrgent ? `⚡ ${timeLeft}` : `⏱ ${timeLeft}`}
        size={size}
        sx={{
          background: isUrgent
            ? 'linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%)'
            : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          fontWeight: 700,
          letterSpacing: '0.04em',
          fontFamily: 'monospace',
          animation: isUrgent ? 'pulse-urgent 1s infinite' : 'none',
          transition: 'background 0.5s ease',
          '& .MuiChip-icon': { color: 'white' },
        }}
      />
    </Box>
  );
};

export default ExamCountdown;
