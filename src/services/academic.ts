// src/services/academic.ts
import axiosClient from "./axiosClient";

export const getClasses = async (): Promise<any[]> => {
  const res = await axiosClient.get("/academic/classes");
  return res.data || [];
};

export const getAttendance = async (month?: string, classCode?: string) => {
  const params: any = {};
  if (month) params.month = month;
  if (classCode) params.classCode = classCode;
  const res = await axiosClient.get("/academic/attendance", { params });
  return res.data || [];
};

export const getCurrentUser = async (username?: string) => {
  const params: any = {};
  if (username) params.username = username;
  const res = await axiosClient.get("/academic/current-user", { params });
  return res.data;
};

// --- compatibility aliases (so other modules can import either name) ---
export const fetchClasses = getClasses;
export const fetchAttendance = getAttendance;
export const fetchCurrentUser = getCurrentUser;

export default {
  getClasses,
  getAttendance,
  getCurrentUser,
  fetchClasses,
  fetchAttendance,
  fetchCurrentUser,
};
