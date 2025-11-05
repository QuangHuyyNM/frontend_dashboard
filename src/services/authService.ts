// src/services/authService.ts
import client from "./axiosClient";

export default {
  login: async (payload: { email: string; password: string }) => {
    try {
      const res = await client.post("/auth/login", payload);
      // normalize response
      return res.data;
    } catch (err: any) {
      // build useful debug object and rethrow
      const debug = {
        message: err?.message || "Network Error",
        status: err?.response?.status,
        responseData: err?.response?.data,
        requestData: JSON.stringify(payload),
        stack: err?.stack,
      };
      console.error("authService.login error:", debug);
      // rethrow for UI to show friendly message
      throw debug;
    }
  },

  register: async (payload: any) => {
    try {
      const res = await client.post("/auth/register", payload);
      return res.data;
    } catch (err: any) {
      console.error("authService.register error:", err);
      throw err;
    }
  },
};
