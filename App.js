import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';
import { CssBaseline } from '@mui/material';
import { AuthProvider } from './context/AuthContext';
import { ThemeModeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import { ToastProvider } from './context/ToastContext';
import PrivateRoute from './components/PrivateRoute';
import GlobalChatbot from './components/GlobalChatbot';
import ThemeToggleButton from './components/ThemeToggleButton';
import Toast from './components/Toast';
import Navbar from './components/Navbar';


import Login from './pages/Login';
import Register from './pages/Register';
import HomePage from './pages/HomePage';
import Dashboard from './pages/Dashboard';
import CourseList from './pages/CourseList';
import CourseDetail from './pages/CourseDetail';
import CoursePlayer from './pages/CoursePlayer';
import CourseProgress from './pages/CourseProgress';
import TeacherDashboard from './pages/TeacherDashboard';
import AdminDashboard from './pages/AdminDashboard';
import CreateCourse from './pages/CreateCourse';
import CreateExam from './pages/CreateExam';
import EditCourse from './pages/EditCourse';
import EditExam from './pages/EditExam';
import ExamList from './pages/ExamList';
import ExamDetail from './pages/ExamDetail';
import ExamSubmissions from './pages/ExamSubmissions';
import TakeExam from './pages/TakeExam';
import PaymentPage from './pages/PaymentPage';
import Certificates from './pages/Certificates';
import Profile from './pages/Profile';
import Wishlist from './pages/Wishlist';
import Leaderboard from './pages/Leaderboard';

import QuizManagement from './pages/QuizManagement';
import Meetings from './pages/Meetings';
import MeetingRoom from './pages/MeetingRoom';
import StudentMonitoring from './pages/StudentMonitoring';

const GOOGLE_CLIENT_ID = "865239080276-r5civfooa2qb36gsqml7skf4l65hbf10.apps.googleusercontent.com";

function App() {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthProvider>
        <ThemeModeProvider>
          <NotificationProvider>
            <ToastProvider>
              <CssBaseline />
              <Router>
                <Navbar />
                <ThemeToggleButton />
                <GlobalChatbot />

                <Toast />
                <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route path="/dashboard" element={
                  <PrivateRoute>
                    <Dashboard />
                  </PrivateRoute>
                } />

                <Route path="/leaderboard" element={
                  <PrivateRoute>
                    <Leaderboard />
                  </PrivateRoute>
                } />

                <Route path="/courses" element={
                  <PrivateRoute>
                    <CourseList />
                  </PrivateRoute>
                } />

                <Route path="/courses/:id" element={
                  <PrivateRoute>
                    <CourseDetail />
                  </PrivateRoute>
                } />

                <Route path="/courses/:id/play" element={
                  <PrivateRoute>
                    <CoursePlayer />
                  </PrivateRoute>
                } />

                <Route path="/courses/:id/progress" element={
                  <PrivateRoute>
                    <CourseProgress />
                  </PrivateRoute>
                } />

                <Route path="/teacher/dashboard" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <TeacherDashboard />
                  </PrivateRoute>
                } />

                <Route path="/teacher/courses/create" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <CreateCourse />
                  </PrivateRoute>
                } />

                <Route path="/courses/:id/edit" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <EditCourse />
                  </PrivateRoute>
                } />

                <Route path="/courses/:courseId/quizzes" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <QuizManagement />
                  </PrivateRoute>
                } />

                <Route path="/courses/:courseId/students" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <StudentMonitoring />
                  </PrivateRoute>
                } />

                <Route path="/teacher/exams/create" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <CreateExam />
                  </PrivateRoute>
                } />

                <Route path="/exams/:id/edit" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <EditExam />
                  </PrivateRoute>
                } />

                <Route path="/exams/:examId/submissions" element={
                  <PrivateRoute roles={['TEACHER', 'ADMIN']}>
                    <ExamSubmissions />
                  </PrivateRoute>
                } />

                <Route path="/admin/dashboard" element={
                  <PrivateRoute roles={['ADMIN']}>
                    <AdminDashboard />
                  </PrivateRoute>
                } />

                <Route path="/exams" element={
                  <PrivateRoute>
                    <ExamList />
                  </PrivateRoute>
                } />

                <Route path="/exams/:id" element={
                  <PrivateRoute>
                    <ExamDetail />
                  </PrivateRoute>
                } />

                <Route path="/take-exam/:examId/:submissionId" element={
                  <PrivateRoute roles={['STUDENT']}>
                    <TakeExam />
                  </PrivateRoute>
                } />

                <Route path="/payment/:examId" element={
                  <PrivateRoute>
                    <PaymentPage />
                  </PrivateRoute>
                } />

                <Route path="/certificates" element={
                  <PrivateRoute>
                    <Certificates />
                  </PrivateRoute>
                } />

                <Route path="/profile" element={
                  <PrivateRoute>
                    <Profile />
                  </PrivateRoute>
                } />

                <Route path="/wishlist" element={
                  <PrivateRoute>
                    <Wishlist />
                  </PrivateRoute>
                } />



                <Route path="/meetings" element={
                  <PrivateRoute>
                    <Meetings />
                  </PrivateRoute>
                } />

                <Route path="/meeting/:roomName" element={
                  <PrivateRoute>
                    <MeetingRoom />
                  </PrivateRoute>
                } />

                {/* Public landing page - default route */}
                <Route path="/" element={<HomePage />} />

                {/* Catch all - redirect to home */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </Router>
            </ToastProvider>
          </NotificationProvider>
        </ThemeModeProvider>
      </AuthProvider>
    </GoogleOAuthProvider>
  );
}

export default App;
