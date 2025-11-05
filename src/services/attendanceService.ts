import axiosClient from "./axiosClient";
import { Attendance } from "../types";

const attendanceService = {
  // Lấy danh sách điểm danh theo lớp
  async getByClass(classCode: string): Promise<Attendance[]> {
    const res = await axiosClient.get(`/attendance/class/${classCode}`);
    return res.data;
  },

  // Lấy lịch sử điểm danh của 1 học viên
  async getByStudent(studentId: string): Promise<Attendance[]> {
    const res = await axiosClient.get(`/attendance/student/${studentId}`);
    return res.data;
  },

  // Điểm danh (thêm mới bản ghi)
  async markAttendance(data: {
    student_id: string;
    class_code: string;
    date: string;
    status: "Present" | "Absent" | "Late" | "Excused" | "Not Set";
  }): Promise<Attendance> {
    const res = await axiosClient.post(`/attendance`, data);
    return res.data;
  },

  // Cập nhật trạng thái điểm danh
  async updateAttendance(id: number, status: string): Promise<Attendance> {
    const res = await axiosClient.put(`/attendance/${id}`, { status });
    return res.data;
  },
};

export default attendanceService;
