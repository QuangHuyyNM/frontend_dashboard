// src/services/paymentsService.ts
import axiosClient from "./axiosClient";

export interface PaymentPayload {
  amount: number;
  method?: "BANK" | "CASH" | "OTHER";
  reference?: string | null;
  note?: string | null;
  created_by?: string | null;
  paid_at?: string | null; // optional ISO string or datetime
}

const paymentsService = {
  recordPayment: async (invoiceId: string, payload: PaymentPayload) => {
    try {
      // call invoice-scoped endpoint (server now implements it)
      const res = await axiosClient.post(`/finance/invoices/${invoiceId}/payments`, payload);
      return res.data;
    } catch (err:any) {
      const msg = err?.response?.data?.message || err?.message || "Ghi nhận thanh toán thất bại";
      throw new Error(msg);
    }
  },
  fetchPayments: async (params?: any) => {
    try {
      const res = await axiosClient.get("/finance/payments", { params });
      return res.data;
    } catch (err:any) {
      const msg = err?.response?.data?.message || err?.message || "Lỗi khi tải payments";
      throw new Error(msg);
    }
  }
};

export default paymentsService;
