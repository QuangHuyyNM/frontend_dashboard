// src/services/authStorage.ts
import { setAuthToken } from "./axiosClient";

const USER_KEY = "me";

/**
 * Lưu user vào localStorage (kèm token nếu có)
 */
export function setStoredUser(user: any | null) {
  if (user) {
    try {
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      if (user?.accessToken) {
        setAuthToken(user.accessToken);
      }
    } catch (e) {
      console.warn("Không thể lưu user vào localStorage", e);
    }
  } else {
    localStorage.removeItem(USER_KEY);
    setAuthToken(null);
  }
}

/**
 * Lấy user từ localStorage
 */
export function getStoredUser(): any | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.warn("User lưu trong localStorage không hợp lệ", e);
    return null;
  }
}

/**
 * Xóa auth hoàn toàn
 */
export function clearAuth() {
  setAuthToken(null);
  setStoredUser(null);
}
