
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import authService from "../services/authService";

import {
  setAccessToken,
  clearAccessToken,
} from "../services/api";

const AuthContext = createContext(null);

// Share session restoration between simultaneous calls.
let sessionRestorePromise = null;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore an existing session.
  const restoreSession = useCallback(async () => {
    if (sessionRestorePromise) {
      return sessionRestorePromise;
    }

    sessionRestorePromise = (async () => {
      try {
        const refreshResponse = await authService.refresh();

        if (!refreshResponse.accessToken) {
          throw new Error("Access token missing");
        }

        setAccessToken(refreshResponse.accessToken);

        const meResponse = await authService.getMe();

        if (!meResponse.user) {
          throw new Error("User information missing");
        }

        setUser(meResponse.user);

        return meResponse.user;
      } catch (error) {
        clearAccessToken();
        setUser(null);

        return null;
      } finally {
        setLoading(false);
      }
    })();

    try {
      return await sessionRestorePromise;
    } finally {
      sessionRestorePromise = null;
    }
  }, []);

  // Restore session on application startup.
  useEffect(() => {
    restoreSession();

    const handleSessionExpired = () => {
      clearAccessToken();
      setUser(null);
      setLoading(false);
    };

    window.addEventListener(
      "auth:session-expired",
      handleSessionExpired
    );

    return () => {
      window.removeEventListener(
        "auth:session-expired",
        handleSessionExpired
      );
    };
  }, [restoreSession]);

  // Login user.
  const login = async (credentials) => {
    const response = await authService.login(credentials);

    if (!response.accessToken || !response.user) {
      throw new Error("Invalid login response from server");
    }

    setAccessToken(response.accessToken);
    setUser(response.user);

    return response.user;
  };

  // Logout user.
  const logout = async () => {
    // Clear local authentication immediately.
    clearAccessToken();
    setUser(null);

    try {
      await authService.logout();
    } catch (error) {
      console.error("Logout request failed:", error);
    }
  };

  const value = {
    user,
    loading,
    isAuthenticated: Boolean(user),
    login,
    logout,
    restoreSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom authentication hook.
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside an AuthProvider"
    );
  }

  return context;
};
