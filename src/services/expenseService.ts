// src/services/expenseService.ts
import axiosClient from "./axiosClient";

export type Expense = {
  id: string;
  category: string;
  description?: string;
  amount: number;
  occurred_at: string;
  created_by?: string;
  created_at?: string;
};

const expenseService = {
  fetchExpenses: async (params?: Record<string, any>) => {
    try {
      const res = await axiosClient.get("/finance/expenses", { params });
      return res.data.rows || res.data || [];
    } catch (err: any) {
      throw err;
    }
  },

  addExpense: async (payload: {
    category: string;
    description?: string;
    amount: number;
    occurred_at: string;
    created_by?: string;
  }) => {
    try {
      // Format occurred_at to 'yyyy-MM-dd' if needed
      if (payload.occurred_at) {
        const d = new Date(payload.occurred_at);
        if (!isNaN(d.getTime())) {
          payload.occurred_at = d.toISOString().slice(0, 10);
        }
      }
      const res = await axiosClient.post("/finance/expenses", payload);
      return res.data.expense;
    } catch (err: any) {
      throw err;
    }
  },

  updateExpense: async (
    id: string,
    payload: {
      category?: string;
      description?: string;
      amount?: number;
      occurred_at?: string;
    }
  ) => {
    try {
      // Format occurred_at to 'yyyy-MM-dd' if provided
      if (payload.occurred_at) {
        const d = new Date(payload.occurred_at);
        if (!isNaN(d.getTime())) {
          payload.occurred_at = d.toISOString().slice(0, 10);
        }
      }
      const res = await axiosClient.put(`/finance/expenses/${id}`, payload);
      return res.data.expense;
    } catch (err: any) {
      throw err;
    }
  },

  deleteExpense: async (id: string) => {
    try {
      await axiosClient.delete(`/finance/expenses/${id}`);
    } catch (err: any) {
      throw err;
    }
  },
};

export default expenseService;
