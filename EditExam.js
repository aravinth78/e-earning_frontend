import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { 
  Container, TextField, Button, Typography, Paper, Select, MenuItem, 
  FormControl, InputLabel, Box, Stack, Chip, IconButton, Radio, RadioGroup,
  FormControlLabel, FormLabel, Accordion, AccordionSummary, AccordionDetails,
  Dialog, DialogTitle, DialogContent, DialogActions, Alert, CircularProgress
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

const EditExam = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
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
    allowedLanguages: ['java'],
    testCases: []
  });
  const [editingIndex, setEditingIndex] = useState(null);

  const loadExam = useCallback(async () => {
    try {
      setLoading(true);
      const response = await examAPI.getExamById(id);
      const exam = response.data;
      
      setFormData({
        title: exam.title || '',
        description: exam.description || '',
        courseId: exam.courseId || '',
        durationMinutes: exam.durationMinutes || 60,
        scheduledAt: exam.scheduledAt ? new Date(exam.scheduledAt) : null,
        scheduledEndTime: exam.scheduledEndTime ? new Date(exam.scheduledEndTime) : null,
        fee: exam.fee || 0,
        couponCode: exam.couponCode || '',
        meetLink: exam.meetLink || '',
        type: exam.type || 'INTERNAL',
        questions: exam.questions || []
      });
    } catch (error) {
      console.error('Error loading exam:', error);
      showError('Failed to load exam');
      navigate('/teacher/dashboard');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  const loadMyCourses = useCallback(async () => {
    try {
      const response = await courseAPI.getCoursesByCreator(user.id);
      setMyCourses(response.data || []);
    } catch (error) {
      console.error('Error loading courses:', error);
    }
  }, [user.id]);

  useEffect(() => {
    loadMyCourses();
    loadExam();
  }, [loadMyCourses, loadExam]);

  const handleInputChange = (e) => {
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
      allowedLanguages: ['java'],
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
    const newQuestions = formData.questions.filter((_, i) => i !== index);
    setFormData({ ...formData, questions: newQuestions });
  };

  const handleSaveQuestion = () => {
    if (!currentQuestion.questionText.trim()) {
      showWarning('Please enter question text');
      return;
    }

    if (currentQuestion.type === 'QUIZ' && currentQuestion.options.some(opt => !opt.trim())) {
      showWarning('Please fill all options for quiz questions');
      return;
    }

    if (currentQuestion.type === 'CODING' && currentQuestion.testCases.length === 0) {
      showWarning('Please add at least one test case for coding questions');
      return;
    }

    const newQuestions = [...formData.questions];
    if (editingIndex !== null) {
      newQuestions[editingIndex] = currentQuestion;
    } else {
      newQuestions.push(currentQuestion);
    }

    setFormData({ ...formData, questions: newQuestions });
    setOpenQuestionDialog(false);
  };

  const handleQuestionInputChange = (e) => {
    const { name, value } = e.target;
    setCurrentQuestion({ ...currentQuestion, [name]: value });
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...currentQuestion.options];
    newOptions[index] = value;
    setCurrentQuestion({ ...currentQuestion, options: newOptions });
  };

  const handleAddTestCase = () => {
    setCurrentQuestion({
      ...currentQuestion,
      testCases: [...currentQuestion.testCases, { input: '', expectedOutput: '' }]
    });
  };

  const handleTestCaseChange = (index, field, value) => {
    const newTestCases = [...currentQuestion.testCases];
    newTestCases[index][field] = value;
    setCurrentQuestion({ ...currentQuestion, testCases: newTestCases });
  };

  const handleDeleteTestCase = (index) => {
    const newTestCases = currentQuestion.testCases.filter((_, i) => i !== index);
    setCurrentQuestion({ ...currentQuestion, testCases: newTestCases });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.title || !formData.courseId) {
      showWarning('Please fill in all required fields');
      return;
    }

    if (formData.questions.length === 0) {
      showWarning('Please add at least one question');
      return;
    }

    try {
      await examAPI.updateExam(id, {
        ...formData,
        totalMarks: formData.questions.reduce((sum, q) => sum + q.points, 0),
        passingScore: 40
      });

      showSuccess('Exam updated successfully!');
      navigate('/teacher/dashboard');
    } catch (error) {
      console.error('Error updating exam:', error);
      showError('Failed to update exam');
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ 
        minHeight: '100vh', 
        background: darkMode 
          ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
          : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)', 
        py: 4 
      }}>
        <Container maxWidth="lg">
          <Paper elevation={8} sx={{ p: 4, borderRadius: 4 }}>
            <Box display="flex" alignItems="center" gap={2} mb={4}>
              <Assignment sx={{ fontSize: 50, color: '#667eea' }} />
              <Typography variant="h4" sx={{ fontWeight: 700, color: '#333' }}>
                ✏️ Edit Exam
              </Typography>
            </Box>

            <form onSubmit={handleSubmit}>
              <Stack spacing={3}>
                {/* Basic Information */}
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#667eea' }}>
                  📋 Basic Information
                </Typography>

                <TextField
                  fullWidth
                  label="Exam Title"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  required
                  placeholder="e.g., Final Exam - Data Structures"
                />

                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Provide exam instructions and details..."
                />

                <FormControl fullWidth required>
                  <InputLabel>Course</InputLabel>
                  <Select
                    name="courseId"
                    value={formData.courseId}
                    onChange={handleInputChange}
                    label="Course"
                  >
                    {myCourses.map(course => (
                      <MenuItem key={course.id} value={course.id}>
                        {course.title}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>

                <FormControl fullWidth>
                  <InputLabel>Exam Type</InputLabel>
                  <Select
                    name="type"
                    value={formData.type}
                    onChange={handleInputChange}
                    label="Exam Type"
                  >
                    <MenuItem value="INTERNAL">Internal Assessment</MenuItem>
                    <MenuItem value="EXTERNAL_CERTIFICATION">External Certification</MenuItem>
                  </Select>
                </FormControl>

                {/* Timing */}
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#667eea', mt: 2 }}>
                  ⏱️ Timing
                </Typography>

                <TextField
                  fullWidth
                  type="number"
                  label="Duration (minutes)"
                  name="durationMinutes"
                  value={formData.durationMinutes}
                  onChange={handleInputChange}
                  inputProps={{ min: 1 }}
                />

                <DateTimePicker
                  label="Schedule Start Time"
                  value={formData.scheduledAt}
                  onChange={(newValue) => setFormData({ ...formData, scheduledAt: newValue })}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />

                <DateTimePicker
                  label="Schedule End Time"
                  value={formData.scheduledEndTime}
                  onChange={(newValue) => setFormData({ ...formData, scheduledEndTime: newValue })}
                  renderInput={(params) => <TextField {...params} fullWidth />}
                />

                {/* Payment & Access */}
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#667eea', mt: 2 }}>
                  💰 Payment & Access
                </Typography>

                <TextField
                  fullWidth
                  type="number"
                  label="Exam Fee (₹)"
                  name="fee"
                  value={formData.fee}
                  onChange={handleInputChange}
                  inputProps={{ min: 0, step: 0.01 }}
                  helperText="Set to 0 for free exams"
                />

                <TextField
                  fullWidth
                  label="Coupon Code (Optional)"
                  name="couponCode"
                  value={formData.couponCode}
                  onChange={handleInputChange}
                  placeholder="e.g., FREECODE2024"
                  helperText="Students with this code can attend for free"
                />

                {/* Proctoring Section */}
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#667eea', mt: 2 }}>
                  🎥 Proctoring (Optional)
                </Typography>

                <TextField
                  fullWidth
                  label="Google Meet Link (Optional)"
                  name="meetLink"
                  value={formData.meetLink}
                  onChange={handleInputChange}
                  placeholder="e.g., https://meet.google.com/xxx-xxxx-xxx"
                  helperText="Add a Google Meet link if you want to proctor students during the exam"
                />

                {/* Questions */}
                <Box sx={{ mt: 3 }}>
                  <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                    <Typography variant="h6" sx={{ fontWeight: 600, color: '#667eea' }}>
                      ❓ Questions ({formData.questions.length})
                    </Typography>
                    <Button
                      variant="contained"
                      startIcon={<Add />}
                      onClick={handleAddQuestion}
                      sx={{
                        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                        fontWeight: 600
                      }}
                    >
                      Add Question
                    </Button>
                  </Box>

                  {formData.questions.map((q, index) => (
                    <Accordion key={index} sx={{ mb: 2, borderRadius: 2, '&:before': { display: 'none' } }}>
                      <AccordionSummary expandIcon={<ExpandMore />}>
                        <Box display="flex" alignItems="center" gap={2} width="100%">
                          {q.type === 'QUIZ' && <QuizOutlined />}
                          {q.type === 'CODING' && <Code />}
                          {q.type === 'TEXT' && <TextFields />}
                          <Typography sx={{ fontWeight: 600 }}>
                            Q{index + 1}: {q.questionText.substring(0, 50)}...
                          </Typography>
                          <Chip label={`${q.points} pts`} size="small" color="primary" />
                          <Chip label={q.type} size="small" />
                        </Box>
                      </AccordionSummary>
                      <AccordionDetails>
                        <Box>
                          <Typography variant="body2" sx={{ mb: 2 }}>{q.questionText}</Typography>
                          {q.type === 'QUIZ' && (
                            <Box>
                              {q.options.map((opt, i) => (
                                <Typography
                                  key={i}
                                  variant="body2"
                                  sx={{
                                    p: 1,
                                    bgcolor: i === q.correctAnswerIndex ? '#e8f5e9' : '#f5f5f5',
                                    borderRadius: 1,
                                    mb: 1
                                  }}
                                >
                                  {i === q.correctAnswerIndex && '✓ '}{opt}
                                </Typography>
                              ))}
                            </Box>
                          )}
                          <Box display="flex" gap={1} mt={2}>
                            <Button
                              size="small"
                              variant="outlined"
                              onClick={() => handleEditQuestion(index)}
                            >
                              Edit
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              onClick={() => handleDeleteQuestion(index)}
                            >
                              Delete
                            </Button>
                          </Box>
                        </Box>
                      </AccordionDetails>
                    </Accordion>
                  ))}

                  {formData.questions.length === 0 && (
                    <Alert severity="info" sx={{ borderRadius: 2 }}>
                      No questions added yet. Click "Add Question" to start creating your exam.
                    </Alert>
                  )}
                </Box>

                {/* Submit Buttons */}
                <Box display="flex" gap={2} mt={4}>
                  <Button
                    variant="contained"
                    size="large"
                    type="submit"
                    startIcon={<Save />}
                    sx={{
                      flex: 1,
                      py: 1.5,
                      background: 'linear-gradient(135deg, #11998e 0%, #38ef7d 100%)',
                      fontWeight: 600,
                      fontSize: '1.1rem'
                    }}
                  >
                    Save Changes
                  </Button>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={() => navigate('/teacher/dashboard')}
                    sx={{ px: 4 }}
                  >
                    Cancel
                  </Button>
                </Box>
              </Stack>
            </form>
          </Paper>

          {/* Question Dialog */}
          <Dialog open={openQuestionDialog} onClose={() => setOpenQuestionDialog(false)} maxWidth="md" fullWidth>
            <DialogTitle sx={{ fontWeight: 700, fontSize: '1.5rem' }}>
              {editingIndex !== null ? 'Edit Question' : 'Add New Question'}
            </DialogTitle>
            <DialogContent>
              <Stack spacing={3} sx={{ mt: 2 }}>
                <FormControl fullWidth>
                  <FormLabel>Question Type</FormLabel>
                  <RadioGroup
                    row
                    name="type"
                    value={currentQuestion.type}
                    onChange={handleQuestionInputChange}
                  >
                    <FormControlLabel value="QUIZ" control={<Radio />} label="Multiple Choice" />
                    <FormControlLabel value="CODING" control={<Radio />} label="Coding" />
                    <FormControlLabel value="TEXT" control={<Radio />} label="Text Answer" />
                  </RadioGroup>
                </FormControl>

                <TextField
                  fullWidth
                  multiline
                  rows={3}
                  label="Question Text"
                  name="questionText"
                  value={currentQuestion.questionText}
                  onChange={handleQuestionInputChange}
                  required
                />

                <TextField
                  fullWidth
                  type="number"
                  label="Points"
                  name="points"
                  value={currentQuestion.points}
                  onChange={handleQuestionInputChange}
                  inputProps={{ min: 1 }}
                />

                {currentQuestion.type === 'QUIZ' && (
                  <>
                    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Options</Typography>
                    {currentQuestion.options.map((opt, index) => (
                      <Box key={index} display="flex" gap={2} alignItems="center">
                        <TextField
                          fullWidth
                          label={`Option ${index + 1}`}
                          value={opt}
                          onChange={(e) => handleOptionChange(index, e.target.value)}
                        />
                        <Radio
                          checked={currentQuestion.correctAnswerIndex === index}
                          onChange={() => setCurrentQuestion({ ...currentQuestion, correctAnswerIndex: index })}
                        />
                      </Box>
                    ))}
                  </>
                )}

                {currentQuestion.type === 'CODING' && (
                  <>
                    <FormControl fullWidth>
                      <InputLabel>Allowed Languages</InputLabel>
                      <Select
                        multiple
                        name="allowedLanguages"
                        value={currentQuestion.allowedLanguages}
                        onChange={handleQuestionInputChange}
                        label="Allowed Languages"
                      >
                        <MenuItem value="java">Java</MenuItem>
                        <MenuItem value="python">Python</MenuItem>
                        <MenuItem value="javascript">JavaScript</MenuItem>
                        <MenuItem value="cpp">C++</MenuItem>
                      </Select>
                    </FormControl>

                    <Box>
                      <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>Test Cases</Typography>
                        <Button startIcon={<AddCircleOutline />} onClick={handleAddTestCase}>
                          Add Test Case
                        </Button>
                      </Box>
                      {currentQuestion.testCases.map((tc, index) => (
                        <Paper key={index} sx={{ p: 2, mb: 2 }}>
                          <Box display="flex" justifyContent="space-between" alignItems="center" mb={1}>
                            <Typography variant="body2">Test Case {index + 1}</Typography>
                            <IconButton size="small" onClick={() => handleDeleteTestCase(index)}>
                              <Delete />
                            </IconButton>
                          </Box>
                          <TextField
                            fullWidth
                            label="Input"
                            value={tc.input}
                            onChange={(e) => handleTestCaseChange(index, 'input', e.target.value)}
                            sx={{ mb: 1 }}
                          />
                          <TextField
                            fullWidth
                            label="Expected Output"
                            value={tc.expectedOutput}
                            onChange={(e) => handleTestCaseChange(index, 'expectedOutput', e.target.value)}
                          />
                        </Paper>
                      ))}
                    </Box>
                  </>
                )}

                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Explanation (Optional)"
                  name="explanation"
                  value={currentQuestion.explanation}
                  onChange={handleQuestionInputChange}
                />
              </Stack>
            </DialogContent>
            <DialogActions sx={{ p: 3 }}>
              <Button onClick={() => setOpenQuestionDialog(false)}>Cancel</Button>
              <Button variant="contained" onClick={handleSaveQuestion}>
                {editingIndex !== null ? 'Update' : 'Add'} Question
              </Button>
            </DialogActions>
          </Dialog>
        </Container>
      </Box>
    </LocalizationProvider>
  );
};

export default EditExam;
