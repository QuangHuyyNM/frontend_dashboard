// src/services/studentService.ts
import axiosClient from "./axiosClient";
import { Student } from "../types";

const studentService = {
  // Lấy danh sách học viên
  async getStudents(): Promise<Student[]> {
    const res = await axiosClient.get("/api/students");
    return res.data;
  },

  // Lấy học viên theo lớp
  async getStudentsByClass(classCode: string): Promise<Student[]> {
    const res = await axiosClient.get(`/api/students/class/${classCode}`);
    return res.data;
  },

  // Thêm học viên mới
  async createStudent(student: Omit<Student, "id">): Promise<Student> {
    const res = await axiosClient.post("/api/students", student);
    return res.data;
  },

  // Cập nhật học viên
  async updateStudent(id: string, data: Partial<Student>): Promise<Student> {
    const res = await axiosClient.put(`/api/students/${id}`, data);
    return res.data;
  },

  // Xóa học viên
  async deleteStudent(id: string): Promise<void> {
    await axiosClient.delete(`/api/students/${id}`);
  },
};

export default studentService;
