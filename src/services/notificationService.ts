// src/services/notificationService.ts
import axiosClient from "./axiosClient";

/**
 * notificationService
 * Wrapper nhỏ để frontend tương tác với backend /notifications endpoints.
 *
 * Methods:
 *  - getNotificationsForUser(userId)
 *  - getAllNotifications() // admin / history
 *  - markRead(id)
 *  - dismiss(id)
 *  - markAllRead(userId)
 *  - createTask(userId, title, body?)
 *
 * Backend API expectations (flexible):
 *  GET  /notifications?userId=...
 *  POST /notifications         { user_id, type, title, body, meta }
 *  PUT  /notifications/:id    { read: true }  (or custom)
 *  DELETE /notifications/:id
 *  PUT /notifications/mark-all-read { user_id }
 *
 * If backend routes are different, điều chỉnh base paths.
 */

const path = "/notifications";

const normalize = (n: any) => {
  if (!n) return null;
  return {
    id: n.id ?? n._id ?? n.notification_id ?? String(Math.random()),
    title: n.title ?? n.name ?? "Thông báo",
    body: n.body ?? n.message ?? "",
    created_at: n.created_at ?? n.createdAt ?? n.date ?? null,
    read: typeof n.is_read !== "undefined" ? !!n.is_read : !!n.read,
    type: n.type ?? "info",
    meta: n.meta ?? null,
    raw: n,
  };
};

export default {
  async getNotificationsForUser(userId: string) {
    try {
      const res = await axiosClient.get(path, { params: { user_id: userId } });
      const rows = res?.data ?? res?.data?.rows ?? [];
      if (Array.isArray(rows)) return rows.map(normalize);
      return [];
    } catch (err) {
      console.warn("notificationService.getNotificationsForUser error:", err);
      return [];
    }
  },

  async getAllNotifications() {
    try {
      const res = await axiosClient.get(path + "/all");
      const rows = res?.data ?? [];
      return Array.isArray(rows) ? rows.map(normalize) : [];
    } catch (err) {
      console.warn("notificationService.getAllNotifications error:", err);
      return [];
    }
  },

  async markRead(notificationId: string) {
    try {
      // Prefer PATCH/PUT; fallback to POST endpoint if needed
      try {
        const res = await axiosClient.put(`${path}/${encodeURIComponent(notificationId)}`, { read: true });
        return res.data;
      } catch (e) {
        const res2 = await axiosClient.post(`${path}/${encodeURIComponent(notificationId)}/mark-read`);
        return res2.data;
      }
    } catch (err) {
      console.warn("notificationService.markRead failed:", err);
      throw err;
    }
  },

  async dismiss(notificationId: string) {
    try {
      const res = await axiosClient.delete(`${path}/${encodeURIComponent(notificationId)}`);
      return res.data;
    } catch (err) {
      // some backends use POST /dismiss
      try {
        const res2 = await axiosClient.post(`${path}/${encodeURIComponent(notificationId)}/dismiss`);
        return res2.data;
      } catch (e) {
        console.warn("notificationService.dismiss failed:", err);
        throw err;
      }
    }
  },

  async markAllRead(userId: string) {
    try {
      // try PUT with body
      const res = await axiosClient.put(`${path}/mark-all-read`, { user_id: userId });
      return res.data;
    } catch (err) {
      // fallback to POST
      try {
        const res2 = await axiosClient.post(`${path}/mark-all-read`, { user_id: userId });
        return res2.data;
      } catch (e) {
        console.warn("notificationService.markAllRead failed:", err);
        throw err;
      }
    }
  },

  async createTask(userId: string | null, title: string, body?: string) {
    try {
      const payload: any = {
        user_id: userId,
        type: "task",
        title,
        body: body ?? "",
      };
      const res = await axiosClient.post(path, payload);
      return normalize(res.data);
    } catch (err) {
      console.warn("notificationService.createTask failed:", err);
      // throw for caller to show error, but allow frontend to optimistically create local task
      throw err;
    }
  },
};
