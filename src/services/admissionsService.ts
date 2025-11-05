// src/services/admissionsService.ts
import api from './axiosClient';

export interface Voucher {
  id: string;
  code: string;
  description: string;
  discount_type: 'PERCENTAGE' | 'FIXED';
  discount_value: number;
  min_purchase: number;
  max_uses: number;
  used_count: number;
  valid_from: string;
  valid_to: string;
  applicable_courses: string[] | null;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
  created_by: string | null;
  created_by_name?: string;
  course_count?: number;
}

export interface CreateVoucherPayload {
  code: string;
  description: string;
  discount_type: 'PERCENTAGE' | 'FIXED';
  discount_value: number;
  min_purchase?: number;
  max_uses?: number;
  valid_from: string;
  valid_to: string;
  applicable_courses?: string[];
}

export const admissionsService = {
  // GET Vouchers
  getVouchers: async (params: { search?: string; status?: string; page?: number; limit?: number } = {}) => {
    const response = await api.get('/admissions/offers', { params });
    return response.data;
  },

  // POST Create Voucher
  createVoucher: async (payload: CreateVoucherPayload) => {
    const response = await api.post('/admissions/offers', payload);
    return response.data;
  },

  // PUT Update Voucher
  updateVoucher: async (id: string, payload: Partial<CreateVoucherPayload>) => {
    const response = await api.put(`/admissions/offers/${id}`, payload);
    return response.data;
  },

  // DELETE Voucher
  deleteVoucher: async (id: string) => {
    const response = await api.delete(`/admissions/offers/${id}`);
    return response.data;
  }
};