// src/components/modals/CourseEditModal.tsx
import React, { useState } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { Modal } from "../common/Modal";
import { Course } from "../../types";
import api from "../../services/axiosClient";

interface Props {
  course: Course;
  categories: string[];
  onClose: () => void;
  onEdit: (updated: Course) => void;
}

const toNumberSafe = (v: any) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const CourseEditModal: React.FC<Props> = ({ course, categories, onClose, onEdit }) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const [form, setForm] = useState<Course>({ ...course });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: (name === "tuitionFee" || name === "sessions") ? toNumberSafe(value) : value } as Course));
    if (error) setError(null);
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    if (!form.name?.trim()) { setError("Tên khóa học không được để trống."); return; }
    if (!form.target?.trim()) { setError("Đối tượng không được để trống."); return; }
    
    setSaving(true);
    try {
      const payload = {
        name: form.name, target: form.target, level: form.level || null,
        category: form.category || "General", tuitionFee: form.tuitionFee,
        sessions: form.sessions, description: form.description ?? null,
      };
      const res = await api.put(`/courses/${encodeURIComponent(course.id)}`, payload);
      const updated: Course = { ...course, ...payload, ...res.data };
      
      onEdit(updated);
      window.dispatchEvent(new CustomEvent("course:updated", { detail: updated }));
      onClose();
    } catch (err: any) {
      console.error("CourseEdit.save error", err);
      const msg = err?.response?.data?.message || err?.message || "Lỗi khi lưu khóa học";
      setError(String(msg));
    } finally {
      setSaving(false);
    }
  };

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <Modal title={`Chỉnh sửa khóa học: ${course.id}`} onClose={() => !saving && onClose()}>
      <form onSubmit={handleSave} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tên khóa học*</label>
                <input name="name" value={form.name} onChange={handleChange} required className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Đối tượng*</label>
                <input name="target" value={form.target} onChange={handleChange} required className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cấp độ</label>
                <input name="level" value={form.level || ""} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục*</label>
                <select name="category" value={form.category || "General"} onChange={handleChange} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500">
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    {!categories.includes("General") && <option value="General">General</option>}
                </select>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Học phí (VNĐ)*</label>
                <input type="number" name="tuitionFee" value={form.tuitionFee} onChange={handleChange} required className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số buổi*</label>
                <input type="number" name="sessions" value={form.sessions} onChange={handleChange} required className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"/>
            </div>
            <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả</label>
                <textarea name="description" value={form.description || ""} onChange={handleChange} rows={3} className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"/>
            </div>
        </div>

        {error && 
            <div className="p-3 text-sm text-red-700 bg-red-50 rounded-md flex items-center gap-2">
                <AlertTriangle size={16} /> {error}
            </div>
        }

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
            <button type="button" onClick={() => !saving && onClose()} className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                Hủy
            </button>
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60">
                {saving ? <><Loader2 className="animate-spin" size={16} /> Đang lưu...</> : "Lưu thay đổi"}
            </button>
        </div>
      </form>
    </Modal>
  );
};

export default CourseEditModal;