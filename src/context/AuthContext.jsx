import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { authApi, managementApi } from '../services/api.js';
import {
  getPortalFromPath,
  getActiveToken,
  setActiveToken,
  removeActiveToken,
} from '../utils/portalAuth.js';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const location = useLocation();
  const activePortal = getPortalFromPath(location.pathname);

  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getActiveToken(activePortal) || null);
  const [loading, setLoading] = useState(true);
  const [isImpersonating, setIsImpersonating] = useState(() => !!sessionStorage.getItem('sls_impersonator_token'));
  const [phonePromptOpen, setPhonePromptOpen] = useState(false);

  // Sync token when switching between portals (superadmin, admin, client, customer)
  useEffect(() => {
    const portalToken = getActiveToken(activePortal) || null;
    if (portalToken !== token) {
      setLoading(true);
      setToken(portalToken);
      if (!portalToken) {
        setUser(null);
        setLoading(false);
      }
    }
  }, [activePortal]);

  // Load user data on mount / portal switch if token exists
  useEffect(() => {
    let cancelled = false;
    const fetchUser = async () => {
      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const response = await authApi.getMe();
        if (!cancelled && response.success) {
          setUser(response.user);
        }
      } catch (error) {
        console.error('Auth verification error:', error.message);
        // Only clear saved login token if the server explicitly rejects it (401/403).
        // Keep token on network blips, server restarts, or temporary 5xx errors.
        if (error?.status === 401 || error?.status === 403) {
          removeActiveToken(activePortal);
          if (!cancelled) {
            setToken(null);
            setUser(null);
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchUser();
    return () => {
      cancelled = true;
    };
  }, [token, activePortal]);

  // Login handler
  const login = async (email, password, portalOverride) => {
    const targetPortal = portalOverride || activePortal;
    try {
      const res = await authApi.login({ email, password });
      if (res.success) {
        setActiveToken(res.token, targetPortal);
        setToken(res.token);
        setUser(res.user);
        toast.success(`Welcome back, ${res.user.name}!`);
        return { success: true, user: res.user };
      }
    } catch (error) {
      toast.error(error.message || 'Login failed');
      return { success: false, message: error.message };
    }
  };

  // Google OAuth Login handler (Customer portal)
  const loginWithGoogle = async (googleData) => {
    try {
      const res = await authApi.googleLogin(googleData);
      if (res.success) {
        setActiveToken(res.token, 'customer');
        setToken(res.token);
        setUser(res.user);
        toast.success(`Welcome, ${res.user.name}! ✨`);
        if (res.needsPhoneVerification && res.user?.role === 'customer') {
          setPhonePromptOpen(true);
        }
        return {
          success: true,
          user: res.user,
          needsPhoneVerification: Boolean(res.needsPhoneVerification),
        };
      }
      return { success: false, message: res.message };
    } catch (error) {
      toast.error(error.message || 'Google login failed');
      return { success: false, message: error.message };
    }
  };

  // Mobile OTP Request handler
  const sendMobileOtp = async (phone) => {
    try {
      const res = await authApi.sendMobileOtp({ phone });
      if (res.success) {
        toast.success(res.message || 'OTP sent to your WhatsApp!', { icon: '📱' });
        return { success: true, phone: res.phone, cooldownSeconds: res.cooldownSeconds || 60 };
      }
      return { success: false, message: res.message };
    } catch (error) {
      toast.error(error.message || 'Failed to send OTP');
      return { success: false, message: error.message };
    }
  };

  // Mobile OTP Login handler
  const loginWithMobileOtp = async (phone, otp) => {
    try {
      const res = await authApi.verifyMobileOtp({ phone, otp });
      if (res.success) {
        setActiveToken(res.token, activePortal);
        setToken(res.token);
        setUser(res.user);
        toast.success(`Welcome back, ${res.user.name}! ✨`);
        return { success: true, user: res.user };
      }
      return { success: false, message: res.message };
    } catch (error) {
      toast.error(error.message || 'OTP verification failed');
      return { success: false, message: error.message };
    }
  };

  // Register handler
  const register = async (userData) => {
    try {
      const res = await authApi.register(userData);
      if (res.success) {
        setActiveToken(res.token, 'customer');
        setToken(res.token);
        setUser(res.user);
        toast.success(`Welcome to Subh Lagan Sarees, ${res.user.name}!`);
        return { success: true };
      }
    } catch (error) {
      toast.error(error.message || 'Registration failed');
      return { success: false, message: error.message };
    }
  };

  // Logout handler (clears only the current portal session)
  const logout = () => {
    removeActiveToken(activePortal);
    sessionStorage.removeItem('sls_impersonator_token');
    sessionStorage.removeItem('sls_impersonator_role');
    setIsImpersonating(false);
    setToken(null);
    setUser(null);
    toast.success('Logged out successfully');
  };

  // Direct login / impersonation to admin or client account (opens cleanly in new tab via portal-isolated token)
  const impersonateAsClient = async (targetId) => {
    try {
      const res = await managementApi.impersonateUser(targetId);
      if (res.success && res.token) {
        const targetRole = res.user?.role;
        const targetPortal = targetRole === 'admin' ? 'admin' : 'client';
        const targetPath = targetRole === 'admin' ? '/admin-portal' : '/admin';

        setActiveToken(res.token, targetPortal);
        toast.success(`Opening ${res.user.storeName || res.user.name} in new tab...`);
        return { success: true, user: res.user, targetPath };
      }
      return { success: false, message: res.message || 'Direct login failed' };
    } catch (error) {
      toast.error(error.message || 'Direct login failed');
      return { success: false, message: error.message };
    }
  };

  // Return to SuperAdmin / Admin portal
  const stopImpersonation = async () => {
    try {
      const savedToken = sessionStorage.getItem('sls_impersonator_token');
      const savedRole = sessionStorage.getItem('sls_impersonator_role') || 'superadmin';
      const returnPortal = savedRole === 'superadmin' ? 'superadmin' : 'admin';

      if (savedToken) {
        sessionStorage.removeItem('sls_impersonator_token');
        sessionStorage.removeItem('sls_impersonator_role');
        removeActiveToken('client');
        setActiveToken(savedToken, returnPortal);
        setToken(savedToken);
        setIsImpersonating(false);

        const returnPath = savedRole === 'superadmin' ? '/superadmin' : '/admin-portal';
        toast.success(`Returned to ${savedRole === 'superadmin' ? 'SuperAdmin' : 'Admin'} Portal`);
        return { success: true, returnPath };
      }
      return { success: false };
    } catch (error) {
      toast.error(error.message || 'Error restoring session');
      return { success: false };
    }
  };

  // Update profile
  const updateProfile = (updatedUserData) => {
    setUser((prev) => ({ ...prev, ...updatedUserData }));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        isImpersonating,
        phonePromptOpen,
        setPhonePromptOpen,
        login,
        loginWithGoogle,
        sendMobileOtp,
        loginWithMobileOtp,
        register,
        logout,
        impersonateAsClient,
        stopImpersonation,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

