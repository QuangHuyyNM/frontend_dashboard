// src/App.tsx
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import LoginPage from './pages/LoginPage';

import RTEDashboard from './pages/RTEDashboard';
import { User } from './types';
import './App.css'; // Global styles từ code gốc

function App() {
  // Khởi tạo user từ localStorage (nếu có) để giữ trạng thái khi reload trang
  const [loggedInUser, setLoggedInUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem('user') || localStorage.getItem('rte_user') || localStorage.getItem('accessToken') && localStorage.getItem('user');
      if (!raw) return null;
      // raw có thể đã là json string → parse
      if (raw.startsWith?.('{') || raw.startsWith?.('[')) {
        return JSON.parse(raw);
      }
      // nếu key là 'rte_user' thì raw là json
      try {
        return JSON.parse(raw);
      } catch {
        return null;
      }
    } catch {
      return null;
    }
  });

  // Khi LoginPage gọi onLogin, cập nhật state + localStorage (LoginPage của bạn đã lưu roi)
  const handleLogin = (user: User) => {
    setLoggedInUser(user);
    try {
      localStorage.setItem('user', JSON.stringify(user));
    } catch {}
  };

  const handleLogout = () => {
    setLoggedInUser(null);
    try {
      localStorage.removeItem('user');
      localStorage.removeItem('rte_user');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('rte_token');
    } catch {}
    // optional: redirect to /login bằng thay đổi window.location
    // window.location.href = '/login';
  };

  useEffect(() => {
    // nếu có user trong storage nhưng state null (ví dụ reload)
    if (!loggedInUser) {
      try {
        const raw = localStorage.getItem('user') || localStorage.getItem('rte_user');
        if (raw) setLoggedInUser(JSON.parse(raw));
      } catch (e) {
        // ignore
      }
    }
  }, [loggedInUser]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Đăng nhập */}
        <Route
          path="/login"
          element={
            loggedInUser ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <LoginPage onLogin={handleLogin} />
            )
          }
        />

        {/* Dashboard */}
        <Route
          path="/dashboard/*"
          element={
            loggedInUser ? (
              <RTEDashboard loggedInUser={loggedInUser} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        {/* Redirect mặc định — nếu đã login chuyển đến /dashboard */}
        <Route
          path="*"
          element={loggedInUser ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />}
        />
      </Routes>
      <Toaster
        position="top-right"
        reverseOrder={false}
        gutter={8}
        containerClassName=""
        containerStyle={{}}
        toastOptions={{
          // Common
          className: 'border-0 shadow-lg',
          style: {
            background: '#fff',
            color: '#374151',
            fontSize: '14px',
          },
          // Success
          success: {
            style: {
              background: '#10B981',
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#10B981',
            },
          },
          // Error
          error: {
            style: {
              background: '#EF4444',
              color: '#fff',
            },
            iconTheme: {
              primary: '#fff',
              secondary: '#EF4444',
            },
          },
          // Loading
          loading: {
            style: {
              background: '#3B82F6',
              color: '#fff',
            },
          },
        }}
      />
    </BrowserRouter>
  );
}

export default App;