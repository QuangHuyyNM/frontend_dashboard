import React, { useState, useMemo } from "react";
import { X, AlertTriangle, Loader2 } from "lucide-react";
import { Modal } from "../components/common/Modal";
import { Course } from "../types";
import api from "../services/axiosClient";

interface CourseAddModalProps {
  onClose: () => void;
  onSave: (newCourse: Course) => void; // parent expects Course with id
  categories?: string[]; // list of existing categories (can be empty)
}

const parseNumberSafe = (v: string | number) => {
  const n = typeof v === "number" ? v : parseFloat(String(v));
  if (Number.isNaN(n) || !isFinite(n)) return 0;
  return n;
};

const DEFAULT_CATEGORIES = ["General", "Kids", "Adult", "Advanced"];

const CourseAddModal: React.FC<CourseAddModalProps> = ({ onClose, onSave, categories = [] }) => {
  // nếu parent không truyền categories (hoặc rỗng) -> dùng default
  const effectiveCategories = useMemo(() => {
    if (!categories || categories.length === 0) return DEFAULT_CATEGORIES;
    // loại bỏ giá trị rỗng, trim, và giữ unique
    const cleaned = Array.from(new Set(categories.map(c => (c || "").toString().trim()).filter(Boolean)));
    return cleaned.length ? cleaned : DEFAULT_CATEGORIES;
  }, [categories]);

  // include id because UI has field for code/shortcut
  const [formData, setFormData] = useState<Course>({
    id: "",
    name: "",
    target: "",
    level: "",
    category: effectiveCategories[0] || "General",
    tuitionFee: 0,
    sessions: 0,
    description: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === "tuitionFee" || name === "sessions") {
      const parsed = parseNumberSafe(value);
      setFormData((prev) => ({ ...prev, [name]: parsed }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
    setError(null);
  };

  const validate = () => {
    if (!formData.id?.trim()) return "Mã khóa học (id) là bắt buộc.";
    if (!formData.name?.trim()) return "Tên khóa học là bắt buộc.";
    if (!formData.target?.trim()) return "Đối tượng là bắt buộc.";
    if (!formData.category || !String(formData.category).trim()) return "Danh mục là bắt buộc.";
    if (Number(formData.tuitionFee) <= 0) return "Học phí phải lớn hơn 0.";
    if (Number(formData.sessions) <= 0) return "Số buổi/khóa phải lớn hơn 0.";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        id: formData.id,
        name: formData.name,
        target: formData.target,
        level: formData.level || null,
        category: formData.category,
        tuitionFee: Number(formData.tuitionFee),
        sessions: Number(formData.sessions),
        description: (formData as any).description ?? null,
      };

      const res = await api.post("/courses", payload);
      const created: Course = (res && res.data) ? res.data : { ...formData } as Course;

      created.tuitionFee = Number(created.tuitionFee || formData.tuitionFee);
      created.sessions = Number(created.sessions || formData.sessions);

      // parent optimistic add
      onSave(created);

      // dispatch global event too
      window.dispatchEvent(new CustomEvent("course:created", { detail: created }));

      onClose();
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Lỗi khi tạo khóa học. Vui lòng thử lại.";
      setError(String(msg));
      console.error("CourseAddModal save error:", err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Thêm Khóa Học Mới" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Mã khóa (viết tắt)</label>
            <input
              name="id"
              value={formData.id}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
              placeholder="e.g., KST"
              autoComplete="off"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Tên khóa học</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
              placeholder="e.g., KIDS STARTERS"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Đối tượng</label>
            <input
              name="target"
              value={formData.target}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
              placeholder="e.g., 4 – 6 tuổi"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Cấp độ (nếu có)</label>
            <input
              name="level"
              value={formData.level}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
              placeholder="e.g., Pre-A1"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Danh mục</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="" disabled>
                Chọn danh mục
              </option>
              {effectiveCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Học phí (VNĐ)</label>
            <input
              type="number"
              name="tuitionFee"
              value={String(formData.tuitionFee)}
              onChange={handleChange}
              required
              min={0}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Số buổi/khóa</label>
            <input
              type="number"
              name="sessions"
              value={String(formData.sessions)}
              onChange={handleChange}
              required
              min={1}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Mô tả (tùy chọn)</label>
            <textarea
              name="description"
              value={(formData as any).description || ""}
              onChange={handleChange}
              rows={3}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
              placeholder="Mô tả ngắn về khóa học..."
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 flex items-center gap-2">
            <AlertTriangle size={14} /> {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3 border-t pt-4">
          <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300">
            Hủy
          </button>
          <button type="submit" className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-60" disabled={saving}>
            {saving ? <Loader2 className="animate-spin" size={16} /> : "Lưu khóa học"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default CourseAddModal;
