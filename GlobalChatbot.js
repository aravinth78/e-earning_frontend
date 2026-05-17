import React, { useState, useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Box, Paper, Typography, TextField, IconButton, Fab, Zoom,
  Avatar, CircularProgress, Tooltip, Badge
} from '@mui/material';
import {
  SmartToy, Send, Close, Minimize, OpenInFull,
  Psychology, AutoAwesome
} from '@mui/icons-material';
import { chatbotAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

const GlobalChatbot = () => {
  const location = useLocation();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: "Hi! I'm your AI learning assistant. How can I help you today? 🎓",
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Pages where chatbot should be hidden
  const hiddenPaths = [
    '/take-exam',
    '/login',
    '/register'
  ];
  
  // Check if chatbot should be hidden on course player page
  const isCoursePlayerPage = () => {
    return location.pathname.includes('/play');
  };

  // Check if chatbot should be visible
  const shouldShowChatbot = () => {
    if (!user) return false; // Not logged in
    
    // Check if current path starts with any hidden path
    const isHiddenPage = hiddenPaths.some(path => location.pathname.startsWith(path));
    
    // Hide on course player page (has its own AI assistant)
    if (isCoursePlayerPage()) return false;
    
    return !isHiddenPage;
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Close chatbot when navigating to exam
  useEffect(() => {
    if (location.pathname.startsWith('/take-exam')) {
      setIsOpen(false);
    }
  }, [location.pathname]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    try {
      // Get context from current page
      let context = 'General E-Learning Platform';
      if (location.pathname.includes('/courses/')) {
        context = 'Course Learning';
      } else if (location.pathname.includes('/exams')) {
        context = 'Exam Preparation';
      } else if (location.pathname.includes('/assignments')) {
        context = 'Assignments';
      }

      const response = await chatbotAPI.chat(inputMessage, context);
      
      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: response.data.response || response.data.message || "I'm here to help! Could you please rephrase your question?",
        timestamp: new Date()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Chatbot error:', error);
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: "I'm sorry, I couldn't process your request. Please try again later.",
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Don't render if should be hidden
  if (!shouldShowChatbot()) {
    return null;
  }

  return (
    <>
      {/* Floating Chat Button */}
      <Zoom in={!isOpen}>
        <Tooltip title="AI Learning Assistant" placement="left">
          <Fab
            color="primary"
            onClick={() => setIsOpen(true)}
            sx={{
              position: 'fixed',
              bottom: 24,
              right: 24,
              zIndex: 1000,
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              boxShadow: '0 4px 20px rgba(102, 126, 234, 0.4)',
              '&:hover': {
                background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                transform: 'scale(1.1)',
              },
              transition: 'all 0.3s ease'
            }}
          >
            <Badge 
              color="success" 
              variant="dot"
              sx={{ '& .MuiBadge-dot': { animation: 'pulse 2s infinite' } }}
            >
              <SmartToy sx={{ fontSize: 28 }} />
            </Badge>
          </Fab>
        </Tooltip>
      </Zoom>

      {/* Chat Window */}
      <Zoom in={isOpen}>
        <Paper
          elevation={12}
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            width: isMinimized ? 300 : 380,
            height: isMinimized ? 60 : 520,
            zIndex: 1001,
            borderRadius: 3,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            transition: 'all 0.3s ease',
            boxShadow: '0 8px 40px rgba(0,0,0,0.2)'
          }}
        >
          {/* Header */}
          <Box
            sx={{
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              color: 'white',
              p: 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              cursor: 'pointer'
            }}
            onClick={() => isMinimized && setIsMinimized(false)}
          >
            <Box display="flex" alignItems="center" gap={1.5}>
              <Avatar sx={{ bgcolor: 'rgba(255,255,255,0.2)', width: 36, height: 36 }}>
                <Psychology />
              </Avatar>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                  AI Assistant
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.9 }}>
                  {isTyping ? 'Typing...' : 'Online'}
                </Typography>
              </Box>
            </Box>
            <Box>
              <IconButton 
                size="small" 
                onClick={(e) => { e.stopPropagation(); setIsMinimized(!isMinimized); }}
                sx={{ color: 'white', mr: 0.5 }}
              >
                {isMinimized ? <OpenInFull fontSize="small" /> : <Minimize fontSize="small" />}
              </IconButton>
              <IconButton 
                size="small" 
                onClick={(e) => { e.stopPropagation(); setIsOpen(false); }}
                sx={{ color: 'white' }}
              >
                <Close fontSize="small" />
              </IconButton>
            </Box>
          </Box>

          {/* Messages Area */}
          {!isMinimized && (
            <>
              <Box
                sx={{
                  flex: 1,
                  overflowY: 'auto',
                  p: 2,
                  bgcolor: darkMode ? '#1e1e2f' : '#f8f9fa',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2
                }}
              >
                {messages.map((msg) => (
                  <Box
                    key={msg.id}
                    sx={{
                      display: 'flex',
                      justifyContent: msg.type === 'user' ? 'flex-end' : 'flex-start',
                      alignItems: 'flex-end',
                      gap: 1
                    }}
                  >
                    {msg.type === 'bot' && (
                      <Avatar sx={{ 
                        width: 28, 
                        height: 28, 
                        bgcolor: '#667eea',
                        fontSize: '0.8rem'
                      }}>
                        <AutoAwesome sx={{ fontSize: 16 }} />
                      </Avatar>
                    )}
                    <Paper
                      elevation={0}
                      sx={{
                        p: 1.5,
                        maxWidth: '80%',
                        borderRadius: msg.type === 'user' 
                          ? '16px 16px 4px 16px' 
                          : '16px 16px 16px 4px',
                        bgcolor: msg.type === 'user' 
                          ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                          : (darkMode ? '#2a2a3d' : 'white'),
                        background: msg.type === 'user' 
                          ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
                          : (darkMode ? '#2a2a3d' : 'white'),
                        color: msg.type === 'user' ? 'white' : (darkMode ? '#fff' : 'inherit'),
                        boxShadow: msg.type === 'user' 
                          ? '0 2px 8px rgba(102, 126, 234, 0.3)' 
                          : '0 2px 8px rgba(0,0,0,0.08)'
                      }}
                    >
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>
                        {msg.text}
                      </Typography>
                      <Typography 
                        variant="caption" 
                        sx={{ 
                          display: 'block', 
                          mt: 0.5, 
                          opacity: 0.7,
                          fontSize: '0.65rem'
                        }}
                      >
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </Typography>
                    </Paper>
                  </Box>
                ))}
                
                {isTyping && (
                  <Box display="flex" alignItems="center" gap={1}>
                    <Avatar sx={{ width: 28, height: 28, bgcolor: '#667eea' }}>
                      <AutoAwesome sx={{ fontSize: 16 }} />
                    </Avatar>
                    <Paper sx={{ p: 1.5, borderRadius: '16px 16px 16px 4px', bgcolor: darkMode ? '#2a2a3d' : 'white' }}>
                      <Box display="flex" gap={0.5}>
                        <Box sx={{ 
                          width: 8, height: 8, bgcolor: '#667eea', borderRadius: '50%',
                          animation: 'bounce 1.4s infinite ease-in-out',
                          animationDelay: '0s'
                        }} />
                        <Box sx={{ 
                          width: 8, height: 8, bgcolor: '#667eea', borderRadius: '50%',
                          animation: 'bounce 1.4s infinite ease-in-out',
                          animationDelay: '0.2s'
                        }} />
                        <Box sx={{ 
                          width: 8, height: 8, bgcolor: '#667eea', borderRadius: '50%',
                          animation: 'bounce 1.4s infinite ease-in-out',
                          animationDelay: '0.4s'
                        }} />
                      </Box>
                    </Paper>
                  </Box>
                )}
                <div ref={messagesEndRef} />
              </Box>

              {/* Input Area */}
              <Box
                sx={{
                  p: 2,
                  borderTop: '1px solid',
                  borderColor: darkMode ? '#333' : 'divider',
                  bgcolor: darkMode ? '#1e1e2f' : 'white',
                  display: 'flex',
                  gap: 1
                }}
              >
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Ask me anything..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={isTyping}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 3,
                      bgcolor: darkMode ? '#2a2a3d' : '#f8f9fa',
                      color: darkMode ? '#fff' : 'inherit',
                      '& input': { color: darkMode ? '#fff' : 'inherit' },
                      '& input::placeholder': { color: darkMode ? '#aaa' : 'inherit' }
                    }
                  }}
                />
                <IconButton
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isTyping}
                  sx={{
                    bgcolor: '#667eea',
                    color: 'white',
                    '&:hover': { bgcolor: '#764ba2' },
                    '&.Mui-disabled': { bgcolor: '#e0e0e0' }
                  }}
                >
                  {isTyping ? <CircularProgress size={20} color="inherit" /> : <Send />}
                </IconButton>
              </Box>
            </>
          )}
        </Paper>
      </Zoom>

      {/* CSS Animations */}
      <style>
        {`
          @keyframes bounce {
            0%, 80%, 100% { transform: translateY(0); }
            40% { transform: translateY(-6px); }
          }
          @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.5; }
            100% { opacity: 1; }
          }
        `}
      </style>
    </>
  );
};

export default GlobalChatbot;