import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ActivateAccountPage from './pages/ActivateAccountPage';
import CreatePasswordPage from './pages/CreatePasswordPage';
import DashboardPage from './pages/DashboardPage';
import DocumentsPage from './pages/DocumentsPage';
import UploadDocumentsPage from './pages/UploadDocumentsPage';
import ManageUsers from './pages/ManageUsersPage';
import ProfilePage from './pages/ProfilePage';
import ResetPasswordPage from './pages/ResetPassword';
import AdminPage from './pages/AdminPage';
import Folders from './pages/FoldersPage';
import OrganizationDocuments from './pages/OrganizationDocuments';
import ApiKeysPage from './pages/ApiKeysPage';

export default function App() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/activate" element={<ActivateAccountPage />} />
      <Route path="/create-password" element={<CreatePasswordPage />} />
      <Route path="/reset/*" element={<ResetPasswordPage />} />

      {/* Protected routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/documents"
        element={
          <ProtectedRoute>
            <DocumentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/upload"
        element={
          <ProtectedRoute>
            <UploadDocumentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/register-users"
        element={
          <ProtectedRoute>
            <AdminPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/manage-users"
        element={
          <ProtectedRoute>
            <ManageUsers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/folders"
        element={
          <ProtectedRoute>
            <Folders />
          </ProtectedRoute>
        }
      />

      <Route 
        path="/organization-documents"
        element={
          <ProtectedRoute>
            <OrganizationDocuments />  
          </ProtectedRoute>
        }
      />
      <Route
        path="/api-keys"
        element={
          <ProtectedRoute>
            <ApiKeysPage />
          </ProtectedRoute>
        }
      />

      {/* Fallback */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}