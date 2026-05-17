import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Card,
  CardContent,
  Button,
  Box,
  Grid,
  Chip,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tabs,
  Tab,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Paper,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Radio,
  RadioGroup,
  FormControlLabel,
  Checkbox,
  Stepper,
  Step,
  StepLabel,
  Tooltip,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import EditIcon from '@mui/icons-material/Edit';
import AddIcon from '@mui/icons-material/Add';
import CodeIcon from '@mui/icons-material/Code';
import QuizIcon from '@mui/icons-material/Quiz';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { assignmentAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const AssignmentManagement = () => {
  const { courseId } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructions: '',
    dueDate: '',
    maxScore: 100,
    type: 'FILE_UPLOAD',
    allowLateSubmission: false,
    enablePeerReview: false,
    peerReviewCount: 3,
    moduleId: '',
    // Quiz fields
    quizQuestions: [],
    passingScore: 60,
    // Code fields
    testCases: [],
    allowedLanguages: [],
    timeLimit: 5,
    starterCode: '',
  });

  // Quiz question state
  const [currentQuestion, setCurrentQuestion] = useState({
    question: '',
    options: ['', '', '', ''],
    correctOptionIndex: 0,
    points: 1,
    explanation: '',
  });

  // Test case state
  const [currentTestCase, setCurrentTestCase] = useState({
    input: '',
    expectedOutput: '',
    description: '',
    points: 1,
    isHidden: false,
  });

  const languages = [
    { value: 'java', label: 'Java' },
    { value: 'python', label: 'Python' },
    { value: 'javascript', label: 'JavaScript' },
    { value: 'c', label: 'C' },
    { value: 'cpp', label: 'C++' },
  ];

  useEffect(() => {
    fetchAssignments();
  }, [courseId]);

  const fetchAssignments = async () => {
    try {
      const response = await assignmentAPI.getCourseAssignments(courseId);
      setAssignments(response.data);
    } catch (error) {
      console.error('Error fetching assignments:', error);
    }
  };

  const handleOpenDialog = (assignment = null) => {
    if (assignment) {
      setSelectedAssignment(assignment);
      setFormData({
        title: assignment.title,
        description: assignment.description,
        instructions: assignment.instructions,
        dueDate: assignment.dueDate?.split('T')[0] || '',
        maxScore: assignment.maxScore,
        type: assignment.type,
        allowLateSubmission: assignment.allowLateSubmission,
        enablePeerReview: assignment.enablePeerReview,
        peerReviewCount: assignment.peerReviewCount,
        moduleId: assignment.moduleId || '',
        quizQuestions: assignment.quizQuestions || [],
        passingScore: assignment.passingScore || 60,
        testCases: assignment.testCases || [],
        allowedLanguages: assignment.allowedLanguages || [],
        timeLimit: assignment.timeLimit || 5,
        starterCode: assignment.starterCode || '',
      });
    } else {
      setSelectedAssignment(null);
      resetForm();
    }
    setActiveStep(0);
    setDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      instructions: '',
      dueDate: '',
      maxScore: 100,
      type: 'FILE_UPLOAD',
      allowLateSubmission: false,
      enablePeerReview: false,
      peerReviewCount: 3,
      moduleId: '',
      quizQuestions: [],
      passingScore: 60,
      testCases: [],
      allowedLanguages: [],
      timeLimit: 5,
      starterCode: '',
    });
    setCurrentQuestion({
      question: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      points: 1,
      explanation: '',
    });
    setCurrentTestCase({
      input: '',
      expectedOutput: '',
      description: '',
      points: 1,
      isHidden: false,
    });
  };

  const handleCloseDialog = () => {
    setDialogOpen(false);
    setSelectedAssignment(null);
    setActiveStep(0);
  };

  const handleAddQuestion = () => {
    if (!currentQuestion.question.trim() || currentQuestion.options.some(opt => !opt.trim())) {
      showWarning('Please fill in all question fields and options');
      return;
    }
    
    setFormData({
      ...formData,
      quizQuestions: [...formData.quizQuestions, { ...currentQuestion }],
    });
    
    setCurrentQuestion({
      question: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      points: 1,
      explanation: '',
    });
  };

  const handleRemoveQuestion = (index) => {
    setFormData({
      ...formData,
      quizQuestions: formData.quizQuestions.filter((_, i) => i !== index),
    });
  };

  const handleAddTestCase = () => {
    if (!currentTestCase.input.trim() || !currentTestCase.expectedOutput.trim()) {
      showWarning('Please fill in input and expected output');
      return;
    }
    
    setFormData({
      ...formData,
      testCases: [...formData.testCases, { ...currentTestCase }],
    });
    
    setCurrentTestCase({
      input: '',
      expectedOutput: '',
      description: '',
      points: 1,
      isHidden: false,
    });
  };

  const handleRemoveTestCase = (index) => {
    setFormData({
      ...formData,
      testCases: formData.testCases.filter((_, i) => i !== index),
    });
  };

  const handleSubmit = async () => {
    try {
      // Validation
      if (formData.type === 'QUIZ' && formData.quizQuestions.length === 0) {
        showWarning('Please add at least one quiz question');
        return;
      }
      
      if (formData.type === 'CODE') {
        if (formData.testCases.length === 0) {
          showWarning('Please add at least one test case');
          return;
        }
        if (formData.allowedLanguages.length === 0) {
          showWarning('Please select at least one programming language');
          return;
        }
      }

      const data = {
        ...formData,
        courseId,
        dueDate: new Date(formData.dueDate).toISOString(),
      };

      if (selectedAssignment) {
        await assignmentAPI.updateAssignment(selectedAssignment.id, data);
        showSuccess('Assignment updated successfully!');
      } else {
        await assignmentAPI.createAssignment(data);
        showSuccess('Assignment created successfully!');
      }
      handleCloseDialog();
      fetchAssignments();
    } catch (error) {
      showError('Error saving assignment: ' + error.message);
    }
  };

  const handleDelete = async (assignmentId) => {
    if (!window.confirm('Are you sure? This will delete all submissions.')) return;

    try {
      await assignmentAPI.deleteAssignment(assignmentId);
      showSuccess('Assignment deleted successfully!');
      fetchAssignments();
    } catch (error) {
      showError('Error deleting assignment');
    }
  };

  const getStatusColor = (dueDate) => {
    const now = new Date();
    const due = new Date(dueDate);
    if (due < now) return 'error';
    if (due - now < 7 * 24 * 60 * 60 * 1000) return 'warning';
    return 'success';
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'QUIZ':
        return <QuizIcon />;
      case 'CODE':
        return <CodeIcon />;
      default:
        return null;
    }
  };

  const steps = formData.type === 'QUIZ' 
    ? ['Basic Info', 'Quiz Questions', 'Review']
    : formData.type === 'CODE'
    ? ['Basic Info', 'Test Cases & Languages', 'Review']
    : ['Basic Info', 'Review'];

  const renderStepContent = (step) => {
    if (step === 0) {
      // Basic Info
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <TextField
            label="Title"
            fullWidth
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
          <TextField
            label="Description"
            fullWidth
            multiline
            rows={3}
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <TextField
            label="Instructions"
            fullWidth
            multiline
            rows={4}
            value={formData.instructions}
            onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
          />
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                label="Due Date"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                required
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                label="Max Score"
                type="number"
                fullWidth
                value={formData.maxScore}
                onChange={(e) => setFormData({ ...formData, maxScore: parseInt(e.target.value) })}
              />
            </Grid>
          </Grid>
          <FormControl fullWidth>
            <InputLabel>Assignment Type</InputLabel>
            <Select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              label="Assignment Type"
            >
              <MenuItem value="FILE_UPLOAD">File Upload</MenuItem>
              <MenuItem value="TEXT">Text Submission</MenuItem>
              <MenuItem value="CODE">Code Submission (Auto-Graded)</MenuItem>
              <MenuItem value="QUIZ">Quiz (Auto-Graded)</MenuItem>
            </Select>
          </FormControl>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.allowLateSubmission}
                  onChange={(e) => setFormData({ ...formData, allowLateSubmission: e.target.checked })}
                />
              }
              label="Allow Late Submission"
            />
            <FormControlLabel
              control={
                <Checkbox
                  checked={formData.enablePeerReview}
                  onChange={(e) => setFormData({ ...formData, enablePeerReview: e.target.checked })}
                />
              }
              label="Enable Peer Review"
            />
          </Box>
          {formData.enablePeerReview && (
            <TextField
              label="Number of Peer Reviews"
              type="number"
              fullWidth
              value={formData.peerReviewCount}
              onChange={(e) => setFormData({ ...formData, peerReviewCount: parseInt(e.target.value) })}
            />
          )}
        </Box>
      );
    } else if (step === 1 && formData.type === 'QUIZ') {
      // Quiz Questions
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Quiz Questions ({formData.quizQuestions.length})</Typography>
            <TextField
              label="Passing Score (%)"
              type="number"
              sx={{ width: 150 }}
              value={formData.passingScore}
              onChange={(e) => setFormData({ ...formData, passingScore: parseInt(e.target.value) })}
            />
          </Box>
          
          {/* Existing Questions */}
          {formData.quizQuestions.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2, maxHeight: 300, overflow: 'auto' }}>
              <List>
                {formData.quizQuestions.map((q, index) => (
                  <ListItem key={index} divider>
                    <ListItemText
                      primary={`Q${index + 1}: ${q.question}`}
                      secondary={`Points: ${q.points} | Correct: ${q.options[q.correctOptionIndex]}`}
                    />
                    <ListItemSecondaryAction>
                      <IconButton edge="end" onClick={() => handleRemoveQuestion(index)}>
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            </Paper>
          )}

          {/* Add New Question */}
          <Divider>Add New Question</Divider>
          <TextField
            label="Question"
            fullWidth
            multiline
            rows={2}
            value={currentQuestion.question}
            onChange={(e) => setCurrentQuestion({ ...currentQuestion, question: e.target.value })}
          />
          
          <Typography variant="subtitle2">Options:</Typography>
          {currentQuestion.options.map((option, index) => (
            <Box key={index} sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Radio
                checked={currentQuestion.correctOptionIndex === index}
                onChange={() => setCurrentQuestion({ ...currentQuestion, correctOptionIndex: index })}
              />
              <TextField
                fullWidth
                label={`Option ${index + 1}`}
                value={option}
                onChange={(e) => {
                  const newOptions = [...currentQuestion.options];
                  newOptions[index] = e.target.value;
                  setCurrentQuestion({ ...currentQuestion, options: newOptions });
                }}
              />
            </Box>
          ))}

          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                label="Points"
                type="number"
                fullWidth
                value={currentQuestion.points}
                onChange={(e) => setCurrentQuestion({ ...currentQuestion, points: parseInt(e.target.value) })}
              />
            </Grid>
          </Grid>

          <TextField
            label="Explanation (Optional)"
            fullWidth
            multiline
            rows={2}
            value={currentQuestion.explanation}
            onChange={(e) => setCurrentQuestion({ ...currentQuestion, explanation: e.target.value })}
          />

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddQuestion}
          >
            Add Question
          </Button>
        </Box>
      );
    } else if (step === 1 && formData.type === 'CODE') {
      // Code Test Cases
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Typography variant="h6">Allowed Languages</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {languages.map((lang) => (
              <Chip
                key={lang.value}
                label={lang.label}
                onClick={() => {
                  const newLangs = formData.allowedLanguages.includes(lang.value)
                    ? formData.allowedLanguages.filter(l => l !== lang.value)
                    : [...formData.allowedLanguages, lang.value];
                  setFormData({ ...formData, allowedLanguages: newLangs });
                }}
                color={formData.allowedLanguages.includes(lang.value) ? 'primary' : 'default'}
                variant={formData.allowedLanguages.includes(lang.value) ? 'filled' : 'outlined'}
              />
            ))}
          </Box>

          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                label="Time Limit (seconds)"
                type="number"
                fullWidth
                value={formData.timeLimit}
                onChange={(e) => setFormData({ ...formData, timeLimit: parseInt(e.target.value) })}
              />
            </Grid>
          </Grid>

          <TextField
            label="Starter Code (Optional)"
            fullWidth
            multiline
            rows={4}
            value={formData.starterCode}
            onChange={(e) => setFormData({ ...formData, starterCode: e.target.value })}
            placeholder="// Provide starter code template..."
          />

          <Divider />
          <Typography variant="h6">Test Cases ({formData.testCases.length})</Typography>

          {/* Existing Test Cases */}
          {formData.testCases.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2, maxHeight: 300, overflow: 'auto' }}>
              <List>
                {formData.testCases.map((tc, index) => (
                  <ListItem key={index} divider>
                    <ListItemText
                      primary={tc.description || `Test Case ${index + 1}`}
                      secondary={`Input: ${tc.input.substring(0, 30)}... | Points: ${tc.points}${tc.isHidden ? ' (Hidden)' : ''}`}
                    />
                    <ListItemSecondaryAction>
                      <IconButton edge="end" onClick={() => handleRemoveTestCase(index)}>
                        <DeleteIcon />
                      </IconButton>
                    </ListItemSecondaryAction>
                  </ListItem>
                ))}
              </List>
            </Paper>
          )}

          {/* Add New Test Case */}
          <Divider>Add New Test Case</Divider>
          <TextField
            label="Description"
            fullWidth
            value={currentTestCase.description}
            onChange={(e) => setCurrentTestCase({ ...currentTestCase, description: e.target.value })}
          />
          <TextField
            label="Input"
            fullWidth
            multiline
            rows={3}
            value={currentTestCase.input}
            onChange={(e) => setCurrentTestCase({ ...currentTestCase, input: e.target.value })}
          />
          <TextField
            label="Expected Output"
            fullWidth
            multiline
            rows={3}
            value={currentTestCase.expectedOutput}
            onChange={(e) => setCurrentTestCase({ ...currentTestCase, expectedOutput: e.target.value })}
          />
          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                label="Points"
                type="number"
                fullWidth
                value={currentTestCase.points}
                onChange={(e) => setCurrentTestCase({ ...currentTestCase, points: parseInt(e.target.value) })}
              />
            </Grid>
            <Grid item xs={6}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={currentTestCase.isHidden}
                    onChange={(e) => setCurrentTestCase({ ...currentTestCase, isHidden: e.target.checked })}
                  />
                }
                label="Hidden Test Case"
              />
            </Grid>
          </Grid>

          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={handleAddTestCase}
          >
            Add Test Case
          </Button>
        </Box>
      );
    } else {
      // Review
      return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Typography variant="h6">Review Assignment</Typography>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography><strong>Title:</strong> {formData.title}</Typography>
            <Typography><strong>Type:</strong> {formData.type}</Typography>
            <Typography><strong>Due Date:</strong> {formData.dueDate}</Typography>
            <Typography><strong>Max Score:</strong> {formData.maxScore}</Typography>
            {formData.type === 'QUIZ' && (
              <>
                <Typography><strong>Questions:</strong> {formData.quizQuestions.length}</Typography>
                <Typography><strong>Passing Score:</strong> {formData.passingScore}%</Typography>
              </>
            )}
            {formData.type === 'CODE' && (
              <>
                <Typography><strong>Test Cases:</strong> {formData.testCases.length}</Typography>
                <Typography><strong>Languages:</strong> {formData.allowedLanguages.join(', ')}</Typography>
                <Typography><strong>Time Limit:</strong> {formData.timeLimit}s</Typography>
              </>
            )}
          </Paper>
        </Box>
      );
    }
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)'
    }}>
      {/* Gradient Header */}
      <Box sx={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        py: 6,
        mb: 4,
        borderRadius: '0 0 30px 30px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
      }}>
        <Container maxWidth="xl">
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box display="flex" alignItems="center" gap={2}>
              <QuizIcon sx={{ fontSize: 60, color: 'white' }} />
              <Box>
                <Typography variant="h3" sx={{
                  fontWeight: 800,
                  color: 'white',
                  mb: 1
                }}>
                  Course Assignments
                </Typography>
                <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                  Create and manage assignments for your students
                </Typography>
              </Box>
            </Box>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
              sx={{
                background: 'rgba(255,255,255,0.2)',
                backdropFilter: 'blur(10px)',
                color: 'white',
                fontWeight: 700,
                px: 4,
                py: 1.5,
                borderRadius: 3,
                fontSize: '1rem',
                '&:hover': {
                  background: 'rgba(255,255,255,0.3)'
                }
              }}
            >
              Create Assignment
            </Button>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ pb: 6 }}>
        {/* Tabs with glassmorphism effect */}
        <Paper sx={{ 
          mb: 4, 
          borderRadius: 3, 
          overflow: 'hidden',
          background: 'rgba(255,255,255,0.95)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
        }}>
          <Tabs 
            value={tabValue} 
            onChange={(e, v) => setTabValue(v)} 
            variant="fullWidth"
            sx={{ 
              '& .MuiTab-root': {
                py: 2,
                fontWeight: 600,
                fontSize: '1rem'
              },
              '& .Mui-selected': {
                color: '#667eea !important'
              },
              '& .MuiTabs-indicator': {
                backgroundColor: '#667eea',
                height: 3
              }
            }}
          >
            <Tab label="All Assignments" />
            <Tab label="Active" />
            <Tab label="Past Due" />
          </Tabs>
        </Paper>

        <Grid container spacing={3}>
          {assignments.length === 0 ? (
            <Grid item xs={12}>
              <Paper sx={{ 
                p: 6, 
                textAlign: 'center', 
                borderRadius: 4,
                background: 'rgba(255,255,255,0.95)',
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)'
              }}>
                <QuizIcon sx={{ fontSize: 80, color: '#667eea', mb: 2, opacity: 0.5 }} />
                <Typography variant="h5" color="textSecondary" sx={{ fontWeight: 600 }}>
                  No assignments created yet
                </Typography>
                <Typography variant="body1" color="textSecondary" sx={{ mt: 1, mb: 3 }}>
                  Click "Create Assignment" to add your first assignment!
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenDialog()}
                  sx={{
                    borderRadius: 3,
                    px: 4,
                    py: 1.5,
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
                  }}
                >
                  Create First Assignment
                </Button>
              </Paper>
            </Grid>
          ) : (
          assignments
          .filter((a) => {
            if (tabValue === 1) return new Date(a.dueDate) > new Date();
            if (tabValue === 2) return new Date(a.dueDate) < new Date();
            return true;
          })
          .map((assignment) => (
            <Grid item xs={12} md={6} lg={4} key={assignment.id}>
              <Card sx={{ 
                height: '100%', 
                borderRadius: 4, 
                boxShadow: '0 8px 32px rgba(0,0,0,0.1)', 
                transition: 'all 0.3s ease',
                overflow: 'hidden',
                border: '2px solid transparent',
                '&:hover': { 
                  transform: 'translateY(-8px)',
                  boxShadow: '0 12px 40px rgba(102, 126, 234, 0.3)',
                  borderColor: '#667eea'
                } 
              }}>
                <Box sx={{
                  background: getStatusColor(assignment.dueDate) === 'error'
                    ? 'linear-gradient(135deg, #f44336 0%, #ff5722 100%)'
                    : getStatusColor(assignment.dueDate) === 'warning'
                    ? 'linear-gradient(135deg, #ff9800 0%, #ffc107 100%)'
                    : 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                  p: 2,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1
                }}>
                  {getTypeIcon(assignment.type)}
                  <Typography variant="h6" fontWeight="bold" sx={{ color: 'white', flex: 1 }}>
                    {assignment.title}
                  </Typography>
                </Box>
                <CardContent sx={{ p: 3 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 3, minHeight: 40 }}>
                    {assignment.description}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mb: 2 }}>
                    <Chip
                      label={`Due: ${new Date(assignment.dueDate).toLocaleDateString()}`}
                      color={getStatusColor(assignment.dueDate)}
                      size="small"
                      sx={{ fontWeight: 600 }}
                    />
                    <Chip label={assignment.type} size="small" color="primary" variant="outlined" sx={{ fontWeight: 600 }} />
                    <Chip label={`${assignment.maxScore} pts`} size="small" sx={{ fontWeight: 600 }} />
                  </Box>
                  {assignment.type === 'QUIZ' && (
                    <Chip 
                      label={`${assignment.quizQuestions?.length || 0} Questions`} 
                      size="small" 
                      icon={<QuizIcon />} 
                      sx={{ mb: 2, bgcolor: '#e3f2fd' }}
                    />
                  )}
                  {assignment.type === 'CODE' && (
                    <Chip 
                      label={`${assignment.testCases?.length || 0} Tests`} 
                      size="small" 
                      icon={<CodeIcon />}
                      sx={{ mb: 2, bgcolor: '#fce4ec' }}
                    />
                  )}
                  <Box sx={{ mt: 2, display: 'flex', gap: 1, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    <Tooltip title="Edit">
                      <IconButton 
                        onClick={() => handleOpenDialog(assignment)} 
                        sx={{ 
                          bgcolor: '#e3f2fd',
                          '&:hover': { bgcolor: '#bbdefb' }
                        }}
                      >
                        <EditIcon color="primary" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Delete">
                      <IconButton 
                        onClick={() => handleDelete(assignment.id)} 
                        sx={{ 
                          bgcolor: '#ffebee',
                          '&:hover': { bgcolor: '#ffcdd2' }
                        }}
                      >
                        <DeleteIcon color="error" />
                      </IconButton>
                    </Tooltip>
                    <Button
                      variant="contained"
                      size="small"
                      onClick={() => navigate(`/assignments/${assignment.id}/submissions`)}
                      startIcon={<PlayArrowIcon />}
                      sx={{
                        borderRadius: 2,
                        fontWeight: 600,
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)'
                        }
                      }}
                    >
                      Submissions
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )))}
        </Grid>
      </Container>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="md" fullWidth>
        <DialogTitle sx={{ bgcolor: 'primary.main', color: 'white' }}>
          {selectedAssignment ? 'Edit Assignment' : 'Create Assignment'}
        </DialogTitle>
        <DialogContent sx={{ pt: 3 }}>
          <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
          {renderStepContent(activeStep)}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          {activeStep > 0 && (
            <Button onClick={() => setActiveStep(activeStep - 1)}>Back</Button>
          )}
          {activeStep < steps.length - 1 ? (
            <Button onClick={() => setActiveStep(activeStep + 1)} variant="contained">
              Next
            </Button>
          ) : (
            <Button onClick={handleSubmit} variant="contained">
              {selectedAssignment ? 'Update' : 'Create'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AssignmentManagement;
