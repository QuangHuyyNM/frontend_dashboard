import axiosClient from "./axiosClient";
import { ClassInfo } from "../types";

const classService = {
  // Lấy tất cả lớp
  getClasses: async (params?: {
    teacherId?: string;
    taId?: string;
  }): Promise<ClassInfo[]> => {
    const res = await axiosClient.get("/classes", { params });
    console.log("API getClasses response:", res.data); // Debug
    return res.data;
  },

  // Lấy chi tiết 1 lớp
  getClassById: async (id: string): Promise<ClassInfo> => {
    const res = await axiosClient.get(`/classes/${id}`);
    console.log("API getClassById response for id", id, ":", res.data); // Debug
    return res.data;
  },

  // Tạo lớp mới (chỉ HR/Admin)
  createClass: async (cls: ClassInfo): Promise<ClassInfo> => {
    const res = await axiosClient.post("/classes", cls);
    return res.data;
  },

  // Cập nhật lớp
  updateClass: async (
    id: string,
    cls: Partial<ClassInfo>
  ): Promise<ClassInfo> => {
    const res = await axiosClient.put(`/classes/${id}`, cls);
    return res.data;
  },
};

export default classService;
