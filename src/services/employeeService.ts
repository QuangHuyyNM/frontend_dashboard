// src/services/employeeService.ts
import axiosClient from "./axiosClient"; // dùng chung axiosClient để tự động gắn Authorization

// helper: camelCase -> snake_case
function camelToSnake(obj: any) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(camelToSnake);
  const out: any = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    const snake = key.replace(/([A-Z])/g, (m) => `_${m.toLowerCase()}`);
    out[snake] = val;
  }
  return out;
}

// helper: snake_case -> camelCase (for server responses)
function snakeToCamel(obj: any) {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(snakeToCamel);
  const out: any = {};
  for (const key of Object.keys(obj)) {
    const camel = key.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
    // Chuẩn hóa status toUpperCase nếu có
    if (key === "status" && obj[key] && typeof obj[key] === "string") {
      out[camel] = obj[key].trim().toUpperCase();
    } else {
      out[camel] = obj[key];
    }
  }
  return out;
}

export type EmployeePayload = {
  id?: string;
  name: string;
  role: string;
  position?: string;
  email: string;
  phone?: string;
  startDate?: string; // camelCase
  status?: string;
  dob?: string;
  gender?: string;
  bankAccountNumber?: string;
  bankName?: string;
  profilePictureUrl?: string;
  profileFileUrl?: string;
  hourlyRate?: number;
};

/**
 * NOTE:
 * - Trước đây file này tạo axios instance riêng nên thiếu header Authorization.
 * - Bây giờ dùng axiosClient (shared) để đảm bảo token được đính kèm tự động.
 */

/**
 * getEmployees
 * trả về mảng nhân viên. Nếu backend trả pagination { data, meta } thì hàm vẫn trả res.data (nguyên)
 * và bạn có thể dùng snakeToCamel với từng trường hợp.
 */
export const getEmployees = async (): Promise<any[]> => {
  const res = await axiosClient.get("/employees");
  // server có thể trả array hoặc object
  const payload = res.data;
  // nếu là array, map convert
  if (Array.isArray(payload)) {
    return payload.map(snakeToCamel);
  }
  // nếu trả pagination { data: [...] }
  if (payload && Array.isArray(payload.data)) {
    return { ...payload, data: payload.data.map(snakeToCamel) };
  }
  // fallback: convert whole object
  return snakeToCamel(payload);
};

export const getEmployee = async (id: string): Promise<any> => {
  const res = await axiosClient.get(`/employees/${id}`);
  return snakeToCamel(res.data);
};

export const createEmployee = async (
  payload: EmployeePayload
): Promise<any> => {
  const serverPayload = camelToSnake(payload);
  const res = await axiosClient.post("/employees", serverPayload);
  let data = res.data;
  // if server returned insertId only, fetch the new row
  if (data && (data.insertId || data.insert_id)) {
    const id = data.insertId || data.insert_id;
    const fetched = await axiosClient.get(`/employees/${id}`);
    data = fetched.data;
  }
  // if returned an array or object, convert appropriately
  if (Array.isArray(data)) return data.map(snakeToCamel);
  return snakeToCamel(data);
};

export const updateEmployee = async (
  id: string,
  payload: Partial<EmployeePayload>
): Promise<any> => {
  const serverPayload = camelToSnake(payload);
  console.debug("Payload sent to API:", serverPayload);
  const res = await axiosClient.put(`/employees/${id}`, serverPayload);
  let data = res.data;
  console.debug("API response after update:", data);
  // if server didn't return updated row, fetch it
  if (!data || !data.id) {
    const fetched = await axiosClient.get(`/employees/${id}`);
    data = fetched.data;
  }
  if (Array.isArray(data)) return data.map(snakeToCamel);
  return snakeToCamel(data);
};

export const deleteEmployee = async (id: string): Promise<any> => {
  const res = await axiosClient.delete(`/employees/${id}`);
  return res.data;
};

/* =========================
   Compatibility aliases & extras
   ========================= */

export const fetchEmployees = getEmployees;
export const fetchEmployeeById = getEmployee;

export const searchEmployees = async (
  params?: Record<string, any>
): Promise<any> => {
  const res = await axiosClient.get("/employees", { params });
  const payload = res.data;
  if (Array.isArray(payload)) return payload.map(snakeToCamel);
  if (payload && Array.isArray(payload.data)) {
    return { ...payload, data: payload.data.map(snakeToCamel) };
  }
  return snakeToCamel(payload);
};

export const getEmployeesPaged = async (
  page = 1,
  limit = 20,
  extraParams?: Record<string, any>
) => {
  const params = { page, limit, ...(extraParams || {}) };
  const res = await axiosClient.get("/employees", { params });
  const payload = res.data;
  if (payload && Array.isArray(payload.data)) {
    return { ...payload, data: payload.data.map(snakeToCamel) };
  }
  if (Array.isArray(payload)) {
    return {
      data: payload.map(snakeToCamel),
      meta: { total: (payload || []).length, page, limit, pages: 1 },
    };
  }
  return snakeToCamel(payload);
};

/* Default export */
export default {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  // aliases & extras
  fetchEmployees,
  fetchEmployeeById,
  searchEmployees,
  getEmployeesPaged,
};
