// src/components/modals/EmployeeAddModal.tsx
import React, { useRef, useState } from "react";
import { Modal } from "../common/Modal";
import { User, Role } from "../../types";
import { rolePermissions } from "../../constants";

interface EmployeeAddModalProps {
  onClose: () => void;
  onSave: (newEmployee: User) => Promise<boolean>;
  nextId: string;
}

function formatDate(value?: string | null): string {
  if (!value) return "";
  return value.split("T")[0];
}

const EmployeeAddModal = ({
  onClose,
  onSave,
  nextId,
}: EmployeeAddModalProps) => {
  const today = formatDate(new Date().toISOString());
  const [formData, setFormData] = useState<Omit<User, "id">>({
    name: "",
    role: "TEACHER",
    position: "",
    email: "",
    phone: "",
    startDate: today,
    status: "ACTIVE",
    dob: "",
    gender: "Khác",
    bankAccountNumber: "",
    bankName: "",
    profilePictureUrl: `https://placehold.co/150x150/e2e8f0/4a5568?text=...`,
    profileFileUrl: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (error) setError("");
  };

  const handleUploadClick = () => fileInputRef.current?.click();

  const handlePictureChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setFormData((prev) => ({
          ...prev,
          profilePictureUrl: event.target?.result as string,
        }));
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload: User = {
        id: nextId,
        ...formData,
        dob: formatDate(formData.dob),
        startDate: formatDate(formData.startDate),
      };

      const ok = await onSave(payload);
      if (ok) {
        onClose();
      } else {
        setError("Không thể thêm nhân sự. Vui lòng thử lại.");
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.message || "Lỗi hệ thống khi thêm nhân sự."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal title="🎯 Thêm nhân sự mới" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && <p className="text-red-600 text-sm text-center">{error}</p>}

        {/* Avatar */}
        <div className="flex flex-col items-center gap-3">
          <div className="relative group">
            <img
              src={formData.profilePictureUrl}
              alt="Ảnh đại diện"
              className="w-28 h-28 rounded-full border-4 border-gray-300 object-cover shadow-lg group-hover:scale-105 transition-transform"
            />
          </div>
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            className="hidden"
            onChange={handlePictureChange}
          />
          <button
            type="button"
            onClick={handleUploadClick}
            className="text-sm font-semibold text-blue-600 hover:text-blue-800"
          >
            Tải ảnh lên
          </button>
        </div>

        {/* Form Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Mã nhân sự */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Mã nhân sự (ID)
            </label>
            <input
              value={nextId}
              readOnly
              className="mt-1 w-full p-2 bg-gray-100 text-gray-500 border border-gray-300 rounded-md cursor-not-allowed"
            />
          </div>

          {/* Họ tên */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Họ và tên
            </label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Chức danh */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Chức danh
            </label>
            <input
              name="position"
              value={formData.position}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Email */}
          <div>
            <label className="text-sm font-medium text-gray-700">Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Số điện thoại
            </label>
            <input
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* DOB */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Ngày sinh
            </label>
            <input
              type="date"
              name="dob"
              value={formData.dob}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Giới tính
            </label>
            <select
              name="gender"
              value={formData.gender}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            >
              <option>Nam</option>
              <option>Nữ</option>
              <option>Khác</option>
            </select>
          </div>

          {/* Ngân hàng */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Tên ngân hàng
            </label>
            <input
              name="bankName"
              value={formData.bankName}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Số tài khoản */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Số tài khoản
            </label>
            <input
              name="bankAccountNumber"
              value={formData.bankAccountNumber}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Hồ sơ file URL */}
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-gray-700">
              Link File Hồ Sơ
            </label>
            <input
              name="profileFileUrl"
              value={formData.profileFileUrl}
              onChange={handleChange}
              placeholder="https://..."
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>

          {/* Vai trò hệ thống */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Vai trò hệ thống
            </label>
            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            >
              {(Object.keys(rolePermissions) as Role[])
                .filter((r) => r !== "CEO")
                .map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
            </select>
          </div>

          {/* Ngày vào làm */}
          <div>
            <label className="text-sm font-medium text-gray-700">
              Ngày vào làm
            </label>
            <input
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex justify-end gap-3 border-t pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition"
          >
            {loading ? "Đang lưu..." : "Thêm nhân sự"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EmployeeAddModal;
