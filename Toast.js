import React, { useEffect } from 'react';
import { Snackbar, Alert, Box, Typography } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { useToast } from '../context/ToastContext';

const ICONS = {
  success: <CheckCircleOutlineIcon />,
  error:   <ErrorOutlineIcon />,
  info:    <InfoOutlinedIcon />,
  warning: <WarningAmberIcon />,
};

const GRADIENTS = {
  success: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
  error:   'linear-gradient(135deg, #ff416c 0%, #ff4b2b 100%)',
  info:    'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  warning: 'linear-gradient(135deg, #f7971e 0%, #ffd200 100%)',
};

const SingleToast = ({ id, message, severity, duration, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  return (
    <Snackbar
      open
      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      sx={{ position: 'relative', mb: 1 }}
    >
      <Alert
        icon={ICONS[severity]}
        onClose={() => onClose(id)}
        severity={severity}
        variant="filled"
        sx={{
          background: GRADIENTS[severity],
          color: 'white',
          fontWeight: 600,
          borderRadius: 3,
          boxShadow: '0 8px 32px rgba(0,0,0,0.18)',
          minWidth: 280,
          '& .MuiAlert-icon': { color: 'white' },
          '& .MuiAlert-action button': { color: 'white' },
          animation: 'slideInRight 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
          '@keyframes slideInRight': {
            from: { opacity: 0, transform: 'translateX(60px)' },
            to:   { opacity: 1, transform: 'translateX(0)' },
          },
        }}
      >
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {message}
        </Typography>
      </Alert>
    </Snackbar>
  );
};

/**
 * <Toast /> — Drop this once in App.js inside <ToastProvider>.
 * It renders all active toasts stacked at the bottom-right.
 */
const Toast = () => {
  const { toasts, removeToast } = useToast();

  return (
    <Box
      sx={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        pointerEvents: 'none',
        '& > *': { pointerEvents: 'all' },
      }}
    >
      {toasts.map((t) => (
        <SingleToast key={t.id} {...t} onClose={removeToast} />
      ))}
    </Box>
  );
};

export default Toast;
