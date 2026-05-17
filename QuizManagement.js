import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Paper,
  Typography,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  List,
  ListItem,
  ListItemText,
  Chip,
  Alert,
  CircularProgress,
  Radio,
  RadioGroup,
  FormControlLabel,
  Grid,
} from '@mui/material';
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  AutoAwesome as AutoAwesomeIcon,
  Quiz as QuizIcon,
} from '@mui/icons-material';
import { courseAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';

const QuizManagement = () => {
  const { courseId } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const navigate = useNavigate();
  
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [selectedModule, setSelectedModule] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [quizForm, setQuizForm] = useState({
    question: '',
    options: ['', '', '', ''],
    correctAnswerIndex: 0,
    points: 10,
  });

  const loadCourse = useCallback(async () => {
    try {
      setLoading(true);
      const response = await courseAPI.getCourseById(courseId);
      setCourse(response.data);
      setModules(response.data.modules || []);
      
      // Check if user has permission
      if (user.role !== 'ADMIN' && response.data.creatorId !== user.id) {
        setError('You do not have permission to manage quizzes for this course.');
      }
    } catch (err) {
      setError('Failed to load course');
    } finally {
      setLoading(false);
    }
  }, [courseId, user.role, user.id]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  const loadQuizzes = async (moduleId) => {
    try {
      setLoading(true);
      const response = await courseAPI.getModuleQuizzes(courseId, moduleId);
      setQuizzes(response.data);
      setSelectedModule(moduleId);
    } catch (err) {
      setError('Failed to load quizzes');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDialog = (quiz = null) => {
    if (quiz) {
      setEditingQuiz(quiz);
      setQuizForm({
        question: quiz.question,
        options: quiz.options,
        correctAnswerIndex: quiz.correctAnswerIndex,
        points: quiz.points,
      });
    } else {
      setEditingQuiz(null);
      setQuizForm({
        question: '',
        options: ['', '', '', ''],
        correctAnswerIndex: 0,
        points: 10,
      });
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setEditingQuiz(null);
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...quizForm.options];
    newOptions[index] = value;
    setQuizForm({ ...quizForm, options: newOptions });
  };

  const handleSubmitQuiz = async () => {
    if (!selectedModule) {
      setError('Please select a module first');
      return;
    }

    if (!quizForm.question.trim()) {
      setError('Question is required');
      return;
    }

    if (quizForm.options.some(opt => !opt.trim())) {
      setError('All options must be filled');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      if (editingQuiz) {
        await courseAPI.updateQuiz(courseId, selectedModule, editingQuiz.id, quizForm);
        setSuccess('Quiz updated successfully!');
      } else {
        await courseAPI.addQuizToModule(courseId, selectedModule, quizForm);
        setSuccess('Quiz added successfully!');
      }
      
      handleCloseDialog();
      loadQuizzes(selectedModule);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this quiz?')) {
      return;
    }

    try {
      setLoading(true);
      await courseAPI.deleteQuiz(courseId, selectedModule, quizId);
      setSuccess('Quiz deleted successfully!');
      loadQuizzes(selectedModule);
    } catch (err) {
      setError('Failed to delete quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateQuizzes = async (moduleId) => {
    if (!window.confirm('This will generate AI-powered quizzes for this module. Continue?')) {
      return;
    }

    try {
      setLoading(true);
      setError('');
      const response = await courseAPI.generateQuizzes(courseId, moduleId);
      setSuccess(`Successfully generated ${response.data.count} quizzes!`);
      if (selectedModule === moduleId) {
        loadQuizzes(moduleId);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate quizzes');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !course) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh" sx={{
        background: darkMode 
          ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
          : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)'
      }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)'
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)' 
    }}>
      {/* Header */}
      <Box sx={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        py: 6,
        pb: 10,
        borderRadius: '0 0 40px 40px',
        boxShadow: '0 4px 30px rgba(102, 126, 234, 0.3)'
      }}>
        <Container maxWidth="lg">
          <Box display="flex" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="h3" sx={{ fontWeight: 800, color: 'white', mb: 1 }}>
                <QuizIcon sx={{ mr: 2, verticalAlign: 'middle', fontSize: 50 }} />
                Quiz Management
              </Typography>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                {course?.title}
              </Typography>
            </Box>
            <Button
              variant="contained"
              onClick={() => navigate(`/courses/${courseId}`)}
              sx={{
                borderRadius: 3,
                px: 4,
                py: 1.5,
                background: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(10px)',
                fontWeight: 600,
                '&:hover': {
                  background: 'rgba(255,255,255,0.3)'
                }
              }}
            >
              ← Back to Course
            </Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ mt: -6, pb: 6 }}>

        {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccess('')}>{success}</Alert>}

        <Grid container spacing={3}>
          {/* Modules List */}
          <Grid item xs={12} md={4}>
            <Paper elevation={8} sx={{ 
              p: 3, 
              borderRadius: 4, 
              maxHeight: '70vh', 
              overflow: 'auto',
              boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
            }}>
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2, color: '#667eea' }}>
                📚 Course Modules
              </Typography>
              {modules.length === 0 ? (
                <Alert severity="info" sx={{ borderRadius: 2 }}>No modules found in this course</Alert>
              ) : (
                <List>
                  {modules.map((module, index) => (
                    <ListItem
                      key={module.id}
                      button
                      selected={selectedModule === module.id}
                      onClick={() => loadQuizzes(module.id)}
                      sx={{
                        borderRadius: 3,
                        mb: 1.5,
                        border: selectedModule === module.id 
                          ? '2px solid #667eea' 
                          : '2px solid transparent',
                        background: selectedModule === module.id 
                          ? 'linear-gradient(135deg, rgba(102, 126, 234, 0.1) 0%, rgba(118, 75, 162, 0.1) 100%)'
                          : '#fff',
                        boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          backgroundColor: 'rgba(102, 126, 234, 0.05)',
                          transform: 'translateX(5px)'
                        },
                      }}
                    >
                      <ListItemText
                        primary={<Typography sx={{ fontWeight: 600 }}>{`${index + 1}. ${module.title}`}</Typography>}
                        secondary={`${module.quizzes?.length || 0} quizzes`}
                      />
                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleGenerateQuizzes(module.id);
                        }}
                        sx={{ 
                          ml: 1,
                          bgcolor: '#fce4ec',
                          '&:hover': { bgcolor: '#f8bbd9' }
                        }}
                      >
                        <AutoAwesomeIcon fontSize="small" color="secondary" />
                      </IconButton>
                    </ListItem>
                  ))}
                </List>
              )}
            </Paper>
          </Grid>

          {/* Quizzes Display */}
          <Grid item xs={12} md={8}>
            {!selectedModule ? (
              <Paper elevation={8} sx={{ 
                p: 6, 
                borderRadius: 4, 
                textAlign: 'center',
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)',
                background: 'rgba(255,255,255,0.95)'
              }}>
                <QuizIcon sx={{ fontSize: 80, color: '#667eea', mb: 2, opacity: 0.5 }} />
                <Typography variant="h5" color="textSecondary" sx={{ fontWeight: 600 }}>
                  Select a module to view and manage quizzes
                </Typography>
              </Paper>
            ) : (
              <Paper elevation={8} sx={{ 
                p: 3, 
                borderRadius: 4,
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
              }}>
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
                  <Typography variant="h6" sx={{ fontWeight: 700, color: '#667eea' }}>
                    📝 Quiz Questions ({quizzes.length})
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={() => handleOpenDialog()}
                    sx={{
                      borderRadius: 3,
                      px: 3,
                      py: 1.2,
                      fontWeight: 600,
                      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                      boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                        boxShadow: '0 6px 20px rgba(102, 126, 234, 0.5)'
                      }
                    }}
                  >
                    Add Quiz
                  </Button>
                </Box>

                {quizzes.length === 0 ? (
                  <Box sx={{ 
                    p: 4, 
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)',
                    borderRadius: 3
                  }}>
                    <AutoAwesomeIcon sx={{ fontSize: 60, color: '#f5576c', mb: 2 }} />
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>
                      No quizzes found
                    </Typography>
                    <Typography color="textSecondary">
                      Add quizzes manually or generate with AI!
                    </Typography>
                  </Box>
                ) : (
                  <Box>
                    {quizzes.map((quiz, index) => (
                      <Card key={quiz.id} sx={{ 
                        mb: 2, 
                        borderRadius: 3,
                        border: '2px solid transparent',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          boxShadow: '0 8px 24px rgba(102, 126, 234, 0.2)',
                          borderColor: '#667eea'
                        }
                      }}>
                        <Box sx={{
                          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                          p: 1.5,
                          px: 2,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}>
                          <Typography sx={{ fontWeight: 700, color: 'white' }}>
                            Question {index + 1}
                          </Typography>
                          <Box>
                            <IconButton
                              size="small"
                              onClick={() => handleOpenDialog(quiz)}
                              sx={{ color: 'white', mr: 1 }}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                            <IconButton
                              size="small"
                              onClick={() => handleDeleteQuiz(quiz.id)}
                              sx={{ color: 'white' }}
                            >
                              <DeleteIcon fontSize="small" />
                            </IconButton>
                          </Box>
                        </Box>
                        <CardContent sx={{ p: 3 }}>
                          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                            {quiz.question}
                          </Typography>
                          <RadioGroup value={quiz.correctAnswerIndex}>
                            {quiz.options.map((option, optIndex) => (
                              <FormControlLabel
                                key={optIndex}
                                value={optIndex}
                                control={<Radio />}
                                label={option}
                                sx={{
                                  backgroundColor: optIndex === quiz.correctAnswerIndex 
                                    ? 'rgba(67, 233, 123, 0.15)' 
                                    : 'transparent',
                                  borderRadius: 2,
                                  pl: 1,
                                  mb: 0.5,
                                  border: optIndex === quiz.correctAnswerIndex 
                                    ? '1px solid #43e97b' 
                                    : '1px solid transparent',
                                }}
                              />
                            ))}
                          </RadioGroup>
                          <Chip
                            label={`${quiz.points} points`}
                            size="small"
                            sx={{ 
                              mt: 2,
                              fontWeight: 600,
                              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                              color: 'white'
                            }}
                          />
                        </CardContent>
                      </Card>
                    ))}
                  </Box>
                )}
              </Paper>
            )}
          </Grid>
        </Grid>

        {/* Add/Edit Quiz Dialog */}
        <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
          <DialogTitle sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            fontWeight: 700,
            fontSize: '1.5rem'
          }}>
            {editingQuiz ? '✏️ Edit Quiz Question' : '➕ Add New Quiz Question'}
          </DialogTitle>
          <DialogContent sx={{ p: 4 }}>
            <Box sx={{ pt: 2 }}>
              <TextField
                fullWidth
                label="Question"
                value={quizForm.question}
                onChange={(e) => setQuizForm({ ...quizForm, question: e.target.value })}
                multiline
                rows={2}
                sx={{ 
                  mb: 3,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    '&:hover fieldset': { borderColor: '#667eea' },
                    '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
                  }
                }}
              />

              <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 700, color: '#667eea' }}>
                📋 Answer Options (select the correct one)
              </Typography>
              {quizForm.options.map((option, index) => (
                <Box key={index} display="flex" alignItems="center" mb={2} sx={{
                  p: 1,
                  borderRadius: 2,
                  border: quizForm.correctAnswerIndex === index ? '2px solid #43e97b' : '2px solid transparent',
                  background: quizForm.correctAnswerIndex === index ? 'rgba(67, 233, 123, 0.1)' : 'transparent',
                  transition: 'all 0.3s ease'
                }}>
                  <Radio
                    checked={quizForm.correctAnswerIndex === index}
                    onChange={() => setQuizForm({ ...quizForm, correctAnswerIndex: index })}
                    sx={{ mr: 1 }}
                  />
                  <TextField
                    fullWidth
                    label={`Option ${index + 1}`}
                    value={option}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    placeholder={`Enter option ${index + 1}`}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        borderRadius: 2
                      }
                    }}
                  />
                </Box>
              ))}

              <TextField
                fullWidth
                type="number"
                label="Points"
                value={quizForm.points}
                onChange={(e) => setQuizForm({ ...quizForm, points: parseInt(e.target.value) || 0 })}
                sx={{ 
                  mt: 2,
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2
                  }
                }}
                inputProps={{ min: 1 }}
              />
            </Box>
          </DialogContent>
          <DialogActions sx={{ p: 3, gap: 2 }}>
            <Button 
              onClick={handleCloseDialog}
              sx={{ borderRadius: 2, px: 3 }}
            >
              Cancel
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmitQuiz}
              disabled={loading}
              sx={{
                borderRadius: 2,
                px: 4,
                fontWeight: 600,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                }
              }}
            >
              {editingQuiz ? 'Update' : 'Add'} Quiz
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    </Box>
  );
};

export default QuizManagement;
