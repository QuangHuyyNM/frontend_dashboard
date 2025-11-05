// src/services/teachingLogs.ts
import axiosClient from "./axiosClient";

export const fetchTeachingLogs = async (params?: Record<string, any>) => {
  const res = await axiosClient.get("/teaching-logs", { params });
  return res.data;
};

export const createTeachingLog = async (payload: any) => {
  const serverPayload: any = {
    id: payload.id ?? undefined,
    teacher_id:
      payload.teacher_id ?? payload.teacherId ?? payload.teacher ?? null,
    class_code: payload.class_code ?? payload.classCode ?? null,
    course_id: payload.course_id ?? payload.courseId ?? null,
    date: payload.date ?? null,
    start_time: payload.start_time ?? payload.startTime ?? null,
    end_time: payload.end_time ?? payload.endTime ?? null,
    attendees:
      typeof payload.attendees === "number"
        ? payload.attendees
        : Number(payload.attendees || 0),
    note: payload.note ?? null,
    created_by: payload.created_by ?? payload.createdBy ?? null,
  };

  // client validation
  if (!serverPayload.teacher_id) throw new Error("teacher_id is required");
  if (!serverPayload.date) throw new Error("date is required");

  try {
    const res = await axiosClient.post("/teaching-logs", serverPayload);
    return res.data;
  } catch (err: any) {
    console.error(
      "createTeachingLog error:",
      err?.response?.data || err?.message,
      "payload:",
      serverPayload
    );
    throw err;
  }
};

export type Teacher = {
  id: string;
  name: string;
};

export type TeachingLogPayload = {
  teacher_id?: string;
  teacherId?: string;
  teacher?: string;
  class_code?: string;
  classCode?: string;
  course_id?: string;
  courseId?: string;
  date?: string;
  start_time?: string;
  startTime?: string;
  end_time?: string;
  endTime?: string;
  attendees?: number | string;
  note?: string;
};

export const updateTeachingLog = async (
  id: string,
  payload: TeachingLogPayload,
  teachers: Teacher[]
) => {
  // chuẩn hóa payload
  const serverPayload: any = {
    teacher_id:
      payload.teacher_id ?? payload.teacherId ?? payload.teacher ?? null,
    class_code: payload.class_code ?? payload.classCode ?? null,
    course_id: payload.course_id ?? payload.courseId ?? null,
    date: payload.date ?? null,
    start_time: payload.start_time ?? payload.startTime ?? null,
    end_time: payload.end_time ?? payload.endTime ?? null,
    attendees:
      typeof payload.attendees === "number"
        ? payload.attendees
        : Number(payload.attendees || 0),
    note: payload.note ?? null,
  };

  // map teacher name -> id nếu cần
  if (serverPayload.teacher_id && serverPayload.teacher_id.includes(" ")) {
    const found = teachers.find(
      (t: Teacher) => t.name === serverPayload.teacher_id
    );
    if (found) serverPayload.teacher_id = found.id;
  }

  try {
    const res = await axiosClient.put(`/teaching-logs/${id}`, serverPayload);
    return res.data;
  } catch (err: any) {
    console.error(
      "updateTeachingLog error:",
      err?.response?.data || err?.message,
      "payload:",
      serverPayload
    );
    throw err;
  }
};

export const deleteTeachingLog = async (id: string) => {
  const res = await axiosClient.delete(`/teaching-logs/${id}`);
  return res.data;
};

export default {
  fetchTeachingLogs,
  createTeachingLog,
  updateTeachingLog,
  deleteTeachingLog,
};
