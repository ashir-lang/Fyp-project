import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';

import AdminDashboard from './pages/admin/AdminDashboard';
import Departments from './pages/admin/Departments';
import Teachers from './pages/admin/Teachers';
import Subjects from './pages/admin/Subjects';
import Classes from './pages/admin/Classes';
import Rooms from './pages/admin/Rooms';
import SemestersAndSlots from './pages/admin/SemestersAndSlots';
import TimetableGenerator from './pages/admin/TimetableGenerator';
import Profile from './pages/admin/Profile';

import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherTimetable from './pages/teacher/TeacherTimetable';
import SlotExchange from './pages/teacher/SlotExchange';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Frontpage: Teacher Login Only */}
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />

          {/* Dedicated Admin Login */}
          <Route path="/admin/login" element={<AdminLogin />} />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin']}>
                <Layout><AdminDashboard /></Layout>
              </ProtectedRoute>
            }
          />
          <Route path="/admin/departments" element={<ProtectedRoute allowedRoles={['admin']}><Layout><Departments /></Layout></ProtectedRoute>} />
          <Route path="/admin/teachers" element={<ProtectedRoute allowedRoles={['admin']}><Layout><Teachers /></Layout></ProtectedRoute>} />
          <Route path="/admin/subjects" element={<ProtectedRoute allowedRoles={['admin']}><Layout><Subjects /></Layout></ProtectedRoute>} />
          <Route path="/admin/classes" element={<ProtectedRoute allowedRoles={['admin']}><Layout><Classes /></Layout></ProtectedRoute>} />
          <Route path="/admin/rooms" element={<ProtectedRoute allowedRoles={['admin']}><Layout><Rooms /></Layout></ProtectedRoute>} />
          <Route path="/admin/semesters" element={<ProtectedRoute allowedRoles={['admin']}><Layout><SemestersAndSlots /></Layout></ProtectedRoute>} />
          <Route path="/admin/timetable" element={<ProtectedRoute allowedRoles={['admin']}><Layout><TimetableGenerator /></Layout></ProtectedRoute>} />
          <Route path="/admin/profile" element={<ProtectedRoute allowedRoles={['admin']}><Layout><Profile /></Layout></ProtectedRoute>} />

          {/* Teacher Protected Routes */}
          <Route
            path="/teacher"
            element={
              <ProtectedRoute allowedRoles={['teacher']}>
                <Layout><TeacherDashboard /></Layout>
              </ProtectedRoute>
            }
          />
          <Route path="/teacher/timetable" element={<ProtectedRoute allowedRoles={['teacher']}><Layout><TeacherTimetable /></Layout></ProtectedRoute>} />
          <Route path="/teacher/exchanges" element={<ProtectedRoute allowedRoles={['teacher']}><Layout><SlotExchange /></Layout></ProtectedRoute>} />
          <Route path="/teacher/profile" element={<ProtectedRoute allowedRoles={['teacher']}><Layout><Profile /></Layout></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
