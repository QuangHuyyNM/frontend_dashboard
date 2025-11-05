// src/main.tsx (GHI ĐÈ HOÀN CHỈNH)
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Áp dụng theme từ localStorage khi app khởi động
const savedTheme = localStorage.getItem('app:theme') || 'system';
const rootElement = document.documentElement;

if (savedTheme === 'dark') {
  rootElement.classList.add('dark');
} else if (savedTheme === 'light') {
  rootElement.classList.remove('dark');
} else {
  // system: theo prefers-color-scheme của thiết bị
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    rootElement.classList.add('dark');
  } else {
    rootElement.classList.remove('dark');
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)