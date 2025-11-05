import React from "react";
import { Modal } from "../common/Modal";
import { User } from "../../types";
import {
  Mail,
  Phone,
  Cake,
  CalendarDays,
  Edit,
  Trash2,
  UserSquare,
} from "lucide-react";
import { hasPermissions } from "../../utils/rbac";

interface EmployeeDetailModalProps {
  employee: User;
  currentUser: User | null;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onPictureUpdate: (id: string, url: string) => void;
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
  <div className="flex items-start text-sm gap-3">
    <Icon className="w-5 h-5 mt-1 text-gray-400" />
    <div className="flex flex-col">
      <span className="text-gray-500 font-medium">{label}</span>
      <span className="text-gray-800 font-semibold">{value || "Chưa có"}</span>
    </div>
  </div>
);

export const EmployeeDetailModal: React.FC<EmployeeDetailModalProps> = ({
  employee,
  currentUser,
  onClose,
  onEdit,
  onDelete,
}) => {
  const canManage = hasPermissions(currentUser, ["EDIT_HR"]);

  return (
    <Modal title="Thông tin nhân sự" onClose={onClose}>
      <div className="flex flex-col md:flex-row gap-8 p-4">
        {/* Avatar + Tên */}
        <div className="md:w-1/3 flex flex-col items-center gap-4">
          <div className="relative group">
            <img
              src={
                employee.profilePictureUrl ||
                `https://ui-avatars.com/api/?name=${employee.name}&background=e2e8f0&color=4a5568&size=150`
              }
              alt={employee.name}
              className="w-32 h-32 rounded-full object-cover border-4 border-gray-300 shadow-md transition-transform group-hover:scale-105"
            />
          </div>

          <div className="text-center space-y-1">
            <h3 className="text-xl font-bold text-gray-900">{employee.name}</h3>
            <p className="text-sm text-gray-500 font-medium">
              {employee.position || "—"}
            </p>
            <span className="mt-1 inline-block px-3 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-700 uppercase tracking-wide">
              {employee.role}
            </span>
          </div>
        </div>

        {/* Thông tin chi tiết */}
        <div className="md:flex-1 space-y-8">
          {/* Thông tin liên hệ */}
          <div>
            <h4 className="text-gray-700 font-semibold text-sm uppercase mb-4 border-b pb-2">
              Thông tin liên hệ
            </h4>
            <div className="space-y-4">
              <InfoRow icon={Mail} label="Email" value={employee.email} />
              <InfoRow
                icon={Phone}
                label="Số điện thoại"
                value={employee.phone}
              />
            </div>
          </div>

          {/* Thông tin cá nhân */}
          <div>
            <h4 className="text-gray-700 font-semibold text-sm uppercase mb-4 border-b pb-2">
              Thông tin cá nhân
            </h4>
            <div className="space-y-4">
              <InfoRow icon={Cake} label="Ngày sinh" value={employee.dob} />
              <InfoRow
                icon={CalendarDays}
                label="Ngày vào làm"
                value={employee.startDate}
              />
              <InfoRow
                icon={UserSquare}
                label="Giới tính"
                value={employee.gender}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer: Action Buttons */}
      {canManage && (
        <div className="mt-8 flex flex-col sm:flex-row justify-end gap-3 border-t pt-4 px-4">
          <button
            onClick={onDelete}
            className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md text-white bg-red-600 hover:bg-red-700 transition-colors"
          >
            <Trash2 size={16} /> Xóa nhân sự
          </button>
          <button
            onClick={onEdit}
            className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
          >
            <Edit size={16} /> Chỉnh sửa
          </button>
        </div>
      )}
    </Modal>
  );
};

export default EmployeeDetailModal;
