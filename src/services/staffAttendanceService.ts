// src/services/staffAttendanceService.ts
import axiosClient from "./axiosClient";
import { StaffAttendance } from "../types";

const staffAttendanceService = {
  async getByEmployee(empId: string): Promise<StaffAttendance[]> {
    const res = await axiosClient.get(`/api/staff-attendance/employee/${empId}`);
    return res.data;
  },

  async markAttendance(data: {
    employeeId: string;
    classCode: string;
    date: string;
    status: "PRESENT" | "ABSENT" | "PENDING";
  }): Promise<StaffAttendance> {
    const res = await axiosClient.post("/api/staff-attendance", data);
    return res.data;
  },
};

export default staffAttendanceService;
