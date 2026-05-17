import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Container, TextField, Button, Typography, Paper, Select, MenuItem, FormControl, InputLabel, Box, Alert, Stack, Tabs, Tab, List, ListItem, ListItemText, IconButton, Dialog, DialogTitle, DialogContent, DialogActions, Chip, ListItemSecondaryAction } from '@mui/material';
import { Add, Delete, Edit, VideoLibrary, Description, UploadFile, InsertDriveFile, Publish, Unpublished } from '@mui/icons-material';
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

const EditCourse = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError, showWarning, showInfo } = useNotification();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);
  const [originalData, setOriginalData] = useState(null);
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
  const [selectedColleges, setSelectedColleges] = useState([]);
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [documentFiles, setDocumentFiles] = useState([]);
  const [courseDocuments, setCourseDocuments] = useState([]);
  const [moduleDialog, setModuleDialog] = useState({ open: false, module: null, isEdit: false });
  const [moduleFormData, setModuleFormData] = useState({
    title: '',
    description: '',
    type: 'VIDEO',
    youtubeVideoId: '',
    resourceUrl: '',
    content: ''
  });

  useEffect(() => {
    loadCourse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const loadCourse = async () => {
    try {
      setLoading(true);
      const response = await courseAPI.getCourseById(id);
      const courseData = response.data;
      
      // Check if user is authorized to edit
      if (user.role !== 'ADMIN' && courseData.creatorId !== user.id) {
        showError('You are not authorized to edit this course');
        navigate('/courses');
        return;
      }

      setCourse(courseData);
      setBannerPreview(courseData.bannerImageUrl ? `http://localhost:8080${courseData.bannerImageUrl}` : null);
      setThumbnailPreview(courseData.thumbnailUrl ? `http://localhost:8080${courseData.thumbnailUrl}` : null);
      setFormData({
        title: courseData.title,
        description: courseData.description,
        category: courseData.category,
        youtubePlaylistId: courseData.youtubePlaylistId || '',
        videoGoogleDriveFolderId: courseData.videoGoogleDriveFolderId || '',
        documentGoogleDriveFolderId: courseData.documentGoogleDriveFolderId || '',
        courseType: courseData.courseType || 'VIDEO'
      });
      setCourseDocuments(courseData.courseDocuments || []);
      setVisibility(courseData.visibility || 'GLOBAL');
      setTargetAudience(courseData.targetAudience || 'BOTH');
      
      // Store original data for comparison
      setOriginalData({
        title: courseData.title,
        description: courseData.description,
        category: courseData.category,
        youtubePlaylistId: courseData.youtubePlaylistId || '',
        videoGoogleDriveFolderId: courseData.videoGoogleDriveFolderId || '',
        documentGoogleDriveFolderId: courseData.documentGoogleDriveFolderId || '',
        courseType: courseData.courseType || 'VIDEO',
        visibility: courseData.visibility || 'GLOBAL',
        targetAudience: courseData.targetAudience || 'BOTH',
        targetCollegeIds: courseData.targetCollegeIds || []
      });
      
      // Load college details to show names in locked selector
      if (courseData.targetCollegeIds && courseData.targetCollegeIds.length > 0) {
        const collegeAPI = require('../utils/api').collegeAPI;
        const collegesWithNames = await Promise.all(
          courseData.targetCollegeIds.map(async (collegeId) => {
            try {
              const response = await collegeAPI.getCollegeById(collegeId);
              return { id: collegeId, name: response.data.name };
            } catch (error) {
              console.error('Failed to load college name for:', collegeId);
              return { id: collegeId, name: `College ID: ${collegeId}` };
            }
          })
        );
        setSelectedColleges(collegesWithNames);
      }
    } catch (error) {
      showError('Failed to load course: ' + error.message);
      navigate('/courses');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    let processedValue = value;
    
    if (name === 'youtubePlaylistId') {
      processedValue = extractPlaylistId(value);
    }
    
    setFormData({ ...formData, [name]: processedValue });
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
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        showWarning(`File ${file.name} is too large. Maximum size is 50MB`);
        continue;
      }
      validFiles.push(file);
    }
    
    setDocumentFiles([...documentFiles, ...validFiles]);
    e.target.value = null;
  };

  const removeNewDocument = (index) => {
    setDocumentFiles(documentFiles.filter((_, i) => i !== index));
  };

  const deleteExistingDocument = async (documentId) => {
    if (window.confirm('Are you sure you want to delete this document?')) {
      try {
        await courseAPI.deleteDocument(id, documentId);
        setCourseDocuments(courseDocuments.filter(doc => doc.id !== documentId));
        showSuccess('Document deleted successfully');
      } catch (error) {
        showError('Failed to delete document: ' + error.message);
      }
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handlePublishToggle = async () => {
    try {
      if (course.isPublished) {
        // Unpublish the course
        await courseAPI.updateCourse(id, { isPublished: false });
        setCourse({ ...course, isPublished: false });
        showSuccess('Course unpublished successfully!');
      } else {
        // Publish the course
        await courseAPI.publishCourse(id);
        setCourse({ ...course, isPublished: true });
        showSuccess('Course published successfully! Students can now see this course.');
        
        // Navigate to dashboard after publishing
        setTimeout(() => {
          if (user.role === 'ADMIN') {
            navigate('/admin-dashboard');
          } else if (user.role === 'TEACHER') {
            navigate('/teacher-dashboard');
          } else {
            navigate('/dashboard');
          }
        }, 1500);
      }
    } catch (error) {
      console.error('Failed to toggle publish status:', error);
      showError('Failed to update publish status: ' + error.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Check if any changes were made
    const currentCollegeIds = visibility === 'COLLEGE_ONLY' ? selectedColleges.map((college) => college.id) : [];
    const dataChanged = 
      formData.title !== originalData.title ||
      formData.description !== originalData.description ||
      formData.category !== originalData.category ||
      formData.youtubePlaylistId !== originalData.youtubePlaylistId ||
      formData.videoGoogleDriveFolderId !== originalData.videoGoogleDriveFolderId ||
      formData.documentGoogleDriveFolderId !== originalData.documentGoogleDriveFolderId ||
      formData.courseType !== originalData.courseType ||
      visibility !== originalData.visibility ||
      targetAudience !== originalData.targetAudience ||
      bannerFile !== null ||
      thumbnailFile !== null ||
      documentFiles.length > 0 ||
      JSON.stringify(currentCollegeIds.sort()) !== JSON.stringify((originalData.targetCollegeIds || []).sort());
    
    try {
      const updateData = {
        ...formData,
        visibility,
        targetAudience,
        targetCollegeIds: currentCollegeIds
      };
      
      // Only unpublish if changes were made to a published course
      if (dataChanged && course.isPublished) {
        updateData.isPublished = false;
      }

      if (visibility === 'COLLEGE_ONLY' && updateData.targetCollegeIds.length === 0) {
        showWarning('Select at least one college for college-only courses.');
        return;
      }

      await courseAPI.updateCourse(id, updateData);
      
      // Upload new thumbnail if selected
      if (thumbnailFile) {
        const thumbFormData = new FormData();
        thumbFormData.append('thumbnail', thumbnailFile);
        try {
          const thumbResponse = await courseAPI.uploadThumbnail(id, thumbFormData);
          if (thumbResponse.data.thumbnailUrl) {
            updateData.thumbnailUrl = thumbResponse.data.thumbnailUrl;
          }
        } catch (err) {
          console.error('Thumbnail upload failed:', err);
        }
      }
      
      // Upload new banner if selected
      if (bannerFile) {
        const bannerFormData = new FormData();
        bannerFormData.append('banner', bannerFile);
        try {
          const bannerResponse = await courseAPI.uploadBanner(id, bannerFormData);
          if (bannerResponse.data.bannerUrl) {
            updateData.bannerImageUrl = bannerResponse.data.bannerUrl;
          }
        } catch (err) {
          console.error('Banner upload failed:', err);
        }
      }

      // Upload new documents if selected
      if (documentFiles.length > 0) {
        for (const file of documentFiles) {
          const docFormData = new FormData();
          docFormData.append('document', file);
          docFormData.append('title', file.name.substring(0, file.name.lastIndexOf('.')));
          docFormData.append('uploadedBy', user.fullName);
          try {
            await courseAPI.uploadDocument(id, docFormData);
          } catch (err) {
            console.error(`Document upload failed for ${file.name}:`, err);
          }
        }
      }
      
      // Reload the course to get the updated data
      const updatedCourseResponse = await courseAPI.getCourseById(id);
      const updatedCourse = updatedCourseResponse.data;
      
      setCourse(updatedCourse);
      setFormData({
        title: updatedCourse.title,
        description: updatedCourse.description,
        category: updatedCourse.category,
        youtubePlaylistId: updatedCourse.youtubePlaylistId || '',
        videoGoogleDriveFolderId: updatedCourse.videoGoogleDriveFolderId || '',
        documentGoogleDriveFolderId: updatedCourse.documentGoogleDriveFolderId || '',
        courseType: updatedCourse.courseType || 'VIDEO'
      });
      setOriginalData({
        title: updatedCourse.title,
        description: updatedCourse.description,
        category: updatedCourse.category,
        youtubePlaylistId: updatedCourse.youtubePlaylistId || '',
        videoGoogleDriveFolderId: updatedCourse.videoGoogleDriveFolderId || '',
        documentGoogleDriveFolderId: updatedCourse.documentGoogleDriveFolderId || '',
        courseType: updatedCourse.courseType || 'VIDEO',
        visibility: updatedCourse.visibility || 'GLOBAL',
        targetAudience: updatedCourse.targetAudience || 'BOTH',
        targetCollegeIds: updatedCourse.targetCollegeIds || []
      });
      setVisibility(updatedCourse.visibility || 'GLOBAL');
      setTargetAudience(updatedCourse.targetAudience || 'BOTH');
      setBannerPreview(updatedCourse.bannerImageUrl ? `http://localhost:8080${updatedCourse.bannerImageUrl}` : null);
      setThumbnailPreview(updatedCourse.thumbnailUrl ? `http://localhost:8080${updatedCourse.thumbnailUrl}` : null);
      setBannerFile(null);
      setThumbnailFile(null);
      setDocumentFiles([]);
      setCourseDocuments(updatedCourse.courseDocuments || []);
      
      if (dataChanged && course.isPublished) {
        showSuccess('Course updated successfully! The course has been unpublished. Please review and publish it again.');
      } else if (dataChanged) {
        showSuccess('Course updated successfully!');
      } else {
        showInfo('No changes were made to the course.');
      }
      
      // Navigate to appropriate dashboard based on user role
      if (user.role === 'ADMIN') {
        navigate('/admin-dashboard');
      } else if (user.role === 'TEACHER') {
        navigate('/teacher-dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      showError('Error updating course: ' + error.message);
    }
  };

  const openAddModuleDialog = () => {
    setModuleFormData({
      title: '',
      description: '',
      type: 'VIDEO',
      youtubeVideoId: '',
      resourceUrl: '',
      content: ''
    });
    setModuleDialog({ open: true, module: null, isEdit: false });
  };

  const openEditModuleDialog = (module) => {
    setModuleFormData({
      title: module.title,
      description: module.description || '',
      type: module.type,
      youtubeVideoId: module.youtubeVideoId || '',
      resourceUrl: module.resourceUrl || '',
      content: module.content || ''
    });
    setModuleDialog({ open: true, module, isEdit: true });
  };

  const handleModuleChange = (e) => {
    const { name, value } = e.target;
    setModuleFormData({ ...moduleFormData, [name]: value });
  };

  const handleSaveModule = async () => {
    try {
      if (moduleDialog.isEdit) {
        // Update existing module
        await courseAPI.updateModule(id, moduleDialog.module.id, moduleFormData);
        showSuccess('Module updated successfully!');
      } else {
        // Add new module
        await courseAPI.addModule(id, moduleFormData);
        showSuccess('Module added successfully!');
      }
      
      // Unpublish if it was published
      if (course.isPublished) {
        await courseAPI.updateCourse(id, { isPublished: false });
        showInfo('Note: The course has been unpublished due to module changes. Please review and publish again.');
      }
      
      setModuleDialog({ open: false, module: null, isEdit: false });
      loadCourse();
    } catch (error) {
      showError('Failed to save module: ' + error.message);
    }
  };

  const handleDeleteModule = async (moduleId) => {
    if (!window.confirm('Are you sure you want to delete this module?')) {
      return;
    }
    try {
      await courseAPI.deleteModule(id, moduleId);
      
      // Unpublish if it was published
      if (course.isPublished) {
        await courseAPI.updateCourse(id, { isPublished: false });
        showSuccess('Module deleted successfully! The course has been unpublished. Please review and publish again.');
      } else {
        showSuccess('Module deleted successfully!');
      }
      
      loadCourse();
    } catch (error) {
      showError('Failed to delete module: ' + error.message);
    }
  };

  const allowCollegeOnly = user.role === 'ADMIN' || user.teacherType === 'COLLEGE_FACULTY';

  if (loading) {
    return (
      <Box sx={{ 
        minHeight: '100vh', 
        background: darkMode 
          ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
          : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
      }}>
        <Typography sx={{ color: darkMode ? '#fff' : 'inherit' }}>Loading course...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      background: darkMode 
        ? 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)' 
        : 'linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%)',
      py: 6
    }}>
    <Container maxWidth="lg" sx={{ mt: 2, mb: 6 }}>
      <Paper sx={{ p: 5, backgroundColor: darkMode ? '#1e1e2f' : '#fff', borderRadius: 4 }}>
        <Typography variant="h4" gutterBottom sx={{ color: darkMode ? '#fff' : 'inherit', fontWeight: 700, mb: 3 }}>Edit Course</Typography>
        
        {/* Publish Status Banner */}
        <Box sx={{ 
          p: 2, 
          mb: 3, 
          borderRadius: 2, 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          background: course?.isPublished 
            ? 'linear-gradient(135deg, #4caf50 0%, #45a049 100%)' 
            : 'linear-gradient(135deg, #ff9800 0%, #f57c00 100%)',
          color: 'white'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {course?.isPublished ? <Publish /> : <Unpublished />}
            <Typography variant="h6">
              {course?.isPublished ? '✅ Published - Students can see this course' : '📝 Draft - Course is not visible to students'}
            </Typography>
          </Box>
          <Button 
            variant="contained" 
            onClick={handlePublishToggle}
            sx={{ 
              bgcolor: 'white', 
              color: course?.isPublished ? '#f57c00' : '#4caf50',
              fontWeight: 'bold',
              '&:hover': { 
                bgcolor: '#f5f5f5',
              }
            }}
            startIcon={course?.isPublished ? <Unpublished /> : <Publish />}
          >
            {course?.isPublished ? 'Unpublish' : 'Publish Course'}
          </Button>
        </Box>
        
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
          <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)}>
            <Tab label="Course Details" icon={<VideoLibrary />} iconPosition="start" />
            <Tab label="Modules & Materials" icon={<Description />} iconPosition="start" />
          </Tabs>
        </Box>

        {tabValue === 0 && (
          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="Course Title"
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
              rows={4}
              required
            />
            
            <TextField
              fullWidth
              label="Category"
              name="category"
              value={formData.category}
              onChange={handleChange}
              margin="normal"
              required
            />

            <Box sx={{ my: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                📸 Course Thumbnail (Shows on course cards)
              </Typography>
              <input
                accept="image/*"
                style={{ display: 'none' }}
                id="edit-thumbnail-upload"
                type="file"
                onChange={handleThumbnailChange}
              />
              <label htmlFor="edit-thumbnail-upload">
                <Button 
                  variant="outlined" 
                  component="span"
                  fullWidth
                  sx={{
                    py: 1.5,
                    borderRadius: 2,
                    borderWidth: 2,
                    textTransform: 'none',
                    fontWeight: 600,
                    '&:hover': {
                      borderWidth: 2
                    }
                  }}
                >
                  {thumbnailPreview ? 'Change Thumbnail' : 'Upload Thumbnail'}
                </Button>
              </label>
              {thumbnailPreview && (
                <Box sx={{ mt: 2, borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
                  <img 
                    src={thumbnailPreview} 
                    alt="Thumbnail preview" 
                    style={{ width: '100%', height: 'auto', maxHeight: 200, objectFit: 'cover' }}
                  />
                </Box>
              )}
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
                Recommended: 400x300px (4:3 ratio). Max size: 5MB
              </Typography>
            </Box>

            <Box sx={{ my: 3 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 2 }}>
                🎬 Course Banner (Shows inside course detail page)
              </Typography>
              <input
                accept="image/*"
                style={{ display: 'none' }}
                id="edit-banner-upload"
                type="file"
                onChange={handleBannerChange}
              />
              <label htmlFor="edit-banner-upload">
                <Button 
                  variant="outlined" 
                  component="span"
                  fullWidth
                  sx={{
                    py: 1.5,
                    borderRadius: 2,
                    borderWidth: 2,
                    textTransform: 'none',
                    fontWeight: 600,
                    '&:hover': {
                      borderWidth: 2
                    }
                  }}
                >
                  {bannerPreview ? 'Change Banner' : 'Upload Banner'}
                </Button>
              </label>
              {bannerPreview && (
                <Box sx={{ mt: 2, borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}>
                  <img 
                    src={bannerPreview} 
                    alt="Banner preview" 
                    style={{ width: '100%', height: 'auto', maxHeight: 150, objectFit: 'cover' }}
                  />
                </Box>
              )}
              <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
                Recommended: 1200x300px (YouTube-style banner). Any size will auto-fit. Max: 5MB
              </Typography>
            </Box>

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

            {visibility === 'COLLEGE_ONLY' && (
              <Box mt={2}>
                {allowCollegeOnly ? (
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
                    helperText={user.role === 'ADMIN' ? 'Select one or more colleges' : 'Locked to course\'s original college'}
                    disabled={user.role !== 'ADMIN'}
                  />
                ) : (
                  <Alert severity="info" sx={{ mt: 1 }}>
                    Course college: {selectedColleges.length > 0 ? selectedColleges[0]?.name || 'Loading...' : 'No college assigned'}
                    <br />
                    <Typography variant="caption">This course is locked to its original college and cannot be edited.</Typography>
                  </Alert>
                )}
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
                label="YouTube Playlist ID (optional)"
                name="youtubePlaylistId"
                value={formData.youtubePlaylistId}
                onChange={handleChange}
                margin="normal"
                helperText="Change YouTube playlist to update video modules"
              />
            )}

            {/* Google Drive for Videos - Show for VIDEO and MIXED types */}
            {(formData.courseType === 'VIDEO' || formData.courseType === 'MIXED') && (
              <TextField
                fullWidth
                label="Google Drive Folder ID for Videos (optional)"
                name="videoGoogleDriveFolderId"
                value={formData.videoGoogleDriveFolderId}
                onChange={handleChange}
                margin="normal"
                helperText="Google Drive folder containing video files"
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
                helperText="Google Drive folder containing document files"
              />
            )}

            {/* Document Upload Section */}
            {(formData.courseType === 'DOCUMENT' || formData.courseType === 'MIXED') && (
              <Box sx={{ mt: 3, mb: 2 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
                  📄 Course Documents
                </Typography>
                
                {/* Existing Documents */}
                {courseDocuments.length > 0 && (
                  <Box sx={{ mb: 2, border: '1px solid #e0e0e0', borderRadius: 2, overflow: 'hidden' }}>
                    <Typography variant="caption" sx={{ p: 1, display: 'block', bgcolor: '#f5f7fa', fontWeight: 600 }}>
                      Uploaded Documents
                    </Typography>
                    <List dense>
                      {courseDocuments.map((doc) => (
                        <ListItem 
                          key={doc.id}
                          sx={{ borderBottom: '1px solid #f0f0f0' }}
                        >
                          <InsertDriveFile sx={{ mr: 2, color: '#667eea' }} />
                          <ListItemText 
                            primary={doc.title}
                            secondary={`${formatFileSize(doc.fileSizeBytes)} • Uploaded ${new Date(doc.uploadedAt).toLocaleDateString()}`}
                            primaryTypographyProps={{ fontSize: '0.9rem' }}
                            secondaryTypographyProps={{ fontSize: '0.75rem' }}
                          />
                          <ListItemSecondaryAction>
                            <Chip 
                              label={doc.fileType.toUpperCase()} 
                              size="small" 
                              sx={{ mr: 1, fontSize: '0.7rem' }}
                            />
                            <IconButton 
                              edge="end" 
                              onClick={() => deleteExistingDocument(doc.id)}
                              size="small"
                              sx={{ color: '#f5576c' }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </ListItemSecondaryAction>
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}

                {/* New Documents Upload */}
                <input
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt"
                  style={{ display: 'none' }}
                  id="document-upload-edit"
                  type="file"
                  multiple
                  onChange={handleDocumentChange}
                />
                <label htmlFor="document-upload-edit">
                  <Button 
                    variant="outlined" 
                    component="span"
                    startIcon={<UploadFile />}
                    fullWidth
                    sx={{ mb: 1 }}
                  >
                    Add More Documents
                  </Button>
                </label>

                {documentFiles.length > 0 && (
                  <Box sx={{ mt: 2, border: '1px solid #e0e0e0', borderRadius: 2, overflow: 'hidden' }}>
                    <Typography variant="caption" sx={{ p: 1, display: 'block', bgcolor: '#fff3cd', fontWeight: 600 }}>
                      New Documents (Will be uploaded on save)
                    </Typography>
                    <List dense>
                      {documentFiles.map((file, index) => (
                        <ListItem 
                          key={index}
                          sx={{ borderBottom: index < documentFiles.length - 1 ? '1px solid #f0f0f0' : 'none' }}
                        >
                          <InsertDriveFile sx={{ mr: 2, color: '#667eea' }} />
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
                              onClick={() => removeNewDocument(index)}
                              size="small"
                              sx={{ color: '#f5576c' }}
                            >
                              <Delete fontSize="small" />
                            </IconButton>
                          </ListItemSecondaryAction>
                        </ListItem>
                      ))}
                    </List>
                  </Box>
                )}
                
                <Typography variant="caption" color="textSecondary" sx={{ display: 'block', mt: 1 }}>
                  Supported: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT (Max 50MB each)
                </Typography>
              </Box>
            )}
            
            <Box mt={3} display="flex" gap={2}>
              <Button type="submit" variant="contained" size="large" fullWidth>
                Update Course Details
              </Button>
              <Button 
                variant="outlined" 
                size="large" 
                onClick={() => navigate(`/courses/${id}/quizzes`)}
                sx={{
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  color: 'white',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #764ba2 0%, #667eea 100%)',
                  }
                }}
              >
                📝 Manage Quizzes
              </Button>
              <Button variant="outlined" size="large" onClick={() => navigate(`/courses/${id}`)}>
                Cancel
              </Button>
            </Box>
          </form>
        )}

        {tabValue === 1 && (
          <Box>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
              <Typography variant="h5">Course Modules & Study Materials</Typography>
              <Button variant="contained" startIcon={<Add />} onClick={openAddModuleDialog}>
                Add Module
              </Button>
            </Box>

            {course.modules && course.modules.length === 0 && (
              <Alert severity="info">No modules added yet. Click "Add Module" to create one.</Alert>
            )}

            <List>
              {course.modules && course.modules.map((module, index) => (
                <ListItem
                  key={module.id}
                  sx={{ border: '1px solid #ddd', borderRadius: 1, mb: 2, p: 2 }}
                  secondaryAction={
                    <Stack direction="row" spacing={1}>
                      <IconButton onClick={() => openEditModuleDialog(module)} color="primary">
                        <Edit />
                      </IconButton>
                      <IconButton onClick={() => handleDeleteModule(module.id)} color="error">
                        <Delete />
                      </IconButton>
                    </Stack>
                  }
                >
                  <ListItemText
                    primary={
                      <Box display="flex" alignItems="center" gap={1}>
                        <Typography variant="h6">
                          Module {index + 1}: {module.title}
                        </Typography>
                        <Chip 
                          label={module.type} 
                          size="small" 
                          color={module.type === 'VIDEO' ? 'primary' : 'secondary'}
                        />
                      </Box>
                    }
                    secondary={
                      <Box mt={1}>
                        <Typography variant="body2" color="textSecondary">
                          {module.description}
                        </Typography>
                        {module.youtubeVideoId && (
                          <Typography variant="caption" display="block" mt={1}>
                            📹 Video ID: {module.youtubeVideoId}
                          </Typography>
                        )}
                        {module.resourceUrl && (
                          <Typography variant="caption" display="block">
                            📄 Resource: {module.resourceUrl}
                          </Typography>
                        )}
                        {module.durationMinutes > 0 && (
                          <Typography variant="caption" display="block">
                            ⏱️ Duration: {module.durationMinutes} minutes
                          </Typography>
                        )}
                        {module.quizzes && module.quizzes.length > 0 && (
                          <Typography variant="caption" display="block">
                            📝 Quiz: {module.quizzes.length} questions
                          </Typography>
                        )}
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        )}
      </Paper>

      {/* Add/Edit Module Dialog */}
      <Dialog open={moduleDialog.open} onClose={() => setModuleDialog({ open: false, module: null, isEdit: false })} maxWidth="md" fullWidth>
        <DialogTitle>{moduleDialog.isEdit ? 'Edit Module' : 'Add New Module'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Module Title"
              name="title"
              value={moduleFormData.title}
              onChange={handleModuleChange}
              required
            />
            
            <TextField
              fullWidth
              label="Description"
              name="description"
              value={moduleFormData.description}
              onChange={handleModuleChange}
              multiline
              rows={3}
            />

            <FormControl fullWidth>
              <InputLabel>Module Type</InputLabel>
              <Select
                name="type"
                value={moduleFormData.type}
                label="Module Type"
                onChange={handleModuleChange}
              >
                <MenuItem value="VIDEO">Video</MenuItem>
                <MenuItem value="DOCUMENT">Document</MenuItem>
                <MenuItem value="TEXT">Text/Article</MenuItem>
              </Select>
            </FormControl>

            {moduleFormData.type === 'VIDEO' && (
              <TextField
                fullWidth
                label="YouTube Video ID"
                name="youtubeVideoId"
                value={moduleFormData.youtubeVideoId}
                onChange={handleModuleChange}
                helperText="Enter the YouTube video ID (e.g., dQw4w9WgXcQ)"
              />
            )}

            {moduleFormData.type === 'DOCUMENT' && (
              <TextField
                fullWidth
                label="Document/Resource URL"
                name="resourceUrl"
                value={moduleFormData.resourceUrl}
                onChange={handleModuleChange}
                helperText="Enter Google Drive link, PDF URL, or any document link"
              />
            )}

            {moduleFormData.type === 'TEXT' && (
              <TextField
                fullWidth
                label="Content"
                name="content"
                value={moduleFormData.content}
                onChange={handleModuleChange}
                multiline
                rows={6}
                helperText="Enter the text content for this module"
              />
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setModuleDialog({ open: false, module: null, isEdit: false })}>
            Cancel
          </Button>
          <Button onClick={handleSaveModule} variant="contained" color="primary">
            {moduleDialog.isEdit ? 'Update Module' : 'Add Module'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
    </Box>
  );
};

export default EditCourse;
