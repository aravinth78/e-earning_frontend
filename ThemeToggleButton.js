import React from 'react';
import { Fab, Tooltip, Zoom } from '@mui/material';
import { DarkMode, LightMode } from '@mui/icons-material';
import { useThemeMode } from '../context/ThemeContext';

const ThemeToggleButton = () => {
  const { darkMode, toggleDarkMode } = useThemeMode();

  return (
    <Zoom in>
      <Tooltip title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'} placement="right">
        <Fab
          onClick={toggleDarkMode}
          sx={{
            position: 'fixed',
            bottom: 24,
            left: 24,
            zIndex: 1300,
            background: darkMode 
              ? 'linear-gradient(135deg, #ffd89b 0%, #f5a623 100%)'
              : 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)',
            color: darkMode ? '#1a1a2e' : '#ffffff',
            boxShadow: darkMode 
              ? '0 4px 20px rgba(255, 216, 155, 0.4)'
              : '0 4px 20px rgba(26, 26, 46, 0.4)',
            transition: 'all 0.3s ease',
            '&:hover': {
              background: darkMode 
                ? 'linear-gradient(135deg, #f5a623 0%, #ffd89b 100%)'
                : 'linear-gradient(135deg, #16213e 0%, #1a1a2e 100%)',
              transform: 'scale(1.1)',
              boxShadow: darkMode 
                ? '0 6px 25px rgba(255, 216, 155, 0.5)'
                : '0 6px 25px rgba(26, 26, 46, 0.5)',
            },
          }}
        >
          {darkMode ? <LightMode /> : <DarkMode />}
        </Fab>
      </Tooltip>
    </Zoom>
  );
};

export default ThemeToggleButton;
