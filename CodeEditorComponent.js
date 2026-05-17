import React, { useState, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Chip,
  LinearProgress,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Grid,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import { assignmentAPI } from '../utils/api';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const CodeEditorComponent = ({ assignment, onSubmit }) => {
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const [selectedLanguage, setSelectedLanguage] = useState('');
  // Store code for each language separately
  const [codeByLanguage, setCodeByLanguage] = useState({});
  const [testResults, setTestResults] = useState([]);
  const [isRunning, setIsRunning] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (assignment.allowedLanguages && assignment.allowedLanguages.length > 0) {
      const initialLanguage = assignment.allowedLanguages[0];
      setSelectedLanguage(initialLanguage);
      
      // Initialize code for all languages with starter code
      const initialCodes = {};
      assignment.allowedLanguages.forEach(lang => {
        initialCodes[lang] = assignment.starterCode || getDefaultCode(lang);
      });
      setCodeByLanguage(initialCodes);
    }
  }, [assignment]);

  const getDefaultCode = (lang) => {
    const templates = {
      java: `public class Solution {
    public static void main(String[] args) {
        // Your code here
        System.out.println("Hello, World!");
    }
}`,
      python: `# Your code here
def main():
    print("Hello, World!")

if __name__ == "__main__":
    main()`,
      javascript: `// Your code here
function main() {
    console.log("Hello, World!");
}

main();`,
      c: `#include <stdio.h>

int main() {
    // Your code here
    printf("Hello, World!\\n");
    return 0;
}`,
      cpp: `#include <iostream>
using namespace std;

int main() {
    // Your code here
    cout << "Hello, World!" << endl;
    return 0;
}`,
    };
    return templates[lang] || '';
  };

  const handleLanguageChange = (lang) => {
    // Save current code before switching
    setCodeByLanguage(prev => ({
      ...prev,
      [selectedLanguage]: prev[selectedLanguage] || ''
    }));
    
    // Switch to new language
    setSelectedLanguage(lang);
    
    // Clear test results when switching languages
    setTestResults([]);
    setShowResults(false);
  };

  const handleRunCode = async () => {
    setIsRunning(true);
    setShowResults(true);

    const currentCode = codeByLanguage[selectedLanguage] || '';
    
    if (!currentCode.trim()) {
      setIsRunning(false);
      showWarning('Please write some code first!');
      return;
    }

    // Validate test cases exist
    if (!assignment.testCases || assignment.testCases.length === 0) {
      setIsRunning(false);
      showWarning('No test cases available for this assignment');
      return;
    }

    try {
      // Filter visible test cases
      const visibleTestCases = assignment.testCases.filter(tc => !tc.isHidden);
      
      if (visibleTestCases.length === 0) {
        setIsRunning(false);
        showWarning('No visible test cases available');
        return;
      }

      // Call backend API to execute code using Judge0
      const response = await assignmentAPI.runCode({
        code: currentCode,
        language: selectedLanguage,
        testCases: visibleTestCases,
        timeLimit: assignment.timeLimit || 5,
      });

      if (response.data.success) {
        setTestResults(response.data.results);
      } else {
        console.error('Code execution failed:', response.data.error);
        showError('Code execution failed: ' + response.data.error);
      }
      setIsRunning(false);
    } catch (error) {
      console.error('Code execution error:', error);
      showError('Failed to execute code: ' + (error.response?.data?.error || error.message));
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    const currentCode = codeByLanguage[selectedLanguage] || '';
    
    if (!currentCode.trim()) {
      showWarning('Please write some code before submitting!');
      return;
    }

    // Validate test cases exist
    if (!assignment.testCases || assignment.testCases.length === 0) {
      showWarning('No test cases available for this assignment');
      return;
    }

    setIsRunning(true);

    try {
      // Run code against ALL test cases (including hidden ones) for final submission
      const response = await assignmentAPI.runCode({
        code: currentCode,
        language: selectedLanguage,
        testCases: assignment.testCases, // ALL test cases, not filtered
        timeLimit: assignment.timeLimit || 5,
      });

      if (response.data.success) {
        const allTestResults = response.data.results;
        const passedCount = allTestResults.filter(r => r.passed).length;
        const totalPoints = allTestResults.reduce((sum, r) => sum + (r.passed ? r.points : 0), 0);
        const maxPoints = assignment.testCases.reduce((sum, tc) => sum + tc.points, 0);
        
        onSubmit({
          code: currentCode,
          programmingLanguage: selectedLanguage,
          testResults: allTestResults,
          passedTests: passedCount,
          totalTests: allTestResults.length,
          score: Math.round((totalPoints / maxPoints) * 100),
        });
      } else {
        showError('Failed to execute code for submission: ' + response.data.error);
      }
      setIsRunning(false);
    } catch (error) {
      console.error('Submission error:', error);
      showError('Failed to submit code: ' + (error.response?.data?.error || error.message));
      setIsRunning(false);
    }
  };

  const handleCodeChange = (newCode) => {
    setCodeByLanguage(prev => ({
      ...prev,
      [selectedLanguage]: newCode
    }));
  };

  const currentCode = codeByLanguage[selectedLanguage] || '';
  
  // Monaco Editor language mapping
  const getMonacoLanguage = (lang) => {
    const languageMap = {
      'java': 'java',
      'python': 'python',
      'javascript': 'javascript',
      'c': 'c',
      'cpp': 'cpp'
    };
    return languageMap[lang] || 'plaintext';
  };

  const passedTests = testResults.filter(r => r.passed).length;
  const totalTests = testResults.length;
  const progress = totalTests > 0 ? (passedTests / totalTests) * 100 : 0;

  return (
    <Box sx={{ p: 3 }}>
      <Grid container spacing={3}>
        {/* Editor Section */}
        <Grid item xs={12} md={7}>
          <Paper elevation={3} sx={{ p: 2, height: '100%', bgcolor: darkMode ? '#1e1e2f' : 'background.paper' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6" sx={{ color: darkMode ? '#fff' : 'inherit' }}>Code Editor</Typography>
              <FormControl sx={{ minWidth: 150 }}>
                <InputLabel>Language</InputLabel>
                <Select
                  value={selectedLanguage}
                  onChange={(e) => handleLanguageChange(e.target.value)}
                  label="Language"
                  size="small"
                >
                  {assignment.allowedLanguages.map((lang) => (
                    <MenuItem key={lang} value={lang}>
                      {lang.charAt(0).toUpperCase() + lang.slice(1)}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Box>

            <Paper
              variant="outlined"
              sx={{
                mb: 2,
                borderRadius: 1,
                overflow: 'hidden',
              }}
            >
              <Editor
                height="400px"
                language={getMonacoLanguage(selectedLanguage)}
                value={currentCode}
                onChange={handleCodeChange}
                theme="vs-dark"
                options={{
                  minimap: { enabled: false },
                  fontSize: 14,
                  lineNumbers: 'on',
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                  tabSize: 4,
                  wordWrap: 'on',
                }}
              />
            </Paper>

            <Box sx={{ display: 'flex', gap: 2 }}>
              <Button
                variant="contained"
                startIcon={<PlayArrowIcon />}
                onClick={handleRunCode}
                disabled={isRunning || !currentCode.trim()}
              >
                {isRunning ? 'Running...' : 'Run Code'}
              </Button>
              <Button
                variant="outlined"
                onClick={handleSubmit}
                disabled={!currentCode.trim() || isRunning}
              >
                Submit Solution
              </Button>
              <Chip
                label={`Time Limit: ${assignment.timeLimit}s`}
                size="small"
                color="info"
              />
            </Box>
          </Paper>
        </Grid>

        {/* Test Cases Section */}
        <Grid item xs={12} md={5}>
          <Paper elevation={3} sx={{ p: 2, height: '100%', bgcolor: darkMode ? '#1e1e2f' : 'background.paper' }}>
            <Typography variant="h6" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit' }}>
              Test Cases
            </Typography>

            {isRunning && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }} gutterBottom>
                  Running tests...
                </Typography>
                <LinearProgress />
              </Box>
            )}

            {showResults && testResults.length > 0 && (
              <>
                <Alert
                  severity={passedTests === totalTests ? 'success' : passedTests > 0 ? 'warning' : 'error'}
                  sx={{ mb: 2 }}
                >
                  Passed {passedTests} of {totalTests} test cases
                </Alert>

                <LinearProgress
                  variant="determinate"
                  value={progress}
                  sx={{ mb: 2, height: 8, borderRadius: 1 }}
                  color={passedTests === totalTests ? 'success' : 'warning'}
                />

                <List>
                  {testResults.map((result, index) => {
                    // Find the original test case to check if it's hidden
                    const originalTestCase = assignment.testCases.find(
                      tc => !tc.isHidden && tc.input === result.input && tc.expectedOutput === result.expectedOutput
                    );
                    
                    // Only show non-hidden test cases to students
                    if (!originalTestCase) return null;
                    
                    return (
                      <ListItem
                        key={index}
                        sx={{
                          border: 1,
                          borderColor: result.passed ? 'success.main' : 'error.main',
                          borderRadius: 1,
                          mb: 1,
                          bgcolor: result.passed ? 'success.light' : 'error.light',
                          opacity: 0.9,
                        }}
                      >
                        <ListItemIcon>
                          {result.passed ? (
                            <CheckCircleIcon color="success" />
                          ) : (
                            <CancelIcon color="error" />
                          )}
                        </ListItemIcon>
                        <ListItemText
                          primary={result.description || `Test Case ${index + 1}`}
                          secondary={
                            <>
                              <Typography variant="caption" display="block">
                                Input: {result.input.substring(0, 30)}
                                {result.input.length > 30 && '...'}
                              </Typography>
                              {!result.passed && (
                                <>
                                  <Typography variant="caption" display="block" color="error">
                                    Expected: {result.expectedOutput}
                                  </Typography>
                                  <Typography variant="caption" display="block" color="error">
                                    Got: {result.actualOutput}
                                  </Typography>
                                </>
                              )}
                            </>
                          }
                        />
                      </ListItem>
                    );
                  })}
                </List>

                {assignment.testCases.filter(tc => tc.isHidden).length > 0 && (
                  <Alert severity="info" sx={{ mt: 2 }}>
                    ✨ This assignment has {assignment.testCases.filter(tc => tc.isHidden).length} private test
                    case(s) that will be evaluated during final submission
                  </Alert>
                )}
              </>
            )}

            {!showResults && (
              <>
                {/* Show public test cases before running */}
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600, color: darkMode ? '#ccc' : 'inherit' }}>
                  📋 Public Test Cases ({assignment.testCases?.filter(tc => !tc.isHidden).length || 0})
                </Typography>
                <List dense sx={{ mb: 2 }}>
                  {assignment.testCases?.filter(tc => !tc.isHidden).map((tc, index) => (
                    <ListItem
                      key={index}
                      sx={{
                        border: 1,
                        borderColor: darkMode ? '#444' : '#e0e0e0',
                        borderRadius: 1,
                        mb: 1,
                        bgcolor: darkMode ? '#2a2a3d' : '#f5f7fa',
                        flexDirection: 'column',
                        alignItems: 'flex-start'
                      }}
                    >
                      <Typography variant="caption" sx={{ fontWeight: 600, color: '#667eea' }}>
                        Test Case {index + 1} ({tc.points} pts)
                      </Typography>
                      <Box sx={{ mt: 0.5, width: '100%' }}>
                        <Typography variant="caption" display="block" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                          <strong>Input:</strong> {tc.input?.substring(0, 50)}{tc.input?.length > 50 ? '...' : ''}
                        </Typography>
                        <Typography variant="caption" display="block" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                          <strong>Expected:</strong> {tc.expectedOutput?.substring(0, 50)}{tc.expectedOutput?.length > 50 ? '...' : ''}
                        </Typography>
                      </Box>
                    </ListItem>
                  ))}
                </List>
                
                {/* Show count of hidden test cases */}
                {assignment.testCases?.filter(tc => tc.isHidden).length > 0 && (
                  <Alert severity="info" sx={{ mb: 2 }}>
                    🔒 + {assignment.testCases.filter(tc => tc.isHidden).length} private test case(s) will be evaluated on submission
                  </Alert>
                )}
                
                <Alert severity="info">
                  Click "Run Code" to test your solution against the visible test cases
                </Alert>
              </>
            )}
          </Paper>
        </Grid>
      </Grid>

      {/* Instructions */}
      {assignment.instructions && (
        <Paper elevation={1} sx={{ p: 2, mt: 3, bgcolor: darkMode ? '#2a2a3d' : 'grey.50' }}>
          <Typography variant="subtitle1" fontWeight="bold" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit' }}>
            Instructions:
          </Typography>
          <Typography variant="body2" whiteSpace="pre-wrap" sx={{ color: darkMode ? '#ddd' : 'inherit' }}>
            {assignment.instructions}
          </Typography>
        </Paper>
      )}
    </Box>
  );
};

export default CodeEditorComponent;
