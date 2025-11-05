// src/services/invoicesService.ts
import axiosClient from "./axiosClient";

export interface InvoicePayload {
  student_id?: string | null;
  class_code?: string | null;
  total_amount: number;
  due_date?: string | null; // yyyy-mm-dd
  notes?: string | null;
  invoice_number?: string | null;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  student_id?: string | null;
  student_name?: string | null;
  class_code?: string | null;
  total_amount: number;
  paid_amount: number;
  status: string;
  issued_date: string;
  due_date?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
}

const invoicesService = {
  fetchInvoices: async (params?: any): Promise<{ rows: Invoice[]; total: number }> => {
    try {
      const res = await axiosClient.get("/finance/invoices", { params });
      return res.data;
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || "Lỗi khi tải hóa đơn";
      throw new Error(msg);
    }
  },
  getInvoice: async (id: string) => {
    try {
      const res = await axiosClient.get(`/finance/invoices/${id}`);
      return res.data;
    } catch (err:any) {
      const msg = err?.response?.data?.message || err?.message || "Lỗi khi lấy hóa đơn";
      throw new Error(msg);
    }
  },
  createInvoice: async (payload: InvoicePayload) => {
    try {
      const res = await axiosClient.post("/finance/invoices", payload);
      return res.data;
    } catch (err:any) {
      const msg = err?.response?.data?.message || err?.message || "Tạo hóa đơn thất bại";
      throw new Error(msg);
    }
  },
  updateInvoice: async (id: string, payload: Partial<InvoicePayload>) => {
    try {
      const res = await axiosClient.put(`/finance/invoices/${id}`, payload);
      return res.data;
    } catch (err:any) {
      const msg = err?.response?.data?.message || err?.message || "Cập nhật hóa đơn thất bại";
      throw new Error(msg);
    }
  },
  sendReminder: async (id: string, body?: { reminder_type?: string; channel?: string; details?: any }) => {
    try {
      const res = await axiosClient.post(`/finance/invoices/${id}/remind`, body || {});
      return res.data;
    } catch (err:any) {
      const msg = err?.response?.data?.message || err?.message || "Gửi nhắc nhở thất bại";
      throw new Error(msg);
    }
  }
};

export default invoicesService;
