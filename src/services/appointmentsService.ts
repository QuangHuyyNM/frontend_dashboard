// src/services/appointmentsService.ts
import axiosClient from "./axiosClient";

export interface AppointmentPayload {
  lead_id?: string | null;
  assigned_to?: string | null;
  date: string; // yyyy-MM-dd
  time: string; // HH:mm
  type?: "call" | "meeting";
  location?: string | null;
  notes?: string | null;
  status?: "pending" | "completed" | "cancelled";
}

export interface Appointment {
  id: string;
  lead_id?: string | null;
  assigned_to?: string | null;
  date: string;
  time: string;
  type: "call" | "meeting";
  location?: string | null;
  notes?: string | null;
  status: "pending" | "completed" | "cancelled";
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
  lead_name?: string;
  lead_phone?: string;
  lead_source?: string;
}

const appointmentsService = {
  fetchAppointments: async (params?: any): Promise<{ rows: Appointment[]; total: number }> => {
    try {
      const res = await axiosClient.get("/admissions/appointments", { params });
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Lỗi khi tải lịch hẹn";
      throw new Error(msg);
    }
  },
  getAppointment: async (id: string): Promise<Appointment> => {
    try {
      const res = await axiosClient.get(`/admissions/appointments/${id}`);
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Lỗi khi lấy chi tiết";
      throw new Error(msg);
    }
  },
  createAppointment: async (payload: AppointmentPayload) => {
    try {
      const res = await axiosClient.post("/admissions/appointments", payload);
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Tạo lịch hẹn thất bại";
      throw new Error(msg);
    }
  },
  updateAppointment: async (id: string, payload: Partial<AppointmentPayload>) => {
    try {
      const res = await axiosClient.put(`/admissions/appointments/${id}`, payload);
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Cập nhật lịch hẹn thất bại";
      throw new Error(msg);
    }
  },
  updateStatus: async (id: string, status: "pending" | "completed" | "cancelled") => {
    try {
      const res = await axiosClient.post(`/admissions/appointments/${id}/status`, { status });
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Cập nhật trạng thái thất bại";
      throw new Error(msg);
    }
  },
  deleteAppointment: async (id: string) => {
    try {
      const res = await axiosClient.delete(`/admissions/appointments/${id}`);
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Xóa lịch hẹn thất bại";
      throw new Error(msg);
    }
  }
};

export default appointmentsService;
