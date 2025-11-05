// src/services/payrollService.ts
import axiosClient from "./axiosClient";

export type Payslip = {
  id: string;
  payslip_id?: string;
  employee_id?: string;
  employee_name?: string;
  employee_role?: string;
  month?: number;
  year?: number;
  teaching_sessions?: number;
  teaching_hours?: number | string;
  hourly_rate?: number | string;
  total_pay?: number | string;
  paid_amount?: number | string;
  status?: string;
  created_at?: string;
  updated_at?: string;
};

export type PayslipListResponse =
  | { rows: Payslip[]; total?: number; page?: number; limit?: number }
  | Payslip[];

/**
 * Helper to normalize response that might be:
 * - array of payslips (legacy)
 * - { rows, total } (paginated)
 */
function normalizeListResponse(resData: any): PayslipListResponse {
  if (!resData) return { rows: [] };
  if (Array.isArray(resData)) return resData;
  if (resData.rows && Array.isArray(resData.rows))
    return { rows: resData.rows, total: resData.total };
  // fallback: return as-is
  return resData;
}

const payrollService = {
  // Run payroll for month/year. opts: { force?: boolean }
  runPayroll: async (
    month: number,
    year: number,
    opts?: { force?: boolean }
  ) => {
    try {
      const res = await axiosClient.post("/payslips/run", {
        month,
        year,
        ...(opts || {}),
      });
      return res.data;
    } catch (err: any) {
      throw err;
    }
  },

  // Fetch list with optional params { month, year, page, limit, q }
  fetchPayslips: async (params?: Record<string, any>) => {
    try {
      const res = await axiosClient.get("/payslips", { params });
      return normalizeListResponse(res.data);
    } catch (err: any) {
      throw err;
    }
  },

  // Fetch single payslip detail
  fetchPayslipById: async (id: string) => {
    try {
      const res = await axiosClient.get(`/payslips/${id}`);
      return res.data;
    } catch (err: any) {
      throw err;
    }
  },

  // Mark payslip as paid (record payment)
  markPaid: async (
    id: string,
    payload: {
      amount: number;
      method?: string;
      reference?: string | null;
      note?: string | null;
      created_by?: string | null;
    }
  ) => {
    try {
      const res = await axiosClient.post(`/payslips/${id}/pay`, payload);
      return res.data;
    } catch (err: any) {
      throw err;
    }
  },

  // Recalculate single payslip
  recalcPayslip: async (id: string) => {
    try {
      const res = await axiosClient.post(`/payslips/${id}/recalculate`);
      return res.data;
    } catch (err: any) {
      throw err;
    }
  },

  // Delete payslip
  deletePayslip: async (id: string) => {
    try {
      const res = await axiosClient.delete(`/payslips/${id}`);
      return res.data;
    } catch (err: any) {
      throw err;
    }
  },

  // Download PDF (returns ArrayBuffer)
  downloadPayslipPdf: async (id: string) => {
    try {
      const res = await axiosClient.get(`/payslips/${id}/pdf`, {
        responseType: "arraybuffer",
      });
      return res.data as ArrayBuffer;
    } catch (err: any) {
      throw err;
    }
  },
};

export default payrollService;
