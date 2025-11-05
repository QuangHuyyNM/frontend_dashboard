// src/components/modals/CourseAddModal.tsx
import React, { useState, useMemo } from "react";
import { X, AlertTriangle, Loader2 } from "lucide-react";
import { Modal } from "../common/Modal";
import { Course } from "../../types";
import api from "../../services/axiosClient";

interface CourseAddModalProps {
  onClose: () => void;
  onSave: (newCourse: Course) => void;
  categories?: string[];
}

const parseNumberSafe = (v: string | number) => {
  const n = typeof v === "number" ? v : parseFloat(String(v));
  if (Number.isNaN(n) || !isFinite(n)) return 0;
  return n;
};

const DEFAULT_CATEGORIES = ["General", "Kids", "Adult", "Advanced"];

const CourseAddModal: React.FC<CourseAddModalProps> = ({ onClose, onSave, categories = [] }) => {
  const effectiveCategories = useMemo(() => {
    if (!categories || categories.length === 0) return DEFAULT_CATEGORIES;
    const cleaned = Array.from(new Set(categories.map(c => (c || "").toString().trim()).filter(Boolean)));
    return cleaned.length ? cleaned : DEFAULT_CATEGORIES;
  }, [categories]);

  const [formData, setFormData] = useState<Course>({
    id: "", name: "", target: "", level: "",
    category: effectiveCategories[0] || "General",
    tuitionFee: 0, sessions: 0, description: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const isNumeric = name === "tuitionFee" || name === "sessions";
    setFormData((prev) => ({ ...prev, [name]: isNumeric ? parseNumberSafe(value) : value }));
    setError(null);
  };

  // ✅ FIX: Bổ sung logic cho hàm validate
  const validate = () => {
    if (!formData.id.trim()) return "Mã khóa học không được để trống.";
    if (!formData.name.trim()) return "Tên khóa học không được để trống.";
    if (!formData.target.trim()) return "Đối tượng không được để trống.";
    if (formData.tuitionFee <= 0) return "Học phí phải lớn hơn 0.";
    if (formData.sessions <= 0) return "Số buổi phải lớn hơn 0.";
    return null;
  };

  // ✅ FIX: Bổ sung logic cho hàm handleSubmit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    
    setSaving(true);
    setError(null);
    try {
      // Gọi API để tạo khóa học mới
      const response = await api.post("/courses", formData);
      // Gọi callback onSave với dữ liệu trả về từ server
      onSave(response.data);
    } catch (err: any) {
      console.error("Lỗi khi lưu khóa học:", err);
      setError(err?.response?.data?.message || "Đã xảy ra lỗi. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Thêm Khóa Học Mới" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Mã khóa học (ID)*</label>
            <input name="id" value={formData.id} onChange={handleChange} required
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              placeholder="VD: TOEIC-550" autoComplete="off" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tên khóa học*</label>
            <input name="name" value={formData.name} onChange={handleChange} required
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              placeholder="VD: Luyện thi TOEIC 550+" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Đối tượng*</label>
            <input name="target" value={formData.target} onChange={handleChange} required
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              placeholder="VD: Sinh viên, người đi làm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cấp độ (nếu có)</label>
            <input name="level" value={formData.level} onChange={handleChange}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              placeholder="VD: B1, Intermediate" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Danh mục*</label>
            <select name="category" value={formData.category} onChange={handleChange} required
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500">
              {effectiveCategories.map((cat) => (<option key={cat} value={cat}>{cat}</option>))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Học phí (VNĐ)*</label>
            <input type="number" name="tuitionFee" value={String(formData.tuitionFee)} onChange={handleChange} required min={0}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số buổi/khóa*</label>
            <input type="number" name="sessions" value={String(formData.sessions)} onChange={handleChange} required min={1}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Mô tả (tùy chọn)</label>
            <textarea name="description" value={formData.description || ""} onChange={handleChange} rows={3}
              className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
              placeholder="Mô tả ngắn về nội dung và mục tiêu của khóa học..." />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 flex items-center gap-2 p-2 bg-red-50 rounded-md">
            <AlertTriangle size={16} /> {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <button type="button" onClick={onClose} className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
            Hủy
          </button>
          <button type="submit" className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60" disabled={saving}>
            {saving ? <><Loader2 className="animate-spin" size={16} /> Đang lưu...</> : "Lưu khóa học"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CourseAddModal;