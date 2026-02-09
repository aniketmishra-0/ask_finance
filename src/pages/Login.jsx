import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../App';
import { Wallet, Eye, EyeOff, LogIn } from 'lucide-react';

const Login = () => {
  const [email, setEmail] = useState('admin@company.com');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-card">
          <div className="login-header">
            <div className="login-logo">
              <div className="login-logo-icon">
                <Wallet size={32} />
              </div>
              <h1>ASK Finance</h1>
              <p>Finance Management</p>
            </div>
            <h2>Welcome Back!</h2>
            <p>Sign in to manage your finances</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            {error && (
              <div className="login-error">
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="password-input-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="loading-spinner" style={{ width: 20, height: 20 }}></div>
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn size={20} />
                  Sign In
                </>
              )}
            </button>
          </form>

          <div className="login-footer">
            <p>Demo Credentials:</p>
            <code>admin@company.com / admin123</code>
          </div>
        </div>

        <div className="login-features">
          <h3>Manage Your Business Finance</h3>
          <ul>
            <li>📊 Track expenses across multiple centers</li>
            <li>💰 Multi-payment mode support</li>
            <li>📄 Document management with Google Drive</li>
            <li>📈 Center-wise comparison & analytics</li>
            <li>🔍 Complete audit trail</li>
          </ul>
        </div>
      </div>

      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
        }
        
        .login-container {
          display: flex;
          gap: 48px;
          align-items: center;
          max-width: 1000px;
          width: 100%;
        }
        
        .login-card {
          flex: 1;
          background: var(--bg-card);
          backdrop-filter: blur(20px);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-xl);
          padding: 40px;
          max-width: 440px;
        }
        
        .login-header {
          text-align: center;
          margin-bottom: 32px;
        }
        
        .login-logo {
          margin-bottom: 24px;
        }
        
        .login-logo-icon {
          width: 64px;
          height: 64px;
          background: var(--accent-gradient);
          border-radius: var(--radius-lg);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          margin: 0 auto 16px;
          box-shadow: var(--shadow-glow);
        }
        
        .login-logo h1 {
          font-size: 1.75rem;
          margin-bottom: 4px;
        }
        
        .login-logo p {
          color: var(--text-muted);
          font-size: 0.9rem;
        }
        
        .login-header h2 {
          font-size: 1.5rem;
          margin-bottom: 8px;
        }
        
        .login-header > p {
          color: var(--text-secondary);
        }
        
        .login-form {
          margin-bottom: 24px;
        }
        
        .login-error {
          background: var(--danger-bg);
          color: var(--danger);
          padding: 12px 16px;
          border-radius: var(--radius-md);
          margin-bottom: 20px;
          font-size: 0.9rem;
        }
        
        .password-input-wrapper {
          position: relative;
        }
        
        .password-input-wrapper .form-input {
          padding-right: 48px;
        }
        
        .password-toggle {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          color: var(--text-muted);
          cursor: pointer;
          padding: 4px;
        }
        
        .password-toggle:hover {
          color: var(--text-primary);
        }
        
        .login-footer {
          text-align: center;
          padding-top: 20px;
          border-top: 1px solid var(--border-color);
        }
        
        .login-footer p {
          font-size: 0.85rem;
          color: var(--text-muted);
          margin-bottom: 8px;
        }
        
        .login-footer code {
          background: var(--bg-tertiary);
          padding: 8px 16px;
          border-radius: var(--radius-sm);
          font-size: 0.85rem;
          color: var(--accent-primary);
        }
        
        .login-features {
          flex: 1;
          max-width: 400px;
        }
        
        .login-features h3 {
          font-size: 1.5rem;
          margin-bottom: 24px;
          background: var(--accent-gradient);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .login-features ul {
          list-style: none;
        }
        
        .login-features li {
          padding: 12px 0;
          color: var(--text-secondary);
          font-size: 1rem;
          border-bottom: 1px solid var(--border-light);
        }
        
        .login-features li:last-child {
          border-bottom: none;
        }
        
        @media (max-width: 768px) {
          .login-container {
            flex-direction: column;
          }
          
          .login-features {
            display: none;
          }
          
          .login-card {
            padding: 32px 24px;
          }
        }
      `}</style>
    </div>
  );
};

export default Login;
