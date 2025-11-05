// src/services/resourcesService.ts
import axiosClient from "./axiosClient";

export type ResourcePayload = {
  id?: string;
  title: string;
  description?: string | null;
  courseId?: string | null;
  classCode?: string | null;
  kind?: "file" | "link" | "embed";
  url?: string | null; // for link
  file?: File;
  tags?: string[];
};

export type ResourceRow = {
  id: string;
  title: string;
  description?: string | null;
  course_id?: string | null;
  class_code?: string | null;
  tags?: string[] | string | null;
  kind?: string | null;
  file_url?: string | null;
  url?: string | null;
  mime_type?: string | null;
  file_name?: string | null;
  file_size?: number | null;
  created_at?: string | null;
  created_by?: string | null;
  [k: string]: any;
};

export const fetchResources = async (params?: any) => {
  // params: { page, limit, q, courseId, classCode }
  const res = await axiosClient.get("/resources", { params });
  return res.data;
};

export const getResource = async (id: string) => {
  const res = await axiosClient.get(`/resources/${encodeURIComponent(id)}`);
  return res.data;
};

// create link resource
export const createLinkResource = async (payload: ResourcePayload) => {
  const body = {
    title: payload.title,
    description: payload.description ?? null,
    course_id: payload.courseId ?? null,
    class_code: payload.classCode ?? null,
    kind: payload.kind ?? "link",
    url: payload.url ?? null,
  };
  const res = await axiosClient.post("/resources", body);
  return res.data;
};

// upload file
export const uploadResourceFile = async (file: File, meta: any = {}) => {
  const fd = new FormData();
  fd.append("file", file);
  if (meta.title) fd.append("title", meta.title);
  if (meta.description) fd.append("description", meta.description);
  if (meta.courseId) fd.append("course_id", meta.courseId);
  if (meta.classCode) fd.append("class_code", meta.classCode);
  if (meta.tags) {
    // server may accept JSON array or comma string
    fd.append("tags", typeof meta.tags === "string" ? meta.tags : JSON.stringify(meta.tags || []));
  }
  const res = await axiosClient.post("/resources", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const updateResource = async (id: string, payload: Partial<ResourcePayload>) => {
  const body: any = {};
  if (payload.title !== undefined) body.title = payload.title;
  if (payload.description !== undefined) body.description = payload.description;
  if (payload.courseId !== undefined) body.course_id = payload.courseId;
  if (payload.classCode !== undefined) body.class_code = payload.classCode;
  if (payload.tags !== undefined) body.tags = payload.tags;
  const res = await axiosClient.put(`/resources/${encodeURIComponent(id)}`, body);
  return res.data;
};

export const deleteResource = async (id: string) => {
  const res = await axiosClient.delete(`/resources/${encodeURIComponent(id)}`);
  return res.data;
};

export default {
  fetchResources,
  getResource,
  createLinkResource,
  uploadResourceFile,
  updateResource,
  deleteResource,
};
