import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Container, TextField, Button, Typography, Paper, Select, MenuItem, 
  FormControl, InputLabel, Box, Alert, IconButton, List, ListItem, 
  ListItemText, ListItemSecondaryAction, Chip, FormControlLabel, Checkbox
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { courseAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';
import CollegeSelector from '../components/CollegeSelector';

const extractPlaylistId = (value) => {
  if (!value) return '';
  const trimmed = value.trim();
  const match = trimmed.match(/[?&]list=([^&]+)/);
  if (match && match[1]) {
    return match[1];
  }
  return trimmed;
};

const CreateCourse = () => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning } = useNotification();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    youtubePlaylistId: '',
    videoGoogleDriveFolderId: '',
    documentGoogleDriveFolderId: '',
    courseType: 'VIDEO'
  });
  const [visibility, setVisibility] = useState('GLOBAL');
  const [targetAudience, setTargetAudience] = useState('BOTH');
  const [selectedColleges, setSelectedColleges] = useState(
    user.teacherType === 'COLLEGE_FACULTY' && user.collegeId
      ? [{ id: user.collegeId, name: user.collegeDisplayName }]
      : []
  );
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [documentFiles, setDocumentFiles] = useState([]);
  const [publishImmediately, setPublishImmediately] = useState(true); // Default to publish immediately
  const [validationError, setValidationError] = useState('');
  const allowCollegeOnly = user.role === 'ADMIN' || user.teacherType === 'COLLEGE_FACULTY';

  const handleChange = (e) => {
    const { name } = e.target;
    let { value } = e.target;
    if (name === 'youtubePlaylistId') {
      value = extractPlaylistId(value);
    }
    setFormData({ ...formData, [name]: value });
  };

  const handleBannerChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showWarning('Image size should be less than 5MB');
        return;
      }
      setBannerFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) { // 5MB limit
        showWarning('Image size should be less than 5MB');
        return;
      }
      setThumbnailFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setThumbnailPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDocumentChange = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = [];
    const allowedExtensions = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt'];
    
    for (const file of files) {
      const fileExtension = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
      if (!allowedExtensions.includes(fileExtension)) {
        showWarning(`File ${file.name} is not a valid document type. Allowed: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT`);
        continue;
      }
      if (file.size > 50 * 1024 * 1024) { // 50MB limit for documents
        showWarning(`File ${file.name} is too large. Maximum size is 50MB`);
        continue;
      }
      validFiles.push(file);
    }
    
    setDocumentFiles([...documentFiles, ...validFiles]);
    e.target.value = null; // Reset input
  };

  const removeDocument = (index) => {
    setDocumentFiles(documentFiles.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    
    // Validation: For VIDEO or MIXED type, require at least YouTube or GD folder
    if (formData.courseType === 'VIDEO' || formData.courseType === 'MIXED') {
      if (!formData.youtubePlaylistId && !formData.videoGoogleDriveFolderId) {
        setValidationError('Please provide either a YouTube Playlist ID or Google Drive Folder ID for videos.');
        return;
      }
    }
    
    // Validation: For DOCUMENT type, require GD folder or uploaded documents
    if (formData.courseType === 'DOCUMENT') {
      if (!formData.documentGoogleDriveFolderId && documentFiles.length === 0) {
        setValidationError('Please provide a Google Drive Folder ID for documents or upload documents directly.');
        return;
      }
    }
    
    try {
      const courseData = {
        ...formData,
        creatorId: user.id,
        creatorName: user.fullName,
        visibility,
        targetAudience,
        targetCollegeIds: visibility === 'COLLEGE_ONLY' ? selectedColleges.map((college) => college.id) : [],
        isPublished: publishImmediately, // Add publish status
      };

      if (visibility === 'COLLEGE_ONLY' && courseData.targetCollegeIds.length === 0) {
        showWarning('Select at least one college for college-only courses.');
        return;
      }

      const createdCourse = await courseAPI.createCourse(courseData);
      const courseId = createdCourse.data.id;
      
      // Upload thumbnail if selected
      if (thumbnailFile && courseId) {
        const thumbFormData = new FormData();
        thumbFormData.append('thumbnail', thumbnailFile);
        try {
          await courseAPI.uploadThumbnail(courseId, thumbFormData);
        } catch (err) {
          console.error('Thumbnail upload failed:', err);
        }
      }
      
      // Upload banner if selected
      if (bannerFile && courseId) {
        const bannerFormData = new FormData();
        bannerFormData.append('banner', bannerFile);
        try {
          await courseAPI.uploadBanner(courseId, bannerFormData);
        } catch (err) {
          console.error('Banner upload failed:', err);
        }
      }

      // Upload documents one by one
      if (documentFiles.length > 0 && courseId) {
        for (const file of documentFiles) {
          const docFormData = new FormData();
          docFormData.append('document', file);
          docFormData.append('title', file.name.substring(0, file.name.lastIndexOf('.')));
          docFormData.append('uploadedBy', user.fullName);
          try {
            await courseAPI.uploadDocument(courseId, docFormData);
          } catch (err) {
            console.error(`Document upload failed for ${file.name}:`, err);
          }
        }
      }
      
      showSuccess('Course created successfully!');
      navigate('/teacher/dashboard');
    } catch (error) {
      showError('Error creating course: ' + error.message);
    }
  };

  return (
    <Box sx={{ 
      backgroundColor: darkMode ? '#1a1a2e' : '#f5f7fa', 
      minHeight: '100vh', 
      py: 8 
    }}>
      <Container maxWidth="md">
        <Paper elevation={8} sx={{ 
          p: 6, 
          borderRadius: 4,
          background: darkMode ? '#1e1e2f' : 'white',
          boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.15)'
        }}>
          <Box sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            p: 4,
            borderRadius: 3,
            mb: 5,
            textAlign: 'center'
          }}>
            <Typography variant="h3" sx={{ color: 'white', fontWeight: 800 }}>
              🎓 Create New Course
            </Typography>
            <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.9)', mt: 1 }}>
              Share your knowledge with students
            </Typography>
          </Box>
        
        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Course Title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            margin="normal"
            required
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                '&:hover fieldset': { borderColor: '#667eea' },
                '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
              }
            }}
          />
          
          <TextField
            fullWidth
            label="Description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            margin="normal"
            multiline
            rows={4}
            required
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                '&:hover fieldset': { borderColor: '#667eea' },
                '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
              }
            }}
          />
          
          <TextField
            fullWidth
            label="Category"
            name="category"
            value={formData.category}
            onChange={handleChange}
            margin="normal"
            required
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 2,
                '&:hover fieldset': { borderColor: '#667eea' },
                '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
              }
            }}
          />

          <FormControl fullWidth margin="normal">
            <InputLabel>Visibility</InputLabel>
            <Select
              name="visibility"
              value={visibility}
              label="Visibility"
              onChange={(e) => setVisibility(e.target.value)}
              disabled={!allowCollegeOnly && visibility === 'COLLEGE_ONLY'}
            >
              <MenuItem value="GLOBAL">Global</MenuItem>
              <MenuItem value="COLLEGE_ONLY" disabled={!allowCollegeOnly}>College Only</MenuItem>
            </Select>
          </FormControl>

          {visibility === 'COLLEGE_ONLY' && !allowCollegeOnly && (
            <Alert severity="warning" sx={{ my: 2 }}>
              Only verified college faculty or admins can create college-exclusive courses.
            </Alert>
          )}

          {visibility === 'COLLEGE_ONLY' && allowCollegeOnly && (
            <Box mt={2}>
              <CollegeSelector
                value={user.role === 'ADMIN' ? selectedColleges : selectedColleges[0] || null}
                onChange={(value) =>
                  setSelectedColleges(
                    user.role === 'ADMIN'
                      ? value || []
                      : value
                      ? [value]
                      : []
                  )
                }
                multiple={user.role === 'ADMIN'}
                helperText={user.role === 'ADMIN' ? 'Select one or more colleges' : 'Locked to your verified college'}
                disabled={user.role !== 'ADMIN'}
              />
            </Box>
          )}

          <FormControl fullWidth margin="normal">
            <InputLabel>Target Audience</InputLabel>
            <Select
              name="targetAudience"
              value={targetAudience}
              label="Target Audience"
              onChange={(e) => setTargetAudience(e.target.value)}
            >
              <MenuItem value="BOTH">Students & Teachers</MenuItem>
              <MenuItem value="STUDENTS">Students</MenuItem>
              <MenuItem value="TEACHERS">Teachers</MenuItem>
            </Select>
          </FormControl>
          
          <FormControl fullWidth margin="normal">
            <InputLabel>Course Type</InputLabel>
            <Select
              name="courseType"
              value={formData.courseType}
              onChange={handleChange}
              label="Course Type"
            >
              <MenuItem value="VIDEO">Video</MenuItem>
              <MenuItem value="DOCUMENT">Document</MenuItem>
              <MenuItem value="MIXED">Mixed (Video + Document)</MenuItem>
            </Select>
          </FormControl>

          {/* YouTube Playlist - Show for VIDEO and MIXED types */}
          {(formData.courseType === 'VIDEO' || formData.courseType === 'MIXED') && (
            <TextField
              fullWidth
              label="YouTube Playlist ID *"
              name="youtubePlaylistId"
              value={formData.youtubePlaylistId}
              onChange={handleChange}
              margin="normal"
              helperText="Enter YouTube playlist ID or URL to auto-import video modules (Required if no Google Drive folder)"
              error={validationError.includes('YouTube')}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  '&:hover fieldset': { borderColor: '#667eea' },
                  '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
                }
              }}
            />
          )}

          {/* Google Drive for Videos - Show for VIDEO and MIXED types */}
          {(formData.courseType === 'VIDEO' || formData.courseType === 'MIXED') && (
            <TextField
              fullWidth
              label="Google Drive Folder ID for Videos *"
              name="videoGoogleDriveFolderId"
              value={formData.videoGoogleDriveFolderId}
              onChange={handleChange}
              margin="normal"
              helperText="Google Drive folder containing video files (Required if no YouTube playlist)"
              error={validationError.includes('Google Drive')}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  '&:hover fieldset': { borderColor: '#667eea' },
                  '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
                }
              }}
            />
          )}

          {/* Google Drive for Documents - Show for DOCUMENT and MIXED types */}
          {(formData.courseType === 'DOCUMENT' || formData.courseType === 'MIXED') && (
            <TextField
              fullWidth
              label="Google Drive Folder ID for Documents (optional)"
              name="documentGoogleDriveFolderId"
              value={formData.documentGoogleDriveFolderId}
              onChange={handleChange}
              margin="normal"
              helperText="Google Drive folder containing document files (PDFs, presentations, etc.)"
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  '&:hover fieldset': { borderColor: '#667eea' },
                  '&.Mui-focused fieldset': { borderColor: '#667eea', borderWidth: 2 }
                }
              }}
            />
          )}

          {/* Direct Document Upload - Show for DOCUMENT and MIXED types */}
          {(formData.courseType === 'DOCUMENT' || formData.courseType === 'MIXED') && (
            <Box sx={{ mt: 3, mb: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                📄 Upload Course Documents
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mb: 2 }}>
                Upload documents one by one. Supported formats: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT (Max 50MB each)
              </Typography>
              
              <input
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt"
                style={{ display: 'none' }}
                id="document-upload"
                type="file"
                multiple
                onChange={handleDocumentChange}
              />
              <label htmlFor="document-upload">
                <Button 
                  variant="outlined" 
                  component="span"
                  startIcon={<UploadFileIcon />}
                  fullWidth
                  sx={{ mb: 1 }}
                >
                  Add Documents
                </Button>
              </label>

              {documentFiles.length > 0 && (
                <Box sx={{ mt: 2, border: '1px solid #e0e0e0', borderRadius: 2, overflow: 'hidden' }}>
                  <List dense>
                    {documentFiles.map((file, index) => (
                      <ListItem 
                        key={index}
                        sx={{ 
                          borderBottom: index < documentFiles.length - 1 ? '1px solid #f0f0f0' : 'none',
                          '&:hover': { backgroundColor: '#f5f7fa' }
                        }}
                      >
                        <InsertDriveFileIcon sx={{ mr: 2, color: '#667eea' }} />
                        <ListItemText 
                          primary={file.name}
                          secondary={formatFileSize(file.size)}
                          primaryTypographyProps={{ fontSize: '0.9rem' }}
                          secondaryTypographyProps={{ fontSize: '0.75rem' }}
                        />
                        <ListItemSecondaryAction>
                          <Chip 
                            label={file.name.substring(file.name.lastIndexOf('.') + 1).toUpperCase()} 
                            size="small" 
                            sx={{ mr: 1, fontSize: '0.7rem' }}
                          />
                          <IconButton 
                            edge="end" 
                            onClick={() => removeDocument(index)}
                            size="small"
                            sx={{ color: '#f5576c' }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </ListItemSecondaryAction>
                      </ListItem>
                    ))}
                  </List>
                </Box>
              )}
            </Box>
          )}

          {/* Thumbnail Upload */}
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              Course Thumbnail (Shows on course cards)
            </Typography>
            <input
              accept="image/*"
              style={{ display: 'none' }}
              id="thumbnail-upload"
              type="file"
              onChange={handleThumbnailChange}
            />
            <label htmlFor="thumbnail-upload">
              <Button 
                variant="outlined" 
                component="span"
                fullWidth
                sx={{ mb: 1 }}
              >
                Upload Thumbnail Image
              </Button>
            </label>
            {thumbnailPreview && (
              <Box sx={{ mt: 1, borderRadius: 2, overflow: 'hidden', border: '1px solid #e0e0e0' }}>
                <img 
                  src={thumbnailPreview} 
                  alt="Thumbnail preview" 
                  style={{ width: '100%', height: 'auto', maxHeight: 150, objectFit: 'cover' }}
                />
              </Box>
            )}
            <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 0.5 }}>
              Recommended: 400x300px. Max size: 5MB
            </Typography>
          </Box>

          {/* Banner Upload */}
          <Box sx={{ mt: 3 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
              Course Banner (Shows inside course detail page)
            </Typography>
            <input
              accept="image/*"
              style={{ display: 'none' }}
              id="banner-upload"
              type="file"
              onChange={handleBannerChange}
            />
            <label htmlFor="banner-upload">
              <Button 
                variant="outlined" 
                component="span"
                fullWidth
                sx={{ mb: 1 }}
              >
                Upload Banner Image
              </Button>
            </label>
            {bannerPreview && (
              <Box sx={{ mt: 1, borderRadius: 2, overflow: 'hidden', border: '1px solid #e0e0e0' }}>
                <img 
                  src={bannerPreview} 
                  alt="Banner preview" 
                  style={{ width: '100%', height: 'auto', maxHeight: 120, objectFit: 'cover' }}
                />
              </Box>
            )}
            <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 0.5 }}>
              Recommended: 1200x400px. Max size: 5MB (Optional)
            </Typography>
          </Box>
          
          {/* Publish Immediately Checkbox */}
          <Box sx={{ mt: 3, p: 2, bgcolor: publishImmediately ? '#e8f5e9' : '#fff3e0', borderRadius: 2, border: `2px solid ${publishImmediately ? '#4caf50' : '#ff9800'}` }}>
            <FormControlLabel
              control={
                <Checkbox
                  checked={publishImmediately}
                  onChange={(e) => setPublishImmediately(e.target.checked)}
                  sx={{
                    color: publishImmediately ? '#4caf50' : '#ff9800',
                    '&.Mui-checked': { color: '#4caf50' }
                  }}
                />
              }
              label={
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {publishImmediately ? '✅ Publish Immediately' : '📝 Save as Draft'}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {publishImmediately 
                      ? 'Students will be able to see and enroll in your course immediately.' 
                      : 'Course will be saved as draft. You can publish it later from the course page.'}
                  </Typography>
                </Box>
              }
            />
          </Box>
          
          {/* Validation Error */}
          {validationError && (
            <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
              {validationError}
            </Alert>
          )}
          
          <Box mt={4}>
            <Button 
              type="submit" 
              variant="contained" 
              size="large" 
              fullWidth
              sx={{
                borderRadius: 2,
                py: 1.8,
                fontSize: '1.1rem',
                fontWeight: 600,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                  boxShadow: '0 6px 20px rgba(102, 126, 234, 0.6)',
                  transform: 'translateY(-2px)'
                }
              }}
            >
              🚀 Create Course
            </Button>
          </Box>
        </form>
      </Paper>
      </Container>
    </Box>
  );
};

export default CreateCourse;
