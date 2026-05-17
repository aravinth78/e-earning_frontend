import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Container, TextField, Button, Typography, Paper, Select, MenuItem, 
  FormControl, InputLabel, Box, Stack, Chip, IconButton, Radio, RadioGroup,
  FormControlLabel, FormLabel, Accordion, AccordionSummary, AccordionDetails,
  Dialog, DialogTitle, DialogContent, DialogActions, Alert
} from '@mui/material';
import { 
  Assignment, Add, Delete, ExpandMore, Code, QuizOutlined, 
  TextFields, Schedule, AddCircleOutline, Save
} from '@mui/icons-material';
import { examAPI, courseAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { LocalizationProvider, DateTimePicker } from '@mui/x-date-pickers';

const CreateExam = () => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const navigate = useNavigate();
  const [myCourses, setMyCourses] = useState([]);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    courseId: '',
    durationMinutes: 60,
    scheduledAt: null,
    scheduledEndTime: null,
    fee: 0,
    couponCode: '',
    meetLink: '', // Optional GMeet link for proctoring
    type: 'INTERNAL',
    questions: []
  });

  const [openQuestionDialog, setOpenQuestionDialog] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState({
    type: 'QUIZ',
    questionText: '',
    points: 10,
    options: ['', '', '', ''],
    correctAnswerIndex: 0,
    explanation: '',
    allowedLanguages: ['java'],  // Changed from languageAllowed to allowedLanguages (array)
    testCases: []
  });
  const [editingIndex, setEditingIndex] = useState(null);

  const loadMyCourses = useCallback(async () => {
    try {
      let response;
      if (user.role === 'ADMIN') {
        response = await courseAPI.getAllCourses();
      } else {
        response = await courseAPI.getCoursesByCreator(user.id);
      }
      setMyCourses(response.data || []);
    } catch (error) {
      console.error('Failed to load courses:', error);
    }
  }, [user.id, user.role]);

  useEffect(() => {
    loadMyCourses();
  }, [loadMyCourses]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleAddQuestion = () => {
    setCurrentQuestion({
      type: 'QUIZ',
      questionText: '',
      points: 10,
      options: ['', '', '', ''],
      correctAnswerIndex: 0,
      explanation: '',
      allowedLanguages: ['java'],  // Changed from languageAllowed to allowedLanguages (array)
      testCases: []
    });
    setEditingIndex(null);
    setOpenQuestionDialog(true);
  };

  const handleEditQuestion = (index) => {
    setCurrentQuestion(formData.questions[index]);
    setEditingIndex(index);
    setOpenQuestionDialog(true);
  };

  const handleDeleteQuestion = (index) => {
    const updated = [...formData.questions];
    updated.splice(index, 1);
    setFormData({ ...formData, questions: updated });
  };

  const handleQuestionChange = (field, value) => {
    setCurrentQuestion({ ...currentQuestion, [field]: value });
  };

  const handleOptionChange = (index, value) => {
    const options = [...currentQuestion.options];
    options[index] = value;
    setCurrentQuestion({ ...currentQuestion, options });
  };

  const handleAddTestCase = () => {
    const testCases = [...(currentQuestion.testCases || [])];
    testCases.push({ input: '', expectedOutput: '', isHidden: false });
    setCurrentQuestion({ ...currentQuestion, testCases });
  };

  const handleTestCaseChange = (index, field, value) => {
    const testCases = [...currentQuestion.testCases];
    testCases[index][field] = value;
    setCurrentQuestion({ ...currentQuestion, testCases });
  };

  const handleDeleteTestCase = (index) => {
    const testCases = [...currentQuestion.testCases];
    testCases.splice(index, 1);
    setCurrentQuestion({ ...currentQuestion, testCases });
  };

  const handleSaveQuestion = () => {
    if (!currentQuestion.questionText.trim()) {
      showWarning('Please enter the question text');
      return;
    }

    if (currentQuestion.type === 'QUIZ' && currentQuestion.options.some(o => !o.trim())) {
      showWarning('Please fill all options for the quiz question');
      return;
    }

    if (currentQuestion.type === 'CODING' && (!currentQuestion.testCases || currentQuestion.testCases.length === 0)) {
      showWarning('Please add at least one test case for the coding question');
      return;
    }

    const questions = [...formData.questions];
    if (editingIndex !== null) {
      questions[editingIndex] = { ...currentQuestion, id: currentQuestion.id || Date.now().toString() };
    } else {
      questions.push({ ...currentQuestion, id: Date.now().toString() });
    }
    
    setFormData({ ...formData, questions });
    setOpenQuestionDialog(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (formData.questions.length === 0) {
      showWarning('Please add at least one question to the exam');
      return;
    }

    try {
      const totalMarks = formData.questions.reduce((sum, q) => sum + q.points, 0);
      
      const examData = {
        ...formData,
        creatorId: user.id,
        creatorName: user.name,
        totalMarks: totalMarks,
        isPublished: true,
        isActive: true
      };

      await examAPI.createExam(examData);
      showSuccess('Exam created successfully!');
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/teacher/dashboard');
      }
    } catch (error) {
      showError('Error creating exam: ' + error.message);
    }
  };

  const getQuestionTypeIcon = (type) => {
    switch(type) {
      case 'QUIZ': return <QuizOutlined />;
      case 'CODING': return <Code />;
      case 'TEXT': return <TextFields />;
      default: return <QuizOutlined />;
    }
  };

  const totalMarks = formData.questions.reduce((sum, q) => sum + q.points, 0);

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ 
        minHeight: '100vh', 
        background: darkMode 
          ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
          : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', 
        py: 6 
      }}>
        <Container maxWidth="lg">
          <Paper elevation={8} sx={{ borderRadius: 4, overflow: 'hidden' }}>
            {/* Header */}
            <Box sx={{
              background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
              p: 5,
              color: 'white'
            }}>
              <Box display="flex" alignItems="center" gap={2}>
                <Assignment sx={{ fontSize: 50 }} />
                <Box>
                  <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
                    Create New Exam
                  </Typography>
                  <Typography variant="body1" sx={{ opacity: 0.9 }}>
                    Build comprehensive assessments with quiz, coding, and text questions
                  </Typography>
                </Box>
              </Box>
            </Box>

            <Box sx={{ p: 4 }}>
              <form onSubmit={handleSubmit}>
                {/* Basic Info */}
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 700 }}>
                  Exam Details
                </Typography>
                
                <TextField
                  fullWidth
                  label="Exam Title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  margin="normal"
                  required
                />
                
                <TextField
                  fullWidth
                  label="Description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  margin="normal"
                  multiline
                  rows={3}
                  required
                />

                <FormControl fullWidth margin="normal">
                  <InputLabel>Associated Course</InputLabel>
                  <Select
                    name="courseId"
                    value={formData.courseId}
                    label="Associated Course"
                    onChange={handleChange}
                    required
                  >
                    {myCourses.map((course) => (
                      <MenuItem key={course.id} value={course.id}>
                        {course.title}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <Stack direction="row" spacing={2} sx={{ mt: 2 }}>
                  <TextField
                    fullWidth
                    label="Duration (minutes)"
                    name="durationMinutes"
                    type="number"
                    value={formData.durationMinutes}
                    onChange={handleChange}
                    required
                    inputProps={{ min: 1 }}
                  />
                  
                  <FormControl fullWidth>
                    <InputLabel>Exam Type</InputLabel>
                    <Select
                      name="type"
                      value={formData.type}
                      label="Exam Type"
                      onChange={handleChange}
                    >
                      <MenuItem value="INTERNAL">Internal Assessment</MenuItem>
                      <MenuItem value="EXTERNAL_CERTIFICATION">External Certification</MenuItem>
                    </Select>
                  </FormControl>
                </Stack>

                {/* Payment & Coupon Section */}
                <Typography variant="h6" sx={{ mt: 4, mb: 2, fontWeight: 700, color: '#43e97b' }}>
                  💰 Payment & Access
                </Typography>

                <Stack direction="row" spacing={2}>
                  <TextField
                    fullWidth
                    label="Exam Fee (₹)"
                    name="fee"
                    type="number"
                    value={formData.fee}
                    onChange={handleChange}
                    required
                    inputProps={{ min: 0, step: 0.01 }}
                    helperText="Set to 0 for free exam"
                  />
                  
                  <TextField
                    fullWidth
                    label="Coupon Code (Optional)"
                    name="couponCode"
                    value={formData.couponCode}
                    onChange={handleChange}
                    helperText="Students with this code can attend for free"
                    placeholder="e.g., WELCOME2025"
                  />
                </Stack>

                {/* Proctoring Section */}
                <Typography variant="h6" sx={{ mt: 4, mb: 2, fontWeight: 700, color: '#667eea' }}>
                  🎥 Proctoring (Optional)
                </Typography>

                <TextField
                  fullWidth
                  label="Google Meet Link (Optional)"
                  name="meetLink"
                  value={formData.meetLink}
                  onChange={handleChange}
                  helperText="Add a Google Meet link if you want to proctor students during the exam. Students will be prompted to join before starting."
                  placeholder="e.g., https://meet.google.com/xxx-xxxx-xxx"
                />

                {/* Scheduling */}
                <Typography variant="h6" sx={{ mt: 4, mb: 2, fontWeight: 700 }}>
                  <Schedule sx={{ mr: 1, verticalAlign: 'middle' }} />
                  Schedule Exam
                </Typography>

                <Stack direction="row" spacing={2}>
                  <DateTimePicker
                    label="Start Time"
                    value={formData.scheduledAt}
                    onChange={(newValue) => setFormData({ ...formData, scheduledAt: newValue })}
                    renderInput={(params) => <TextField {...params} fullWidth />}
                  />
                  
                  <DateTimePicker
                    label="End Time"
                    value={formData.scheduledEndTime}
                    onChange={(newValue) => setFormData({ ...formData, scheduledEndTime: newValue })}
                    renderInput={(params) => <TextField {...params} fullWidth />}
                  />
                </Stack>

                {/* Questions */}
                <Box sx={{ mt: 4 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                      Questions ({formData.questions.length}) - Total: {totalMarks} marks
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<AddCircleOutline />}
                      onClick={handleAddQuestion}
                      sx={{ textTransform: 'none' }}
                    >
                      Add Question
                    </Button>
                  </Box>

                  {formData.questions.length === 0 && (
                    <Alert severity="info">
                      No questions added yet. Click "Add Question" to get started.
                    </Alert>
                  )}

                  {formData.questions.map((question, index) => (
                    <Accordion key={question.id} sx={{ mb: 1 }}>
                      <AccordionSummary expandIcon={<ExpandMore />}>
                        <Box display="flex" alignItems="center" gap={2} width="100%">
                          {getQuestionTypeIcon(question.type)}
                          <Typography sx={{ flexGrow: 1 }}>
                            Q{index + 1}: {question.questionText.substring(0, 60)}...
                          </Typography>
                          <Chip label={`${question.points} marks`} size="small" color="primary" />
                          <Chip label={question.type} size="small" />
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                          {question.questionText}
                        </Typography>
                        
                        {question.type === 'QUIZ' && (
                          <Box>
                            <Typography variant="subtitle2" sx={{ mb: 1 }}>Options:</Typography>
                            {question.options.map((opt, i) => (
                              <Typography 
                                key={i} 
                                variant="body2" 
                                sx={{ 
                                  color: i === question.correctAnswerIndex ? 'success.main' : 'text.primary',
                                  fontWeight: i === question.correctAnswerIndex ? 700 : 400
                                }}
                              >
                                {String.fromCharCode(65 + i)}. {opt} {i === question.correctAnswerIndex && '✓'}
                              </Typography>
                            ))}
                          </Box>
                        )}

                        {question.type === 'CODING' && (
                          <Box>
                            {question.allowedLanguages && question.allowedLanguages.length > 0 && (
                              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 1 }}>
                                {question.allowedLanguages.map((lang, idx) => (
                                  <Chip 
                                    key={idx} 
                                    label={lang.toUpperCase()} 
                                    size="small" 
                                    color="primary"
                                    variant="outlined"
                                  />
                                ))}
                              </Box>
                            )}
                            <Typography variant="subtitle2">Test Cases: {question.testCases?.length || 0}</Typography>
                          </Box>
                        )}

                        <Box display="flex" gap={1} mt={2}>
                          <Button size="small" onClick={() => handleEditQuestion(index)}>
                            Edit
                          </Button>
                          <Button 
                            size="small" 
                            color="error" 
                            onClick={() => handleDeleteQuestion(index)}
                            startIcon={<Delete />}
                          >
                            Delete
                          </Button>
                        </Box>
                      </AccordionDetails>
                    </Accordion>
                  ))}
                </Box>
                
                {/* Submit */}
                <Box mt={4} display="flex" gap={2}>
                  <Button 
                    type="submit" 
                    variant="contained" 
                    size="large" 
                    fullWidth
                    startIcon={<Save />}
                    disabled={formData.questions.length === 0}
                    sx={{
                      borderRadius: 2,
                      py: 1.5,
                      background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                      fontWeight: 700,
                      textTransform: 'none'
                    }}
                  >
                    Create Exam ({formData.questions.length} questions, {totalMarks} marks)
                  </Button>
                  <Button 
                    variant="outlined" 
                    size="large" 
                    onClick={() => navigate(user.role === 'ADMIN' ? '/admin/dashboard' : '/teacher/dashboard')}
                    sx={{ borderRadius: 2, py: 1.5, px: 4, textTransform: 'none' }}
                  >
                    Cancel
                  </Button>
                </Box>
              </form>
            </Box>
          </Paper>

          {/* Question Builder Dialog */}
          <Dialog 
            open={openQuestionDialog} 
            onClose={() => setOpenQuestionDialog(false)}
            maxWidth="md"
            fullWidth
          >
            <DialogTitle>
              {editingIndex !== null ? 'Edit Question' : 'Add Question'}
            </DialogTitle>
            <DialogContent>
              <FormControl component="fieldset" sx={{ mt: 2, mb: 3 }}>
                <FormLabel>Question Type</FormLabel>
                <RadioGroup
                  row
                  value={currentQuestion.type}
                  onChange={(e) => handleQuestionChange('type', e.target.value)}
                >
                  <FormControlLabel value="QUIZ" control={<Radio />} label="Multiple Choice" />
                  <FormControlLabel value="CODING" control={<Radio />} label="Coding" />
                  <FormControlLabel value="TEXT" control={<Radio />} label="Text Answer" />
                </RadioGroup>
              </FormControl>

              <TextField
                fullWidth
                label="Question"
                multiline
                rows={3}
                value={currentQuestion.questionText}
                onChange={(e) => handleQuestionChange('questionText', e.target.value)}
                margin="normal"
              />

              <TextField
                fullWidth
                label="Points"
                type="number"
                value={currentQuestion.points}
                onChange={(e) => handleQuestionChange('points', parseInt(e.target.value))}
                margin="normal"
                inputProps={{ min: 1 }}
              />

              {/* Quiz Options */}
              {currentQuestion.type === 'QUIZ' && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>Options:</Typography>
                  {currentQuestion.options.map((option, index) => (
                    <Box key={index} display="flex" alignItems="center" gap={1} mb={1}>
                      <Radio
                        checked={currentQuestion.correctAnswerIndex === index}
                        onChange={() => handleQuestionChange('correctAnswerIndex', index)}
                      />
                      <TextField
                        fullWidth
                        label={`Option ${String.fromCharCode(65 + index)}`}
                        value={option}
                        onChange={(e) => handleOptionChange(index, e.target.value)}
                        size="small"
                      />
                    </Box>
                  ))}
                  
                  <TextField
                    fullWidth
                    label="Explanation (Optional)"
                    multiline
                    rows={2}
                    value={currentQuestion.explanation}
                    onChange={(e) => handleQuestionChange('explanation', e.target.value)}
                    margin="normal"
                  />
                </Box>
              )}

              {/* Coding Question */}
              {currentQuestion.type === 'CODING' && (
                <Box sx={{ mt: 2 }}>
                  <FormControl fullWidth margin="normal">
                    <InputLabel>Programming Languages (Select Multiple)</InputLabel>
                    <Select
                      multiple
                      value={currentQuestion.allowedLanguages || []}
                      label="Programming Languages (Select Multiple)"
                      onChange={(e) => handleQuestionChange('allowedLanguages', e.target.value)}
                      renderValue={(selected) => (
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                          {selected.map((value) => (
                            <Chip key={value} label={value.toUpperCase()} size="small" />
                          ))}
                        </Box>
                      )}
                    >
                      <MenuItem value="java">Java</MenuItem>
                      <MenuItem value="python">Python</MenuItem>
                      <MenuItem value="javascript">JavaScript</MenuItem>
                    </Select>
                    <Typography variant="caption" color="textSecondary" sx={{ mt: 1 }}>
                      Students can choose from any of the selected languages to solve this coding problem
                    </Typography>
                  </FormControl>

                  <Box display="flex" justifyContent="space-between" alignItems="center" mt={2} mb={1}>
                    <Typography variant="subtitle2">Test Cases:</Typography>
                    <Button size="small" onClick={handleAddTestCase} startIcon={<Add />}>
                      Add Test Case
                    </Button>
                  </Box>

                  {currentQuestion.testCases?.map((testCase, index) => (
                    <Paper key={index} sx={{ p: 2, mb: 1 }}>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                        <Typography variant="subtitle2">Test Case {index + 1}</Typography>
                        <IconButton size="small" onClick={() => handleDeleteTestCase(index)}>
                          <Delete fontSize="small" />
                        </IconButton>
                      </Box>
                      <TextField
                        fullWidth
                        label="Input"
                        value={testCase.input}
                        onChange={(e) => handleTestCaseChange(index, 'input', e.target.value)}
                        size="small"
                        margin="dense"
                      />
                      <TextField
                        fullWidth
                        label="Expected Output"
                        value={testCase.expectedOutput}
                        onChange={(e) => handleTestCaseChange(index, 'expectedOutput', e.target.value)}
                        size="small"
                        margin="dense"
                      />
                      <FormControlLabel
                        control={
                          <input
                            type="checkbox"
                            checked={testCase.isHidden}
                            onChange={(e) => handleTestCaseChange(index, 'isHidden', e.target.checked)}
                          />
                        }
                        label="Hidden test case"
                      />
                    </Paper>
                  ))}
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setOpenQuestionDialog(false)}>Cancel</Button>
              <Button onClick={handleSaveQuestion} variant="contained">
                {editingIndex !== null ? 'Update' : 'Add'} Question
              </Button>
            </DialogActions>
          </Dialog>
        </Container>
      </Box>
    </LocalizationProvider>
  );
};

export default CreateExam;
