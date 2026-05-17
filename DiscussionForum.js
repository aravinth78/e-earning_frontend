import React, { useState, useEffect } from 'react';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  List,
  ListItem,
  Avatar,
  IconButton,
  Divider,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import ThumbUpIcon from '@mui/icons-material/ThumbUp';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { discussionAPI } from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { useNotification } from '../context/NotificationContext';

const DiscussionForum = ({ courseId, moduleId = null }) => {
  const { user } = useAuth();
  const { darkMode } = useThemeMode();
  const { showSuccess, showError } = useNotification();
  const [discussions, setDiscussions] = useState([]);
  const [selectedDiscussion, setSelectedDiscussion] = useState(null);
  const [replies, setReplies] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [newDiscussion, setNewDiscussion] = useState({ title: '', content: '' });
  const [newReply, setNewReply] = useState('');

  useEffect(() => {
    fetchDiscussions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, moduleId]);

  const fetchDiscussions = async () => {
    try {
      const response = moduleId
        ? await discussionAPI.getModuleDiscussions(courseId, moduleId)
        : await discussionAPI.getCourseDiscussions(courseId);
      setDiscussions(response.data);
    } catch (error) {
      console.error('Error fetching discussions:', error);
    }
  };

  const fetchReplies = async (discussionId) => {
    try {
      const response = await discussionAPI.getDiscussionReplies(discussionId);
      setReplies(response.data);
    } catch (error) {
      console.error('Error fetching replies:', error);
    }
  };

  const handleCreateDiscussion = async () => {
    try {
      await discussionAPI.createDiscussion({
        ...newDiscussion,
        courseId,
        moduleId,
        userId: user.id,
        userName: user.fullName,
      });
      showSuccess('Discussion created!');
      setDialogOpen(false);
      setNewDiscussion({ title: '', content: '' });
      fetchDiscussions();
    } catch (error) {
      showError('Error creating discussion');
    }
  };

  const handleOpenReplies = async (discussion) => {
    setSelectedDiscussion(discussion);
    await fetchReplies(discussion.id);
    setReplyDialogOpen(true);
  };

  const handleAddReply = async () => {
    try {
      await discussionAPI.addReply({
        discussionId: selectedDiscussion.id,
        content: newReply,
        userId: user.id,
        userName: user.fullName,
      });
      setNewReply('');
      await fetchReplies(selectedDiscussion.id);
      fetchDiscussions(); // Update reply count
    } catch (error) {
      showError('Error adding reply');
    }
  };

  const handleLikeDiscussion = async (discussionId) => {
    try {
      const response = await discussionAPI.likeDiscussion(discussionId, user.id);
      // Update the discussion in state with new like data
      setDiscussions(prevDiscussions => 
        prevDiscussions.map(d => 
          d.id === discussionId 
            ? { ...d, likes: response.data.likes, likedBy: response.data.likedBy }
            : d
        )
      );
    } catch (error) {
      console.error('Error liking discussion:', error);
    }
  };

  const handleLikeReply = async (replyId) => {
    try {
      const response = await discussionAPI.likeReply(replyId, user.id);
      // Update the reply in state with new like data
      setReplies(prevReplies => 
        prevReplies.map(r => 
          r.id === replyId 
            ? { ...r, likes: response.data.likes, likedBy: response.data.likedBy }
            : r
        )
      );
    } catch (error) {
      console.error('Error liking reply:', error);
    }
  };

  // Helper function to check if user has liked
  const hasUserLiked = (likedBy) => {
    return likedBy && Array.isArray(likedBy) && likedBy.includes(user?.id);
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: darkMode ? '#fff' : 'inherit' }}>Discussions</Typography>
        <Button variant="contained" onClick={() => setDialogOpen(true)}>
          Start Discussion
        </Button>
      </Box>

      <List>
        {discussions.map((discussion, index) => (
          <React.Fragment key={discussion.id}>
            <ListItem
              alignItems="flex-start"
              sx={{
                flexDirection: 'column',
                alignItems: 'stretch',
                bgcolor: darkMode ? '#2a2a3d' : 'background.paper',
                mb: 1,
                borderRadius: 1,
                cursor: 'pointer',
                '&:hover': { bgcolor: darkMode ? '#333348' : 'action.hover' },
              }}
              onClick={() => handleOpenReplies(discussion)}
            >
              <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
                <Avatar>{discussion.userName?.[0]?.toUpperCase()}</Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="subtitle1" fontWeight="bold" sx={{ color: darkMode ? '#fff' : 'inherit' }}>
                    {discussion.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: darkMode ? '#aaa' : 'text.secondary' }}>
                    by {discussion.userName} • {new Date(discussion.createdAt).toLocaleDateString()}
                  </Typography>
                  <Typography variant="body2" sx={{ mt: 1, color: darkMode ? '#ddd' : 'inherit' }}>
                    {discussion.content}
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 2, mt: 1 }}>
                    <Chip
                      icon={hasUserLiked(discussion.likedBy) ? <ThumbUpIcon /> : <ThumbUpOutlinedIcon />}
                      label={discussion.likes || 0}
                      size="small"
                      color={hasUserLiked(discussion.likedBy) ? 'primary' : 'default'}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLikeDiscussion(discussion.id);
                      }}
                      sx={{ cursor: 'pointer' }}
                    />
                    <Chip label={`${discussion.replies || 0} replies`} size="small" />
                  </Box>
                </Box>
              </Box>
            </ListItem>
            {index < discussions.length - 1 && <Divider />}
          </React.Fragment>
        ))}

        {discussions.length === 0 && (
          <Card sx={{ bgcolor: darkMode ? '#2a2a3d' : 'background.paper' }}>
            <CardContent>
              <Typography sx={{ color: darkMode ? '#aaa' : 'text.secondary' }} align="center">
                No discussions yet. Start the conversation!
              </Typography>
            </CardContent>
          </Card>
        )}
      </List>

      {/* Create Discussion Dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Start a Discussion</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="Title"
              fullWidth
              value={newDiscussion.title}
              onChange={(e) => setNewDiscussion({ ...newDiscussion, title: e.target.value })}
              required
            />
            <TextField
              label="Content"
              fullWidth
              multiline
              rows={4}
              value={newDiscussion.content}
              onChange={(e) => setNewDiscussion({ ...newDiscussion, content: e.target.value })}
              required
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleCreateDiscussion} variant="contained">
            Post
          </Button>
        </DialogActions>
      </Dialog>

      {/* Replies Dialog */}
      <Dialog
        open={replyDialogOpen}
        onClose={() => setReplyDialogOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {selectedDiscussion?.title}
          <Typography variant="body2" color="text.secondary">
            by {selectedDiscussion?.userName}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 3 }}>
            {selectedDiscussion?.content}
          </Typography>

          <Divider sx={{ my: 2 }} />

          <Typography variant="h6" gutterBottom>
            Replies ({replies.length})
          </Typography>

          <List>
            {replies.map((reply) => (
              <ListItem key={reply.id} alignItems="flex-start" sx={{ flexDirection: 'column' }}>
                <Box sx={{ display: 'flex', gap: 2, width: '100%' }}>
                  <Avatar>{reply.userName?.[0]?.toUpperCase()}</Avatar>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle2">{reply.userName}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(reply.createdAt).toLocaleString()}
                    </Typography>
                    <Typography variant="body2" sx={{ mt: 1 }}>
                      {reply.content}
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center' }}>
                      <IconButton 
                        size="small" 
                        onClick={() => handleLikeReply(reply.id)}
                        color={hasUserLiked(reply.likedBy) ? 'primary' : 'default'}
                      >
                        {hasUserLiked(reply.likedBy) ? <ThumbUpIcon fontSize="small" /> : <ThumbUpOutlinedIcon fontSize="small" />}
                      </IconButton>
                      <Typography variant="caption">{reply.likes || 0}</Typography>
                      {reply.isAcceptedAnswer && (
                        <Chip
                          icon={<CheckCircleIcon />}
                          label="Accepted Answer"
                          size="small"
                          color="success"
                        />
                      )}
                    </Box>
                  </Box>
                </Box>
                <Divider sx={{ width: '100%', mt: 2 }} />
              </ListItem>
            ))}
          </List>

          <Box sx={{ mt: 3 }}>
            <TextField
              label="Write a reply..."
              fullWidth
              multiline
              rows={3}
              value={newReply}
              onChange={(e) => setNewReply(e.target.value)}
            />
            <Button
              variant="contained"
              sx={{ mt: 1 }}
              onClick={handleAddReply}
              disabled={!newReply.trim()}
            >
              Post Reply
            </Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReplyDialogOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DiscussionForum;
