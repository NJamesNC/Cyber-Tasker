import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AuthCallback = () => {
  const { processSession } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hasProcessed = useRef(false);

  useEffect(() => {
    // Use ref to prevent double processing in StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const processAuth = async () => {
      // Extract session_id from URL fragment
      const hash = location.hash;
      const sessionIdMatch = hash.match(/session_id=([^&]+)/);
      
      if (sessionIdMatch) {
        const sessionId = sessionIdMatch[1];
        const user = await processSession(sessionId);
        
        if (user) {
          // Clear the hash and redirect to dashboard with user data
          navigate('/dashboard', { replace: true, state: { user } });
        } else {
          navigate('/', { replace: true });
        }
      } else {
        navigate('/', { replace: true });
      }
    };

    processAuth();
  }, [location, processSession, navigate]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center cyber-grid">
      <div className="text-center">
        <div className="w-16 h-16 mx-auto mb-6 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="font-heading text-xl text-primary animate-pulse tracking-wider">
          AUTHENTICATING...
        </p>
        <p className="font-mono text-sm text-muted-foreground mt-2">
          // Establishing secure connection
        </p>
      </div>
    </div>
  );
};

export default AuthCallback;
