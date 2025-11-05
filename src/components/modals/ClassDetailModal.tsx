// src/components/modals/ClassDetailModal.tsx
import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { ClassInfo, Course } from "../../types";
import {
  GraduationCap,
  User,
  Calendar,
  Users,
  Info,
  Settings,
  Trash2,
  Loader2,
  AlertTriangle,
} from "lucide-react";

interface Props {
  classInfo: ClassInfo;
  courses?: Course[];
  onClose: () => void;
  onManage?: (classInfo: ClassInfo) => void;
  onDelete?: (classCode: string) => Promise<void>; // Prop nhận hàm async
}

const InfoRow = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value?: string | number | null;
}) => (
  <div className="flex items-start">
    <Icon className="w-4 h-4 mr-3 mt-1 flex-shrink-0 text-gray-500" />
    <div className="flex flex-col">
      <span className="text-sm font-medium text-gray-500">{label}</span>
      <span className="text-base text-gray-800 font-semibold">
        {value || "—"}
      </span>
    </div>
  </div>
);

const ClassDetailModal: React.FC<Props> = ({
  classInfo,
  courses = [],
  onClose,
  onManage,
  onDelete,
}) => {
  const courseLabel =
    classInfo.courseName ??
    courses.find((c) => c.id === (classInfo as any).courseId)?.name ??
    "Unknown";

  // ✅ FIX HERE: Thêm state để quản lý trạng thái xóa
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    if (onDelete) {
      if (
        !window.confirm(
          `Bạn có chắc muốn xóa vĩnh viễn lớp "${classInfo.classCode}"? Hành động này không thể hoàn tác.`
        )
      ) {
        return;
      }
      setDeleting(true);
      setError(null);
      try {
        await onDelete(classInfo.classCode);
        // Component cha sẽ xử lý đóng modal và cập nhật state
      } catch (err) {
        setError("Xóa thất bại. Vui lòng thử lại.");
      } finally {
        setDeleting(false);
      }
    }
  };

  return (
    <Modal title="Chi tiết lớp học" onClose={onClose}>
      <div className="space-y-6 p-2">
        <div>
          <p className="text-sm font-mono text-gray-500">
            {classInfo.classCode}
          </p>
          <h2 className="text-2xl font-bold text-gray-900">{courseLabel}</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoRow icon={User} label="Giáo viên" value={classInfo.teacher} />
          <InfoRow icon={User} label="Trợ giảng" value={classInfo.ta} />
          <InfoRow
            icon={Calendar}
            label="Lịch học"
            value={classInfo.schedule}
          />
          <InfoRow
            icon={Users}
            label="Sĩ số"
            value={`${classInfo.students?.length ?? 0} / ${
              classInfo.maxStudents ?? "N/A"
            }`}
          />
        </div>

        <div className="border-t pt-4">
          <InfoRow icon={Info} label="Trạng thái" value={classInfo.status} />
        </div>

        {classInfo.students && classInfo.students.length > 0 && (
          <div className="border-t pt-4">
            <h4 className="text-sm font-medium text-gray-500 mb-2">
              Danh sách học viên
            </h4>
            <div className="max-h-40 overflow-y-auto space-y-1 text-sm text-gray-800 bg-gray-50 p-3 rounded-md border">
              {classInfo.students.map((s, i) => (
                <p key={s.id || i}>{s.name || s.id}</p>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 text-sm text-red-700 bg-red-50 rounded-md flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      <div className="flex flex-col sm:flex-row justify-end items-center gap-3 mt-8 border-t pt-4">
        {onDelete && (
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2 text-sm text-red-600 font-semibold rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            {deleting ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Đang xóa...
              </>
            ) : (
              <>
                <Trash2 size={16} /> Xóa lớp
              </>
            )}
          </button>
        )}
      </div>
    </Modal>
  );
};

export default ClassDetailModal;
