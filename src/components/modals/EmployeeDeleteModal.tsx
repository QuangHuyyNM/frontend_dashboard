// src/components/modals/EmployeeDeleteModal.tsx
import React, { useState } from "react";
import { Modal } from "../common/Modal";
import { AlertTriangle } from "lucide-react";
import { User } from "../../types";

interface EmployeeDeleteModalProps {
  employee: User;
  onClose: () => void;
  // ✅ Sửa lại: onConfirm bây giờ nhận ID và trả về promise<boolean>
  onConfirm: (id: string) => Promise<boolean>;
}

const EmployeeDeleteModal = ({
  employee,
  onClose,
  onConfirm,
}: EmployeeDeleteModalProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setLoading(true);
    setError("");
    try {
      // Gọi onConfirm với ID của nhân viên
      const ok = await onConfirm(employee.id);
      // Nếu thành công, tự đóng modal
      if (ok) {
        onClose();
      } else {
        setError("Không thể xoá nhân sự này. Vui lòng thử lại.");
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          "Lỗi hệ thống khi xoá nhân sự. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="Xác nhận Xóa Nhân sự" onClose={onClose}>
      <div className="text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-red-500" />
        <h3 className="mt-2 text-lg font-medium text-gray-900">
          Bạn có chắc chắn muốn xóa nhân sự này?
        </h3>
        <p className="mt-2 text-sm text-gray-600">
          Bạn sắp xóa hồ sơ của{" "}
          <strong className="font-semibold">{employee.name}</strong>. Hành động
          này <span className="text-red-600 font-semibold">không thể hoàn tác</span>.
        </p>
        {error && (
          <p className="mt-4 text-sm text-red-600 font-medium">{error}</p>
        )}
      </div>

      <div className="mt-6 flex justify-end gap-3 border-t pt-4">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
        >
          Hủy bỏ
        </button>
        <button
          type="button"
          onClick={handleConfirm}
          disabled={loading}
          className="inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
        >
          {loading ? "Đang xoá..." : "Xác nhận Xóa"}
        </button>
      </div>
    </Modal>
  );
};

export default EmployeeDeleteModal;