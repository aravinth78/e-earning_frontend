import axios from 'axios';

const API_BASE_URL = `http://${window.location.hostname}:8080/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');

    // Skip adding auth header for auth endpoints (login, register)
    const isAuthEndpoint = config.url?.includes('/auth/');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    } else if (!isAuthEndpoint) {
      // If no token and not an auth endpoint, cancel the request silently
      // This prevents 403 errors during logout
      const isOnLoginPage = window.location.pathname.includes('/login');
      if (isOnLoginPage) {
        // Cancel the request by returning a rejected promise that won't show error
        const cancelError = new axios.Cancel('Request cancelled - user logged out');
        return Promise.reject(cancelError);
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle authentication errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // If request was cancelled (e.g., during logout), silently ignore
    if (axios.isCancel(error)) {
      return new Promise(() => { }); // Return pending promise to prevent error propagation
    }

    // Network errors (backend unreachable / still starting up) — pass through to caller's catch
    if (!error.response) {
      return Promise.reject(error);
    }

    // Handle 401 Unauthorized - token expired or invalid (403 is just forbidden, keep them logged in)
    if (error.response?.status === 401) {
      // Check if we're already logging out or on login page
      const token = localStorage.getItem('token');
      const isOnLoginPage = window.location.pathname.includes('/login');

      if (!token || isOnLoginPage) {
        // Silently reject without logging - user is logging out or already logged out
        return new Promise(() => { }); // Return a pending promise to prevent error propagation
      }

      console.log('🔐 Session expired or unauthorized - clearing auth data');
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      // Only redirect if not already on login page
      if (!isOnLoginPage) {
        window.location.href = '/login';
      }

      return new Promise(() => { }); // Return pending promise to prevent error propagation
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (userData) => api.post('/auth/register', userData),
  googleLogin: (googleData) => api.post('/auth/google', googleData),
};

export const userAPI = {
  getUserById: (id) => api.get(`/users/${id}`),
  updateUser: (id, userData) => api.put(`/users/${id}`, userData),
  deleteUser: (id) => api.delete(`/users/${id}`),
  getAllUsers: () => api.get('/users'),
};

export const courseAPI = {
  getAllCourses: () => api.get('/courses'),
  getPublishedCourses: () => api.get('/courses/published'),
  getAvailableCourses: (userId) => api.get(`/courses/available`, { params: { userId } }),
  getCourseById: (id) => api.get(`/courses/${id}`),
  getCoursesByCreator: (creatorId) => api.get(`/courses/creator/${creatorId}`),
  createCourse: (courseData) => api.post('/courses', courseData),
  updateCourse: (id, courseData) => api.put(`/courses/${id}`, courseData),
  deleteCourse: (id) => api.delete(`/courses/${id}`),
  publishCourse: (id) => api.post(`/courses/${id}/publish`),
  addModule: (courseId, moduleData) => api.post(`/courses/${courseId}/modules`, moduleData),
  updateModule: (courseId, moduleId, moduleData) => api.put(`/courses/${courseId}/modules/${moduleId}`, moduleData),
  deleteModule: (courseId, moduleId) => api.delete(`/courses/${courseId}/modules/${moduleId}`),
  inviteStudents: (courseId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post(`/courses/${courseId}/invite-students`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadBanner: (courseId, formData) => {
    return api.post(`/courses/${courseId}/upload-banner`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadThumbnail: (courseId, formData) => {
    return api.post(`/courses/${courseId}/upload-thumbnail`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  uploadDocument: (courseId, formData) => {
    return api.post(`/courses/${courseId}/upload-document`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  getCourseDocuments: (courseId) => api.get(`/courses/${courseId}/documents`),
  deleteDocument: (courseId, documentId) => api.delete(`/courses/${courseId}/documents/${documentId}`),
  searchCourses: (query) => api.get(`/courses/search?query=${query}`),
  searchCoursesForUser: (query, userId) => api.get(`/courses/search/user?query=${query}&userId=${userId}`),

  // Quiz Management
  addQuizToModule: (courseId, moduleId, quizData) => api.post(`/courses/${courseId}/modules/${moduleId}/quizzes`, quizData),
  updateQuiz: (courseId, moduleId, quizId, quizData) => api.put(`/courses/${courseId}/modules/${moduleId}/quizzes/${quizId}`, quizData),
  deleteQuiz: (courseId, moduleId, quizId) => api.delete(`/courses/${courseId}/modules/${moduleId}/quizzes/${quizId}`),
  getModuleQuizzes: (courseId, moduleId) => api.get(`/courses/${courseId}/modules/${moduleId}/quizzes`),
  generateQuizzes: (courseId, moduleId) => api.post(`/courses/${courseId}/modules/${moduleId}/quizzes/generate`),
};

export const enrollmentAPI = {
  enrollStudent: (userId, courseId) => api.post('/enrollments', { userId, courseId }),
  getUserEnrollments: (userId) => api.get(`/enrollments/user/${userId}`),
  getCourseEnrollments: (courseId) => api.get(`/enrollments/course/${courseId}`),
  getCourseEnrollmentsDetailed: (courseId) => api.get(`/enrollments/course/${courseId}/detailed`),
  getEnrollment: (userId, courseId) => api.get(`/enrollments?userId=${userId}&courseId=${courseId}`),
  updateProgress: (progressData) => api.post('/enrollments/progress', progressData),
  submitSkillTest: (testData) => api.post('/enrollments/skill-test', testData),
  unenrollStudent: (userId, courseId) => api.delete(`/enrollments/unenroll?userId=${userId}&courseId=${courseId}`),
};

export const examAPI = {
  getAllExams: () => api.get('/exams'),
  getExamById: (id) => api.get(`/exams/${id}`),
  getExamForStudent: (id) => api.get(`/exams/${id}/student`),
  getExamsByCourse: (courseId) => api.get(`/exams/course/${courseId}`),
  getExamsForStudent: (studentId) => api.get(`/exams/student/${studentId}`),
  getExamsByCreator: (creatorId) => api.get(`/exams/creator/${creatorId}`),
  createExam: (examData) => api.post('/exams', examData),
  updateExam: (id, examData) => api.put(`/exams/${id}`, examData),
  deleteExam: (id) => api.delete(`/exams/${id}`),
  publishExam: (id) => api.post(`/exams/${id}/publish`),
  scheduleExam: (id, scheduleData) => api.post(`/exams/${id}/schedule`, scheduleData),
};

export const paymentAPI = {
  createPaymentOrder: (userId, examId, couponCode) =>
    api.post('/payments/create-order', { userId, examId, couponCode }),
  verifyPayment: (paymentData) => api.post('/payments/verify', paymentData),
  getUserPayments: (userId) => api.get(`/payments/user/${userId}`),
  getAllPayments: () => api.get('/payments/all'),
};


export const certificateAPI = {
  getUserCertificates: (userId) => api.get(`/certificates/user/${userId}`),
  getCourseCertificates: (courseId) => api.get(`/certificates/course/${courseId}`),
  verifyCertificate: (verificationCode) => api.get(`/certificates/verify/${verificationCode}`),
  downloadCertificate: (fileName) => api.get(`/certificates/download/${fileName}`, { responseType: 'blob' }),
  revokeCertificate: (certificateId) => api.delete(`/certificates/${certificateId}`),
  generateCertificate: (userId, courseId) => api.post('/certificates/generate', { userId, courseId }),
};

export const discussionAPI = {
  createDiscussion: (discussionData) => api.post('/discussions', discussionData),
  getCourseDiscussions: (courseId) => api.get(`/discussions/course/${courseId}`),
  getModuleDiscussions: (courseId, moduleId) => api.get(`/discussions/course/${courseId}/module/${moduleId}`),
  getDiscussionById: (id) => api.get(`/discussions/${id}`),
  addReply: (replyData) => api.post('/discussions/replies', replyData),
  getDiscussionReplies: (discussionId) => api.get(`/discussions/${discussionId}/replies`),
  likeDiscussion: (discussionId, userId) => api.post(`/discussions/${discussionId}/like?userId=${userId}`),
  likeReply: (replyId, userId) => api.post(`/discussions/replies/${replyId}/like?userId=${userId}`),
};

export const chatbotAPI = {
  chat: (message, courseContext) => api.post('/chatbot/chat', { message, courseContext }),
  getSuggestions: (query) => api.get(`/chatbot/suggestions?query=${query}`),
};

export const collegeAPI = {
  getAllColleges: () => api.get('/colleges'),
  getCollegeById: (id) => api.get(`/colleges/${id}`),
  searchColleges: (query = '') =>
    api.get('/colleges/search', { params: query ? { query } : {} }),
  saveCollege: (college) => api.post('/colleges', college),
  requestMembership: (collegeId, payload) => api.post(`/colleges/${collegeId}/memberships`, payload),
  approveMembership: (collegeId, membershipId, approverId) =>
    api.post(`/colleges/${collegeId}/memberships/${membershipId}/approve`, { approverId }),
  rejectMembership: (collegeId, membershipId, approverId, reason) =>
    api.post(`/colleges/${collegeId}/memberships/${membershipId}/reject`, { approverId, reason }),
  listMemberships: (collegeId, status, role) => {
    const params = {};
    if (status) params.status = status;
    if (role) params.role = role;
    return api.get(`/colleges/${collegeId}/memberships`, { params });
  },
  getAllPendingMemberships: (role) => {
    const params = {};
    if (role) params.role = role;
    return api.get('/colleges/memberships/pending', { params });
  },
  getUserMemberships: (userId) => api.get(`/colleges/memberships/user/${userId}`),
};

export const reviewAPI = {
  createReview: (reviewData) => api.post('/reviews', reviewData),
  updateReview: (id, reviewData) => api.put(`/reviews/${id}`, reviewData),
  deleteReview: (id) => api.delete(`/reviews/${id}`),
  getCourseReviews: (courseId) => api.get(`/reviews/course/${courseId}`),
  getUserReviews: (userId) => api.get(`/reviews/user/${userId}`),
  markHelpful: (id) => api.post(`/reviews/${id}/helpful`),
  markUnhelpful: (id) => api.post(`/reviews/${id}/unhelpful`),
  moderateReview: (id, approved, adminNote) => api.post(`/reviews/${id}/moderate`, { approved, adminNote }),
  getPendingReviews: () => api.get('/reviews/pending'),
};

export const wishlistAPI = {
  getWishlist: () => api.get('/wishlist'),
  addToWishlist: (courseId) => api.post('/wishlist/add', { courseId }),
  removeFromWishlist: (courseId) => api.post('/wishlist/remove', { courseId }),
  isInWishlist: (courseId) => api.get(`/wishlist/check/${courseId}`),
  clearWishlist: () => api.delete('/wishlist/clear'),
};

export const badgeAPI = {
  getUserBadges: () => api.get('/badges'),
  getUserBadgesByUserId: (userId) => api.get(`/badges/user/${userId}`),
  getBadgesByType: (badgeType) => api.get(`/badges/type/${badgeType}`),
};

export const leaderboardAPI = {
  getGlobalLeaderboard: () => api.get('/leaderboard'),
};

export const assignmentAPI = {
  createAssignment: (assignmentData) => api.post('/assignments', assignmentData),
  updateAssignment: (id, assignmentData) => api.put(`/assignments/${id}`, assignmentData),
  deleteAssignment: (id) => api.delete(`/assignments/${id}`),
  getAssignment: (id) => api.get(`/assignments/${id}`),
  getAssignmentForStudent: (id) => api.get(`/assignments/${id}/student`),
  getCourseAssignments: (courseId) => api.get(`/assignments/course/${courseId}`),
  getModuleAssignments: (courseId, moduleId) => api.get(`/assignments/course/${courseId}/module/${moduleId}`),
  getTeacherAssignments: () => api.get('/assignments/teacher'),
  submitAssignment: (submissionData) => api.post('/assignments/submit', submissionData),
  uploadSubmissionFile: (formData) => api.post('/assignments/submissions/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  gradeSubmission: (id, score, feedback) => api.post(`/assignments/submissions/${id}/grade`, { score, feedback }),
  addPeerReview: (id, score, feedback) => api.post(`/assignments/submissions/${id}/peer-review`, { score, feedback }),
  getAssignmentSubmissions: (assignmentId) => api.get(`/assignments/${assignmentId}/submissions`),
  getMySubmissions: () => api.get('/assignments/my-submissions'),
  getMySubmission: (assignmentId) => api.get(`/assignments/${assignmentId}/my-submission`),
  runCode: (codeData) => api.post('/assignments/run-code', codeData),
  revokeSubmission: (id) => api.delete(`/assignments/submissions/${id}/revoke`),
};

export const liveSessionAPI = {
  createSession: (sessionData) => api.post('/live-sessions', sessionData),
  updateSession: (id, sessionData) => api.put(`/live-sessions/${id}`, sessionData),
  deleteSession: (id) => api.delete(`/live-sessions/${id}`),
  getSession: (id) => api.get(`/live-sessions/${id}`),
  getCourseSession: (courseId) => api.get(`/live-sessions/course/${courseId}`),
  getUpcomingSessions: (courseId) => api.get(`/live-sessions/course/${courseId}/upcoming`),
  getTeacherSessions: () => api.get('/live-sessions/teacher'),
  startSession: (id) => api.post(`/live-sessions/${id}/start`),
  endSession: (id, recordingUrl) => api.post(`/live-sessions/${id}/end`, { recordingUrl }),
  cancelSession: (id) => api.post(`/live-sessions/${id}/cancel`),
  joinSession: (id) => api.post(`/live-sessions/${id}/join`),
};

export const examSubmissionAPI = {
  startExam: (examId, couponCode = null) => {
    const body = couponCode ? { couponCode } : {};
    return api.post(`/exam-submissions/start/${examId}`, body);
  },
  submitExam: (submissionId, payload) => api.post(`/exam-submissions/${submissionId}/submit`, payload),
  gradeTextAnswer: (submissionId, questionId, marks, comment) =>
    api.post(`/exam-submissions/${submissionId}/grade-text`, { questionId, marks, comment }),
  gradeAnswer: (submissionId, questionId, marks, comment) =>
    api.post(`/exam-submissions/${submissionId}/grade-answer`, { questionId, marks, comment }),
  markAsGraded: (submissionId) =>
    api.post(`/exam-submissions/${submissionId}/mark-graded`),
  publishResults: (submissionId, feedback) =>
    api.post(`/exam-submissions/${submissionId}/publish-results`, { feedback }),
  getSubmissionsByExam: (examId) => api.get(`/exam-submissions/exam/${examId}`),
  getPendingGrading: (examId) => api.get(`/exam-submissions/exam/${examId}/pending`),
  getAllSubmissions: () => api.get('/exam-submissions/all'),
  getSubmissionsByStudent: (studentId) => api.get(`/exam-submissions/student/${studentId}`),

  getSubmission: (submissionId) => api.get(`/exam-submissions/${submissionId}`),
  getMySubmission: (examId) => api.get(`/exam-submissions/my-submission/${examId}`),
  revokeSubmission: (submissionId) => api.post(`/exam-submissions/${submissionId}/revoke`),
  runCode: (data) => api.post('/exam-submissions/run-code', data),
};

export const meetingAPI = {
  createMeeting: (meetingData) => api.post('/meetings', meetingData),
  getMeetingById: (id) => api.get(`/meetings/${id}`),
  getAllMeetings: () => api.get('/meetings'),
  getUpcomingMeetings: () => api.get('/meetings/upcoming'),
  getMyMeetings: () => api.get('/meetings/my-meetings'),
  getMeetingsByOrganizer: (organizerId) => api.get(`/meetings/organizer/${organizerId}`),
  updateMeeting: (id, meetingData) => api.put(`/meetings/${id}`, meetingData),
  deleteMeeting: (id) => api.delete(`/meetings/${id}`),
};

// Public API (no authentication required)
export const publicAPI = {
  getPublicCourses: () => axios.get(`${API_BASE_URL}/public/courses`),
  getFeaturedCourses: () => axios.get(`${API_BASE_URL}/public/courses/featured`),
  getPlatformStats: () => axios.get(`${API_BASE_URL}/public/stats`),
};

export default api;
