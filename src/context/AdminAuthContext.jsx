import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi, clearAdminSession, TOKEN_KEY, REFRESH_KEY, USER_KEY } from '../services/api';

const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({ children }) => {
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (token && savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        if (parsed?.roles?.includes('ROLE_ADMIN')) {
          setAdminUser(parsed);
        } else {
          clearAdminSession();
        }
      } catch (e) {
        clearAdminSession();
      }
    }
    setLoading(false);

    const handleExpired = () => setAdminUser(null);
    window.addEventListener('admin-auth-expired', handleExpired);
    return () => window.removeEventListener('admin-auth-expired', handleExpired);
  }, []);

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    if (res.data && res.data.accessToken) {
      const user = res.data.user || {};
      if (!user.roles?.includes('ROLE_ADMIN')) {
        throw new Error('Tài khoản này không có quyền Quản Trị Viên (ROLE_ADMIN)');
      }
      localStorage.setItem(TOKEN_KEY, res.data.accessToken);
      if (res.data.refreshToken) {
        localStorage.setItem(REFRESH_KEY, res.data.refreshToken);
      }
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      setAdminUser(user);
      return user;
    }
    throw new Error('Dữ liệu phản hồi không hợp lệ');
  };

  const logout = () => {
    clearAdminSession();
    setAdminUser(null);
  };

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        isAdminLoggedIn: !!adminUser,
        loading,
        login,
        logout,
      }}>
      {children}
    </AdminAuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  }
  return ctx;
};
