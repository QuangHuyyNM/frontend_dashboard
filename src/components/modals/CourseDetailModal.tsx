// src/components/modals/CourseDetailModal.tsx
import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { Course } from "../../types";
import api from "../../services/axiosClient";
import { Edit, Trash2, DollarSign, BookCopy, BarChart2, Tag, Info, User, Loader2, AlertTriangle } from "lucide-react";

interface Props {
  course: Course;
  onClose: () => void;
  onEdit?: () => void;
  onDeleted?: (id: string) => void;
}

const formatCurrency = (v: number) => new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(Number(v || 0));

const InfoRow = ({ icon: Icon, label, value }: { icon: React.ElementType, label: string, value?: string | number | null }) => (
    <div className="flex items-start">
        <Icon className="w-4 h-4 mr-3 mt-1 flex-shrink-0 text-gray-500" />
        <div className="flex flex-col">
            <span className="text-sm font-medium text-gray-500">{label}</span>
            <span className="text-base text-gray-800 font-semibold">{value || "—"}</span>
        </div>
    </div>
);

const CourseDetailModal: React.FC<Props> = ({ course, onClose, onEdit, onDeleted }) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (!confirm(`Bạn có chắc muốn xóa vĩnh viễn khóa học "${course.name}" (${course.id})?\nHành động này không thể hoàn tác.`)) return;
    setDeleting(true);
    setError(null);
    try {
      await api.delete(`/courses/${encodeURIComponent(course.id)}`);
      onDeleted?.(course.id);
      window.dispatchEvent(new CustomEvent("course:deleted", { detail: course.id }));
      onClose();
    } catch (err: any) {
      setError("Lỗi khi xóa khóa học. Vui lòng thử lại.");
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <Modal title="Chi tiết khóa học" onClose={onClose}>
      <div className="space-y-6 p-2">
        {/* Header */}
        <div>
            <p className="text-sm font-mono text-gray-500">ID: {course.id}</p>
            <h2 className="text-2xl font-bold text-gray-900">{course.name}</h2>
        </div>

        {/* Thông tin chính */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <InfoRow icon={DollarSign} label="Học phí" value={formatCurrency(course.tuitionFee)} />
            <InfoRow icon={BookCopy} label="Số buổi" value={course.sessions} />
            <InfoRow icon={BarChart2} label="Cấp độ" value={course.level} />
            <InfoRow icon={Tag} label="Danh mục" value={course.category} />
        </div>
        
        {/* Thông tin chi tiết */}
        <div className="border-t pt-4 space-y-4">
            <InfoRow icon={User} label="Đối tượng" value={course.target} />
            {course.description && (
                <div>
                    <InfoRow icon={Info} label="Mô tả" value={null} />
                    <div className="mt-2 pl-7 text-sm text-gray-700 bg-gray-50 p-3 rounded-md border">
                        <p style={{ whiteSpace: 'pre-wrap' }}>{course.description}</p>
                    </div>
                </div>
            )}
        </div>

        {error && 
          <div className="p-3 text-sm text-red-700 bg-red-50 rounded-md flex items-center gap-2">
            <AlertTriangle size={16} /> {error}
          </div>
        }
      </div>
      
      {/* Footer & Actions */}
      <div className="flex flex-col sm:flex-row justify-end items-center gap-3 mt-8 border-t pt-4">
        <button onClick={onEdit} className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors">
          <Edit size={16} /> Chỉnh sửa
        </button>
        <button onClick={handleDelete} disabled={deleting} className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 text-sm bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:bg-red-300">
          {deleting ? <><Loader2 className="animate-spin" size={16} /> Đang xóa...</> : <><Trash2 size={16} /> Xóa khóa học</>}
        </button>
      </div>
    </Modal>
  );
};

export default CourseDetailModal;