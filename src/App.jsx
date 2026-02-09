import { useState, createContext, useContext, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { authApi } from './services/dataService';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './components/common/Toast';
import { ConfirmProvider } from './components/common/ConfirmDialog';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Centers from './pages/Centers';
import Vendors from './pages/Vendors';
import Landlords from './pages/Landlords';
import Staff from './pages/Staff';
import Bills from './pages/Bills';
import Payments from './pages/Payments';
import Documents from './pages/Documents';
import Comparison from './pages/Comparison';
import AuditTrail from './pages/AuditTrail';
import Settings from './pages/Settings';
import AdminSettings from './pages/AdminSettings';
import CalendarView from './pages/CalendarView';
import Budget from './pages/Budget';
import CenterDashboard from './pages/CenterDashboard';

// Components
import Layout from './components/common/Layout';

// Auth Context
const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const currentUser = authApi.getCurrentUser();
    setUser(currentUser);
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const user = authApi.login(email, password);
    setUser(user);
    return user;
  };

  const logout = () => {
    authApi.logout();
    setUser(null);
  };

  const value = {
    user,
    login,
    logout,
    isAuthenticated: !!user
  };

  if (loading) {
    return (
      <div className="loading-overlay">
        <div className="loading-spinner"></div>
        <p className="loading-text">Loading...</p>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Layout>{children}</Layout>;
};

// Main App Component
function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ConfirmProvider>
          <BrowserRouter>
            <AuthProvider>
              <Routes>
                <Route path="/login" element={<Login />} />

                <Route path="/" element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                } />

                <Route path="/centers" element={
                  <ProtectedRoute>
                    <Centers />
                  </ProtectedRoute>
                } />

                <Route path="/center/:centerId" element={
                  <ProtectedRoute>
                    <CenterDashboard />
                  </ProtectedRoute>
                } />

                <Route path="/vendors" element={
                  <ProtectedRoute>
                    <Vendors />
                  </ProtectedRoute>
                } />

                <Route path="/landlords" element={
                  <ProtectedRoute>
                    <Landlords />
                  </ProtectedRoute>
                } />

                <Route path="/staff" element={
                  <ProtectedRoute>
                    <Staff />
                  </ProtectedRoute>
                } />

                <Route path="/bills" element={
                  <ProtectedRoute>
                    <Bills />
                  </ProtectedRoute>
                } />

                <Route path="/payments" element={
                  <ProtectedRoute>
                    <Payments />
                  </ProtectedRoute>
                } />



                <Route path="/documents" element={
                  <ProtectedRoute>
                    <Documents />
                  </ProtectedRoute>
                } />

                <Route path="/comparison" element={
                  <ProtectedRoute>
                    <Comparison />
                  </ProtectedRoute>
                } />

                <Route path="/audit" element={
                  <ProtectedRoute>
                    <AuditTrail />
                  </ProtectedRoute>
                } />

                <Route path="/settings" element={
                  <ProtectedRoute>
                    <Settings />
                  </ProtectedRoute>
                } />

                <Route path="/admin-settings" element={
                  <ProtectedRoute>
                    <AdminSettings />
                  </ProtectedRoute>
                } />

                <Route path="/calendar" element={
                  <ProtectedRoute>
                    <CalendarView />
                  </ProtectedRoute>
                } />

                <Route path="/budget" element={
                  <ProtectedRoute>
                    <Budget />
                  </ProtectedRoute>
                } />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AuthProvider>
          </BrowserRouter>
        </ConfirmProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
