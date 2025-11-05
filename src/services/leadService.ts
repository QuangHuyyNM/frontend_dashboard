// src/services/leadService.ts
import axiosClient from "./axiosClient";
import { Lead } from "../types";

export interface FetchLeadsParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  assigned_to?: string;
  sort?: string; // e.g. last_contacted:desc
}

const leadService = {
  // fetch with pagination and filters
  async fetchLeads(params: FetchLeadsParams = {}): Promise<{ rows: Lead[]; total: number }> {
    try {
      const response = await axiosClient.get("/leads", { params });
      return response.data;
    } catch (err: any) {
      // normalize message
      const msg = err?.response?.data?.message || err?.message || "Lỗi khi tải leads";
      // Re-throw to let UI handle specifics (403 etc.)
      throw new Error(msg);
    }
  },

  async createLead(lead: Partial<Lead>): Promise<any> {
    try {
      const res = await axiosClient.post("/leads", lead);
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Tạo lead thất bại";
      throw new Error(msg);
    }
  },

  async updateLead(id: string, data: Partial<Lead>): Promise<any> {
    try {
      const res = await axiosClient.put(`/leads/${id}`, data);
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Cập nhật lead thất bại";
      throw new Error(msg);
    }
  },

  async deleteLead(id: string): Promise<any> {
    try {
      const res = await axiosClient.delete(`/leads/${id}`);
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Xóa lead thất bại";
      throw new Error(msg);
    }
  },

  // backward-compat
  async getLeads(): Promise<Lead[]> {
    try {
      const res = await axiosClient.get("/leads");
      if (res.data && Array.isArray(res.data)) return res.data;
      if (res.data && Array.isArray(res.data.rows)) return res.data.rows;
      return [];
    } catch (err: any) {
      console.error("getLeads error", err);
      return [];
    }
  }
};

export default leadService;
