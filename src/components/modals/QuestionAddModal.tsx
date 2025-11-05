// src/components/modals/QuestionAddModal.tsx
import React, { useState } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { Modal } from "../common/Modal";
import qaService, { QAQuestion } from "../../services/qaService";
import { ClassInfo } from "../../types"; // Import để dùng cho dropdown

interface Props {
  onClose: () => void;
  onSave: (newQuestion: QAQuestion) => void;
  // Optional: Truyền danh sách lớp học vào để người dùng có thể chọn
  classes?: ClassInfo[];
}

const QuestionAddModal: React.FC<Props> = ({ onClose, onSave, classes = [] }) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [classCode, setClassCode] = useState("");
  const [tags, setTags] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError("Tiêu đề và Nội dung là bắt buộc.");
      return;
    }
    setError(null);
    setSaving(true);

    try {
      const newQuestion = await qaService.createQuestion({
        title,
        content,
        class_code: classCode || undefined,
        tags: tags ? tags.split(',').map(t => t.trim()) : [],
      });
      onSave(newQuestion); // Gửi câu hỏi mới về cho component cha
    } catch (err: any) {
      setError(err?.response?.data?.message || "Không thể gửi câu hỏi. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Đặt câu hỏi mới" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề*</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Sự khác biệt giữa thì Hiện tại đơn và Hiện tại tiếp diễn?"
            required
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung chi tiết*</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Mô tả rõ hơn về vấn đề bạn đang thắc mắc..."
            required
            rows={5}
            className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lớp học (tùy chọn)</label>
            <select
              value={classCode}
              onChange={(e) => setClassCode(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="">Chung (không thuộc lớp nào)</option>
              {classes.map(c => (
                <option key={c.classCode} value={c.classCode}>
                  {c.classCode} - {c.courseName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Tags (phân cách bởi dấu phẩy)</label>
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="VD: grammar, test-1, unit-5"
              className="w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 flex items-center gap-2 p-2 bg-red-50 rounded-md">
            <AlertTriangle size={16} /> {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <button type="button" onClick={onClose} disabled={saving} className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200">
            Hủy
          </button>
          <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60">
            {saving ? <><Loader2 className="animate-spin" size={16} /> Đang gửi...</> : "Gửi câu hỏi"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default QuestionAddModal;