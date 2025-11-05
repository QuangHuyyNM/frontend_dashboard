// src/services/leaveRequestService.ts
import axiosClient from "./axiosClient";
import { LeaveRequest } from "../types";

const leaveRequestService = {
  async getByEmployee(empId: string): Promise<LeaveRequest[]> {
    const res = await axiosClient.get(`/api/leave-requests/employee/${empId}`);
    return res.data;
  },

  async createLeaveRequest(req: Omit<LeaveRequest, "id" | "status">): Promise<LeaveRequest> {
    const res = await axiosClient.post("/api/leave-requests", req);
    return res.data;
  },

  async updateLeaveRequest(id: string, data: Partial<LeaveRequest>): Promise<LeaveRequest> {
    const res = await axiosClient.put(`/api/leave-requests/${id}`, data);
    return res.data;
  },

  async approveOrReject(id: string, status: "Đã duyệt" | "Bị từ chối"): Promise<LeaveRequest> {
    const res = await axiosClient.put(`/api/leave-requests/${id}/status`, { status });
    return res.data;
  },
};

export default leaveRequestService;
