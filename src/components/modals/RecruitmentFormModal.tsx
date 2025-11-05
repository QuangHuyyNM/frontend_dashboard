// src/components/modals/RecruitmentFormModal.tsx
import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { Recruitment } from "../../types";

interface Props {
  initialData?: Recruitment;
  onClose: () => void;
  onSave: (data: Recruitment) => void;
}

const RecruitmentFormModal = ({ initialData, onClose, onSave }: Props) => {

  const [form, setForm] = useState<Recruitment>(
    initialData || {
      id: "",
      name: "",
      position: "",
      phone: "",
      email: "",
      status: "Đang xử lý", 
      note: "",
    }
  );
  
  const [saving, setSaving] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.position) {
      alert("Vui lòng nhập đầy đủ Tên và Vị trí ứng tuyển!");
      return;
    }
    
    setSaving(true);
    try {
        const submission = {
            ...form,
            id: form.id && form.id.trim() ? form.id : `REC${Date.now()}`,
        };
        await onSave(submission);
    } catch (error) {
        // Lỗi đã được xử lý ở component cha, không cần alert ở đây
    } finally {
        setSaving(false);
    }
  };

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <Modal
      title={initialData ? "Chỉnh sửa hồ sơ ứng viên" : "Thêm ứng viên mới"}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Họ tên*</label>
                <input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    placeholder="Nguyễn Văn A"
                    required
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Vị trí ứng tuyển*</label>
                <input
                    name="position"
                    value={form.position}
                    onChange={handleChange}
                    placeholder="Giáo viên IELTS"
                    required
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                <input
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="09xxxxxxxx"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="example@email.com"
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                />
            </div>
        </div>

        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
            <select
                name="status"
                value={form.status}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
            >
                <option>Đang xử lý</option>
                <option>Phỏng vấn</option>
                <option>Đã duyệt</option>
                <option>Từ chối</option>
            </select>
        </div>

        <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ghi chú</label>
            <textarea
                name="note"
                value={form.note}
                onChange={handleChange}
                placeholder="Thêm các thông tin liên quan..."
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500"
                rows={4}
            ></textarea>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t mt-4">
            <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
            >
                Hủy
            </button>
            <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:bg-blue-300"
            >
                {saving ? "Đang lưu..." : (initialData ? "Cập nhật" : "Thêm ứng viên")}
            </button>
        </div>
      </form>
    </Modal>
  );
};

export default RecruitmentFormModal;