// src/services/financeService.ts
import axiosClient from "./axiosClient";
import { FinanceOverview, Invoice, Payslip, Payment, Expense } from "../types";

/**
 * Types
 */
export type InvoiceCreatePayload = Omit<
  Invoice,
  | "id"
  | "invoice_number"
  | "paid_amount"
  | "status"
  | "created_at"
  | "student_name"
> & {
  notes?: string;
  course_id?: string;
  // Optional voucher code can be passed when creating invoice
  voucher_code?: string;
};

export type PaymentCreatePayload = {
  invoice_id: string;
  amount: number;
  method: "CASH" | "BANK" | "OTHER";
  paid_at?: string;
  reference?: string;
  note?: string;
};

/**
 * Small helper to normalize axios errors into Error with useful message
 */
function normalizeAxiosError(err: any): Error {
  if (!err) return new Error("Unknown error");
  // Axios network or CORS error: err.message often 'Network Error'
  if (err.isAxiosError && !err.response) {
    return new Error(err.message || "Network Error when contacting API");
  }
  // If response present try to extract message
  const msg =
    err?.response?.data?.message ||
    err?.response?.data?.error ||
    err?.message ||
    "API request failed";
  return new Error(msg);
}

/**
 * Finance service - wrapper around axiosClient
 */
const financeService = {
  // Health check (optional) - simple GET to /health or / (if available)
  async healthCheck(): Promise<{ ok: boolean; message?: string }> {
    try {
      // try common endpoints; backend might have /health or root
      try {
        await axiosClient.get("/health");
        return { ok: true };
      } catch (e) {
        // fallthrough and try root
      }
      await axiosClient.get("/");
      return { ok: true };
    } catch (err: any) {
      return { ok: false, message: err?.message || "unreachable" };
    }
  },

  // Overview
  async fetchFinanceOverview(month?: string): Promise<FinanceOverview> {
    try {
      const res = await axiosClient.get("/finance/overview", { params: { month } });
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  // Invoices
  async fetchInvoices(params?: any): Promise<{ rows: Invoice[]; total: number; page?: number; limit?: number }> {
    try {
      const res = await axiosClient.get("/finance/invoices", { params });
      // backend returns { rows, total, page, limit }
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  async getInvoiceDetails(invoiceId: string): Promise<{ invoice: Invoice; payments: Payment[] } | (Invoice & { payments: Payment[] })> {
    try {
      const res = await axiosClient.get(`/finance/invoices/${invoiceId}`);
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  async createInvoice(payload: InvoiceCreatePayload): Promise<Invoice> {
    try {
      const res = await axiosClient.post("/finance/invoices", payload);
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  async updateInvoice(id: string, payload: Partial<InvoiceCreatePayload>): Promise<Invoice> {
    try {
      const res = await axiosClient.put(`/finance/invoices/${id}`, payload);
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  async deleteInvoice(id: string): Promise<void> {
    try {
      await axiosClient.delete(`/finance/invoices/${id}`);
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  /**
   * Apply voucher to existing invoice
   * Expect backend route: POST /finance/invoices/:id/apply-voucher
   * Body: { code: string }
   * Response: updated invoice or { invoice, message }
   */
  async applyVoucherToInvoice(invoiceId: string, code: string): Promise<any> {
    try {
      const res = await axiosClient.post(`/finance/invoices/${invoiceId}/apply-voucher`, { code });
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  // Payments
  async createPayment(payload: PaymentCreatePayload): Promise<Payment & { invoice?: Invoice; payments?: Payment[] }> {
    try {
      const res = await axiosClient.post("/finance/payments", payload);
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  async fetchPayments(params?: any): Promise<{ rows: Payment[] }> {
    try {
      const res = await axiosClient.get("/finance/payments", { params });
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  // Expenses
  async fetchExpenses(params?: any): Promise<{ rows: Expense[] }> {
    try {
      const res = await axiosClient.get("/finance/expenses", { params });
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },

  // Payslips
  async fetchPayslips(params?: any): Promise<{ rows: Payslip[] }> {
    try {
      const res = await axiosClient.get("/finance/payslips", { params });
      return res.data;
    } catch (err: any) {
      throw normalizeAxiosError(err);
    }
  },
};

export default financeService;
