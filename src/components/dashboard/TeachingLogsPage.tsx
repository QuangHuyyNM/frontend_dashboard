// src/components/dashboard/TeachingLogsPage.tsx
import React, { useState } from "react";
import { ClipboardList, Edit, Trash2, PlusCircle } from "lucide-react";
import { Section } from "../common/Section";

// Giao diện dữ liệu để code dễ đọc hơn
interface Log {
  id: string;
  date: string;
  teacher_name?: string;
  teacher_id?: string;
  class_code?: string;
  course_name?: string;
  start_time?: string;
  end_time?: string;
  attendees?: number;
  note?: string;
  [key: string]: any; // Cho phép các thuộc tính khác
}

interface TeachingLogsPageProps {
  logs?: Log[];
  loading?: boolean;
  meta?: any;
  classes?: any[];
  teachers?: any[];
  filters?: {
    teacherId?: string;
    classCode?: string;
    month?: string;
    q?: string;
    page?: number;
    limit?: number;
  };
  setFilters?: (f: any) => void;
  onCreate?: (payload: any) => Promise<any>;
  onUpdate?: (id: string, payload: any) => Promise<any>;
  onDelete?: (id: string) => Promise<any>;
}

const emptyForm = {
  teacher_id: "",
  class_code: "",
  course_id: "",
  date: new Date().toISOString().split('T')[0], // Mặc định là ngày hôm nay
  start_time: "",
  end_time: "",
  attendees: 0,
  note: "",
};

export const TeachingLogsPage: React.FC<TeachingLogsPageProps> = ({
  logs = [],
  loading = false,
  meta = null,
  classes = [],
  teachers = [],
  filters = {},
  setFilters = () => {},
  onCreate = async () => ({}),
  onUpdate = async () => ({}),
  onDelete = async () => ({}),
}) => {
  // Logic giữ nguyên 100%
  const safeFilters = {
    teacherId: filters?.teacherId ?? "",
    classCode: filters?.classCode ?? "",
    month: filters?.month ?? new Date().toISOString().slice(0, 7), // Mặc định là tháng hiện tại
    q: filters?.q ?? "",
    page: filters?.page ?? 1,
    limit: filters?.limit ?? 20,
  };

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Log | null>(null);
  const [form, setForm] = useState<any>(emptyForm);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEdit = (l: Log) => {
    setEditing(l);
    setForm({
      teacher_id: l.teacher_id ?? l.teacherId ?? "",
      class_code: l.class_code ?? l.classCode ?? "",
      course_id: l.course_id ?? l.courseId ?? "",
      date: l.date ? new Date(l.date).toISOString().split('T')[0] : "",
      start_time: l.start_time ?? "",
      end_time: l.end_time ?? "",
      attendees: l.attendees ?? 0,
      note: l.note ?? "",
    });
    setShowForm(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) await onUpdate(editing.id, form);
      else await onCreate(form);
      setShowForm(false);
    } catch (err) {
      console.error(err);
      alert("Lỗi khi lưu nhật ký. Kiểm tra console để biết chi tiết.");
    }
  };

  const updateFilters = (patch: Partial<typeof safeFilters>) => {
    const merged = { ...safeFilters, ...patch };
    if ("teacherId" in patch || "classCode" in patch || "month" in patch || "q" in patch) {
      merged.page = 1;
    }
    setFilters(merged);
  };
  
  // ----- PHẦN GIAO DIỆN ĐÃ ĐƯỢC LÀM LẠI BẰNG TAILWIND -----
  return (
    <div className="p-4 md:p-6">
      <Section title="Nhật ký giảng dạy" icon={ClipboardList}>
        {/* === Filters Bar === */}
        <div className="mb-6 flex flex-col md:flex-row md:items-end gap-4 p-4 bg-gray-50 rounded-lg border">
          {/* Filter Giáo viên */}
          <div className="flex-1 min-w-[150px]">
            <label className="text-sm font-medium text-gray-600 mb-1 block">Giáo viên</label>
            <select
              value={safeFilters.teacherId}
              onChange={(e) => updateFilters({ teacherId: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Tất cả giáo viên</option>
              {teachers.map((t: any) => (
                <option key={t.id ?? t} value={t.id ?? t}>{t.name ?? t.id ?? t}</option>
              ))}
            </select>
          </div>
          
          {/* Filter Lớp */}
          <div className="flex-1 min-w-[150px]">
            <label className="text-sm font-medium text-gray-600 mb-1 block">Lớp</label>
            <select
              value={safeFilters.classCode}
              onChange={(e) => updateFilters({ classCode: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Tất cả các lớp</option>
               {classes.map((c: any) => (
                 <option key={c.classCode} value={c.classCode}>
                   {c.classCode}{c.courseName ? ` - ${c.courseName}` : ""}
                 </option>
               ))}
            </select>
          </div>

          {/* Filter Tháng */}
          <div className="flex-1 min-w-[150px]">
            <label className="text-sm font-medium text-gray-600 mb-1 block">Tháng</label>
            <input
              type="month"
              value={safeFilters.month}
              onChange={(e) => updateFilters({ month: e.target.value })}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Nút tạo mới */}
          <div className="md:ml-auto">
            <button onClick={openCreate} className="w-full md:w-auto flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors">
              <PlusCircle size={18} />
              Tạo nhật ký
            </button>
          </div>
        </div>

        {/* === Table Wrapper === */}
        <div className="bg-white rounded-lg shadow-md overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
              <tr>
                <th className="py-3 px-4 text-left">Ngày</th>
                <th className="py-3 px-4 text-left">Giáo viên</th>
                <th className="py-3 px-4 text-left">Lớp / Khóa</th>
                <th className="py-3 px-4 text-left">Thời gian</th>
                <th className="py-3 px-4 text-center">Sĩ số</th>
                <th className="py-3 px-4 text-left">Ghi chú</th>
                <th className="py-3 px-4 text-center">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan={7} className="py-8 text-center text-gray-500">Đang tải...</td></tr>
              ) : logs.length === 0 ? (
                <tr><td colSpan={7} className="py-8 text-center text-gray-500">Không tìm thấy nhật ký nào.</td></tr>
              ) : (
                logs.map((log: Log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="py-3 px-4 whitespace-nowrap">{new Date(log.date).toLocaleDateString('vi-VN')}</td>
                    <td className="py-3 px-4">{log.teacher_name || log.teacher_id}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium">{log.class_code || "-"}</div>
                      <div className="text-xs text-gray-500">{log.course_name}</div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">{log.start_time || "--:--"} - {log.end_time || "--:--"}</td>
                    <td className="py-3 px-4 text-center">{log.attendees ?? 0}</td>
                    <td className="py-3 px-4 max-w-xs truncate" title={log.note}>{log.note || "-"}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-center gap-3">
                        <button onClick={() => openEdit(log)} className="text-blue-600 hover:text-blue-800" title="Sửa">
                          <Edit size={16} />
                        </button>
                        <button onClick={() => { if (confirm("Bạn có chắc muốn xóa?")) onDelete(log.id); }} className="text-red-600 hover:text-red-800" title="Xóa">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        
        {/* === Pagination === */}
        {meta && (
          <div className="flex items-center justify-between mt-6 text-sm">
            <div className="text-gray-600">
              Tổng: <strong>{meta.total}</strong> | Trang <strong>{meta.page}</strong> / <strong>{meta.pages || 1}</strong>
            </div>
            <div className="flex gap-2">
              <button
                disabled={meta.page <= 1}
                onClick={() => updateFilters({ page: Math.max(1, (meta.page || 1) - 1) })}
                className="px-4 py-2 border rounded-md bg-white font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Trước
              </button>
              <button
                disabled={meta.page >= (meta.pages || 1)}
                onClick={() => updateFilters({ page: Math.min(meta.pages || 1, (meta.page || 1) + 1) })}
                className="px-4 py-2 border rounded-md bg-white font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Tiếp
              </button>
            </div>
          </div>
        )}
      </Section>
      
      {/* === Modal Form === */}
      {showForm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50 p-4">
          <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-2xl">
            <h3 className="text-xl font-semibold mb-6 text-gray-800">
              {editing ? "Chỉnh sửa nhật ký giảng dạy" : "Tạo nhật ký mới"}
            </h3>
            <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">Giáo viên</label>
                <select required value={form.teacher_id} onChange={(e) => setForm({ ...form, teacher_id: e.target.value })} className="w-full p-2 border border-gray-300 rounded-md">
                  <option value="">Chọn giáo viên</option>
                  {teachers.map((t: any) => (
                    <option key={t.id ?? t} value={t.id ?? t}>{t.name ?? t.id ?? t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">Lớp</label>
                <select value={form.class_code} onChange={(e) => setForm({ ...form, class_code: e.target.value })} className="w-full p-2 border border-gray-300 rounded-md">
                  <option value="">Chọn lớp</option>
                  {classes.map((c: any) => (
                    <option key={c.classCode} value={c.classCode}>{c.classCode} - {c.courseName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">Ngày dạy</label>
                <input required type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full p-2 border border-gray-300 rounded-md" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">Sĩ số</label>
                <input type="number" min={0} value={form.attendees} onChange={(e) => setForm({ ...form, attendees: Number(e.target.value) })} className="w-full p-2 border border-gray-300 rounded-md" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">Giờ bắt đầu</label>
                <input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full p-2 border border-gray-300 rounded-md" />
              </div>
              <div>
                <label className="text-sm font-medium text-gray-600 mb-1 block">Giờ kết thúc</label>
                <input type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="w-full p-2 border border-gray-300 rounded-md" />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-gray-600 mb-1 block">Ghi chú</label>
                <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full p-2 border border-gray-300 rounded-md" rows={4} />
              </div>
              <div className="md:col-span-2 flex justify-end gap-3 mt-4">
                <button type="button" onClick={() => setShowForm(false)} className="px-5 py-2 border rounded-lg bg-gray-100 font-semibold text-gray-700 hover:bg-gray-200">
                  Hủy
                </button>
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700">
                  {editing ? "Lưu thay đổi" : "Tạo nhật ký"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};