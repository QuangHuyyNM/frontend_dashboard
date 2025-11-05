// src/components/modals/EmployeeEditModal.tsx
import React, { useRef, useState, useEffect } from "react";
import { Edit2, Loader2 } from "lucide-react";
import { Modal } from "../common/Modal";
import { User, Role } from "../../types";
import { rolePermissions } from "../../constants";
import { getStoredUser } from "../../services/authStorage"; // optional helper to get current stored user
import { hasPermissions } from "../../utils/rbac";

interface EmployeeEditModalProps {
  employee: User;
  onClose: () => void;
  onSave: (updated: User) => Promise<any>;
}

/** Normalize date strings to yyyy-MM-dd for <input type="date"> */
function normalizeDateForInput(d?: string | null) {
  if (!d) return "";
  const dt = new Date(d);
  if (Number.isNaN(dt.getTime())) return "";
  // toISOString -> "YYYY-MM-DDTHH:mm:ss.sssZ" -> split T
  return dt.toISOString().slice(0, 10);
}

const EmployeeEditModal: React.FC<EmployeeEditModalProps> = ({
  employee,
  onClose,
  onSave,
}) => {
  // try to detect current user (optional)
  const stored = getStoredUser?.() || null;

  const [form, setForm] = useState<User>({
    ...employee,
    // ensure date strings compatible
    startDate: normalizeDateForInput(employee.startDate),
    dob: normalizeDateForInput(employee.dob),
  } as User);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    // when employee prop changes (modal reopened), sync form
    setForm({
      ...employee,
      startDate: normalizeDateForInput(employee.startDate),
      dob: normalizeDateForInput(employee.dob),
    } as User);
  }, [employee]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (error) setError(null);
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    const num = Number(value);
    setForm(
      (prev) => ({ ...prev, [name]: Number.isNaN(num) ? 0 : num } as any)
    );
    if (error) setError(null);
  };

  const handleUploadClick = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const f = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (ev) => {
      const base = ev.target?.result as string;
      setForm((prev) => ({ ...prev, profilePictureUrl: base }));
    };
    reader.readAsDataURL(f);
  };

  const validate = () => {
    if (!form.name || !form.email) {
      setError("Vui lòng điền Họ tên và Email.");
      return false;
    }
    // basic email regex
    const mail = String(form.email || "");
    if (!/^\S+@\S+\.\S+$/.test(mail)) {
      setError("Email không hợp lệ.");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!validate()) return;
    setLoading(true);
    try {
      // Prepare payload: ensure date formats are yyyy-MM-dd or null
      const payload: User = {
        ...form,
        startDate: form.startDate ? normalizeDateForInput(form.startDate) : "",
        dob: form.dob ? normalizeDateForInput(form.dob) : "",
        status: form.status || "ACTIVE", // Đảm bảo status luôn có giá trị, default "ACTIVE" nếu thiếu
      } as User;

      // frontend removes CEO option so shouldn't happen, but backend is authoritative
      if (String(payload.role).toUpperCase() === "CEO") {
        throw new Error("Vai trò CEO không được gán qua giao diện HR.");
      }

      await onSave(payload);
      // Close handled by parent usually; but we'll close here for good UX
      onClose();
    } catch (err: any) {
      console.error("EmployeeEditModal.save error:", err);
      // friendly message
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Lỗi khi lưu thông tin. Vui lòng thử lại.";
      setError(String(msg));
    } finally {
      setLoading(false);
    }
  };

  // Build role options from rolePermissions keys but FILTER OUT 'CEO'
  const roleOptions = (Object.keys(rolePermissions) as Role[]).filter(
    (r) => r !== "CEO"
  );

  return (
    <Modal
      title={`Chỉnh sửa: ${employee.name}`}
      onClose={() => !loading && onClose()}
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="text-sm text-red-600 text-center">{error}</div>
        )}

        <div className="flex flex-col items-center gap-3">
          <img
            src={
              form.profilePictureUrl ||
              "https://placehold.co/150x150/e2e8f0/4a5568?text=User"
            }
            alt={form.name}
            className="w-24 h-24 rounded-full object-cover border-2 border-gray-200"
            onError={(e) =>
              ((e.target as HTMLImageElement).src =
                "https://placehold.co/150x150/e2e8f0/4a5568?text=No+Image")
            }
          />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleUploadClick}
              className="px-3 py-1 text-sm bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Thay ảnh
            </button>
            <button
              type="button"
              onClick={() =>
                setForm((p) => ({ ...p, profilePictureUrl: "" } as User))
              }
              className="px-3 py-1 text-sm bg-gray-100 rounded-md hover:bg-gray-200"
            >
              Xóa ảnh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Họ và tên
            </label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Chức danh
            </label>
            <input
              name="position"
              value={form.position}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Số điện thoại
            </label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Vai trò
            </label>
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            >
              {roleOptions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Ngày vào làm
            </label>
            <input
              type="date"
              name="startDate"
              value={form.startDate || ""}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Ngày sinh
            </label>
            <input
              type="date"
              name="dob"
              value={form.dob || ""}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Giới tính
            </label>
            <select
              name="gender"
              value={form.gender}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            >
              <option>Nam</option>
              <option>Nữ</option>
              <option>Khác</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Trạng thái
            </label>
            <select
              name="status"
              value={form.status}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="INACTIVE">INACTIVE</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Tên ngân hàng
            </label>
            <input
              name="bankName"
              value={form.bankName}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Số tài khoản
            </label>
            <input
              name="bankAccountNumber"
              value={form.bankAccountNumber}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">
              Link file hồ sơ
            </label>
            <input
              name="profileFileUrl"
              value={form.profileFileUrl}
              onChange={handleChange}
              placeholder="https://..."
              className="mt-1 block w-full p-2 border rounded-md"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3 border-t pt-4">
          <button
            type="button"
            onClick={() => !loading && onClose()}
            disabled={loading}
            className="px-4 py-2 bg-gray-200 rounded-md hover:bg-gray-300"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 inline-flex items-center gap-2"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={14} />
            ) : (
              <Edit2 size={14} />
            )}
            {loading ? "Đang lưu..." : "Lưu thay đổi"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EmployeeEditModal;
