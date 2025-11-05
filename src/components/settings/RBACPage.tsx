import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Shield,
  Search,
  RefreshCw,
  Save,
  User as UserIcon,
} from "lucide-react";
import { Section } from "../common/Section";
import api from "../../services/axiosClient";
import { Role, rolePermissions, User, Permission } from "../../types";

type Props = {
  staff: User[]; // danh sách nhân viên từ parent
  currentUser: User;
  onUpdateUser?: (u: User) => void; // callback để parent cập nhật staffList (backwards-compatible)
  onSaveRoles?: (u: User) => void; // preferred name from RTEDashboard
};

const ALL_ROLES: Role[] = [
  "CEO",
  "HR",
  "ACADEMIC",
  "ADMISSIONS",
  "FINANCE",
  "TEACHER",
  "TA",
  "RECEPTIONIST",
];

export const RBACPage: React.FC<Props> = ({
  staff,
  currentUser,
  onUpdateUser,
  onSaveRoles,
}) => {
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [localRoles, setLocalRoles] = useState<Role[]>([]);
  const [localPermissions, setLocalPermissions] = useState<Permission[]>([]);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  // new: UI helpers
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<"name" | "role">("name");

  useEffect(() => {
    if (selectedUser) {
      // initial roles: use selectedUser.roles if exists, otherwise fallback to [selectedUser.role]
      setLocalRoles(
        selectedUser.roles && selectedUser.roles.length > 0
          ? [...selectedUser.roles]
          : [selectedUser.role]
      );
      setLocalPermissions(
        selectedUser.permissions ? [...selectedUser.permissions] : []
      );
    } else {
      setLocalRoles([]);
      setLocalPermissions([]);
    }
  }, [selectedUser]);

  const canManage = useMemo(() => {
    // only CEO or user with MANAGE_RBAC permission can edit
    const isCEO = currentUser && currentUser.role === "CEO";
    const hasManage =
      currentUser && (currentUser.permissions || []).includes("MANAGE_RBAC");
    return isCEO || hasManage;
  }, [currentUser]);

  const availablePermissionsForSelectedRoles = useMemo(() => {
    // union of permissions for all selected role(s)
    const perms = new Set<Permission>();
    localRoles.forEach((r) => {
      (rolePermissions[r] || []).forEach((p) => perms.add(p));
    });
    return Array.from(perms) as Permission[];
  }, [localRoles]);

  const toggleRole = (r: Role) => {
    if (!selectedUser) return;
    if (r === "CEO") {
      alert("Vai trò CEO không được gán thông qua giao diện.");
      return;
    }

    setLocalRoles((prev) => {
      let newRoles = [...prev];
      let newPerms = [...localPermissions];

      if (prev.includes(r)) {
        // Bỏ role: loại bỏ quyền chỉ thuộc role này (nếu không thuộc role khác)
        newRoles = prev.filter((x) => x !== r);
        const remainingPerms = new Set<Permission>();
        newRoles.forEach((remainingRole) => {
          (rolePermissions[remainingRole] || []).forEach((p) =>
            remainingPerms.add(p)
          );
        });
        newPerms = newPerms.filter(
          (p) => remainingPerms.has(p) || !rolePermissions[r].includes(p)
        );
      } else {
        if (prev.length >= 3) {
          alert("Mỗi nhân viên tối đa được gán 3 vai trò.");
          return prev;
        }
        // Thêm role: thêm quyền mặc định của role này vào permissions nếu chưa có
        newRoles = [...prev, r];
        (rolePermissions[r] || []).forEach((p) => {
          if (!newPerms.includes(p)) {
            newPerms.push(p);
          }
        });
      }

      setLocalPermissions(newPerms);
      return newRoles;
    });
  };

  const toggleExtraPermission = (p: Permission) => {
    setLocalPermissions((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const handleSave = async () => {
    if (!selectedUser) return;
    if (!canManage) {
      alert("Bạn không có quyền quản lý phân quyền.");
      return;
    }
    setSaving(true);
    setMsg(null);
    try {
      const payload: any = {
        roles: localRoles,
        permissions: localPermissions,
      };

      const res = await api
        .put(`/employees/${encodeURIComponent(selectedUser.id)}`, payload)
        .catch((err) => {
          console.warn("RBAC update API returned error", err);
          return null;
        });

      const updatedFromServer: User = res?.data
        ? {
            id: String(res.data.id),
            name: res.data.name ?? selectedUser.name,
            role: (res.data.role ??
              (Array.isArray(res.data.roles) && res.data.roles.length
                ? res.data.roles[0]
                : selectedUser.role)) as Role,
            position: res.data.position ?? selectedUser.position,
            email: res.data.email ?? selectedUser.email,
            phone: res.data.phone ?? selectedUser.phone,
            startDate: res.data.start_date
              ? String(res.data.start_date).slice(0, 10)
              : selectedUser.startDate,
            status: res.data.status ?? selectedUser.status,
            dob: res.data.dob
              ? String(res.data.dob).slice(0, 10)
              : selectedUser.dob,
            gender: res.data.gender ?? selectedUser.gender,
            bankAccountNumber:
              res.data.bank_account_number ?? selectedUser.bankAccountNumber,
            bankName: res.data.bank_name ?? selectedUser.bankName,
            profilePictureUrl:
              res.data.profile_picture_url ?? selectedUser.profilePictureUrl,
            profileFileUrl:
              res.data.profile_file_url ?? selectedUser.profileFileUrl,
            hourlyRate: res.data.hourly_rate
              ? Number(res.data.hourly_rate)
              : selectedUser.hourlyRate,
            roles: Array.isArray(res.data.roles)
              ? res.data.roles
              : typeof res.data.roles === "string"
              ? JSON.parse(res.data.roles)
              : localRoles || [],
            permissions: Array.isArray(res.data.permissions)
              ? res.data.permissions
              : typeof res.data.permissions === "string"
              ? JSON.parse(res.data.permissions)
              : localPermissions || [],
          }
        : { ...selectedUser, roles: localRoles, permissions: localPermissions };

      if (updatedFromServer.roles && updatedFromServer.roles.length > 0) {
        updatedFromServer.role = updatedFromServer.roles[0];
      } else if (
        !updatedFromServer.role &&
        updatedFromServer.roles &&
        updatedFromServer.roles.length === 0
      ) {
        updatedFromServer.role = selectedUser.role;
      }

      if (onSaveRoles) {
        try {
          onSaveRoles(updatedFromServer);
        } catch (e) {
          console.warn("onSaveRoles callback threw", e);
        }
      }
      if (onUpdateUser) {
        try {
          onUpdateUser(updatedFromServer);
        } catch (e) {
          console.warn("onUpdateUser callback threw", e);
        }
      }

      // 🔥 Gửi event realtime để các component khác cập nhật
      window.dispatchEvent(
        new CustomEvent("staff:updated", { detail: updatedFromServer })
      );

      setSelectedUser(updatedFromServer);
      setMsg("Lưu phân quyền thành công.");
    } catch (err) {
      console.error("Lưu phân quyền lỗi", err);
      setMsg("Lưu thất bại. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  // UI list of permissions (all unique permissions)
  const allPermissions = useMemo(() => {
    const perms = new Set<Permission>();
    Object.values(rolePermissions).forEach((arr) =>
      arr.forEach((p) => perms.add(p))
    );
    return Array.from(perms) as Permission[];
  }, []);

  // ==============================
  // 🔥 NEW: Lắng nghe realtime "staff:updated" từ hệ thống
  // ==============================
  useEffect(() => {
    const handler = (e: any) => {
      const updated: User = e.detail;
      if (!updated) return;

      // Nếu user đang chọn trùng ID → cập nhật giao diện
      setSelectedUser((prev) =>
        prev && prev.id === updated.id ? updated : prev
      );

      // Gọi lại callback nếu cần cập nhật danh sách staff bên ngoài
      if (onUpdateUser) {
        try {
          onUpdateUser(updated);
        } catch (err) {
          console.warn("onUpdateUser from listener error:", err);
        }
      }
    };

    window.addEventListener("staff:updated", handler);
    return () => window.removeEventListener("staff:updated", handler);
  }, [onUpdateUser]);

  // Helpers: filtered/sorted staff list
  const filteredStaff = useMemo(() => {
    let arr = staff.slice();
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      arr = arr.filter(
        (s) =>
          (s.name || "").toLowerCase().includes(q) ||
          (s.email || "").toLowerCase().includes(q)
      );
    }
    if (roleFilter !== "ALL") {
      arr = arr.filter(
        (s) =>
          (s.roles && s.roles.includes(roleFilter as Role)) ||
          s.role === roleFilter
      );
    }
    if (sortBy === "name")
      arr.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    else arr.sort((a, b) => (a.role || "").localeCompare(b.role || ""));
    return arr;
  }, [staff, searchTerm, roleFilter, sortBy]);

  const resetLocal = useCallback(() => {
    if (!selectedUser) return;
    setLocalRoles(
      selectedUser.roles && selectedUser.roles.length > 0
        ? [...selectedUser.roles]
        : [selectedUser.role]
    );
    setLocalPermissions(
      selectedUser.permissions ? [...selectedUser.permissions] : []
    );
    setMsg(null);
  }, [selectedUser]);

  const getInitials = (name: string): string => {
    if (!name) return "NN";
    return name
      .split(" ")
      .filter((word) => word.length > 0)
      .map((word) => word[0])
      .join("")
      .slice(0, 3)
      .toUpperCase();
  };

  const getDefaultAvatar = (name: string) => {
    const initials = getInitials(name);
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(
      initials
    )}&background=e2e8f0&color=4a5568&size=128`;
  };

  if (!canManage) {
    return (
      <Section title="Tài khoản & Phân quyền" icon={Shield}>
        <div className="p-6 text-gray-600">
          Bạn không có quyền truy cập trang này.
        </div>
      </Section>
    );
  }

  return (
    <Section title="Tài khoản & Phân quyền" icon={Shield}>
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left: staff list */}
        <div className="col-span-1 bg-white p-4 rounded-2xl shadow-lg border border-gray-100 overflow-hidden transition-shadow duration-300 hover:shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h4 className="font-bold text-xl text-gray-900">
                Danh sách nhân sự
              </h4>
              <div className="text-sm text-gray-500 bg-gray-100 px-3 py-1 rounded-full shadow-inner">
                {staff.length}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setSearchTerm("");
                  setRoleFilter("ALL");
                  setSortBy("name");
                }}
                title="Reset filters"
                className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200 text-gray-600 hover:text-gray-900 shadow-sm hover:shadow-md"
              >
                <RefreshCw size={18} />
              </button>
            </div>
          </div>

          <div className="relative mb-4">
            <Search
              size={18}
              className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400"
            />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên hoặc email"
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-300 shadow-inner"
            />
          </div>

          <div className="flex items-center gap-3 mb-4">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="flex-1 text-sm py-3 px-4 bg-white border border-gray-200 rounded-2xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-300 shadow-sm"
            >
              <option value="ALL">Tất cả vai trò</option>
              {ALL_ROLES.filter((r) => r !== "CEO").map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="flex-1 text-sm py-3 px-4 bg-white border border-gray-200 rounded-2xl outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-300 shadow-sm"
            >
              <option value="name">Sắp xếp: Tên</option>
              <option value="role">Sắp xếp: Vai trò</option>
            </select>
          </div>

          <div className="space-y-3 max-h-[64vh] overflow-y-auto pr-2 custom-scrollbar">
            {filteredStaff.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedUser(s)}
                className={`w-full text-left p-4 rounded-2xl flex items-center justify-between transition-all duration-300 hover:shadow-lg hover:bg-gray-50 ${
                  selectedUser?.id === s.id
                    ? "bg-gradient-to-r from-blue-50 to-white border-l-4 border-blue-500 shadow-md"
                    : "bg-white border border-gray-100 shadow-sm"
                }`}
              >
                <div className="flex items-center gap-4">
                  <img
                    src={s.profilePictureUrl || getDefaultAvatar(s.name)}
                    alt={s.name}
                    className="w-12 h-12 rounded-full object-cover shadow-md ring-2 ring-gray-200 transition-transform duration-300 hover:scale-105"
                    onError={(e) =>
                      ((e.target as HTMLImageElement).src = getDefaultAvatar(
                        s.name
                      ))
                    }
                  />
                  <div className="truncate">
                    <div className="font-semibold text-lg text-gray-900 truncate">
                      {s.name}
                    </div>
                    <div className="text-sm text-gray-500 truncate">
                      {s.position || s.role}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400">
                  <div className="hidden md:block truncate w-28">
                    {(s.roles && s.roles.join(", ")) || s.role}
                  </div>
                </div>
              </button>
            ))}

            {filteredStaff.length === 0 && (
              <div className="text-sm text-gray-500 p-6 text-center bg-gray-50 rounded-2xl shadow-inner">
                Không tìm thấy nhân sự
              </div>
            )}
          </div>
        </div>

        {/* Right: details editor */}
        <div className="col-span-3 bg-white p-8 rounded-2xl shadow-lg border border-gray-100 transition-shadow duration-300 hover:shadow-xl">
          {!selectedUser ? (
            <div className="flex flex-col items-center justify-center h-full gap-6 text-gray-500">
              <UserIcon size={64} className="text-gray-300 animate-pulse" />
              <div className="text-2xl font-bold text-gray-800">
                Chọn nhân sự để cấu hình
              </div>
              <div className="text-base text-gray-500 text-center max-w-md">
                Sử dụng cột bên trái để tìm và chọn nhân sự cần chỉnh sửa vai
                trò & quyền.
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="flex items-start gap-6 pb-6 border-b border-gray-100">
                <img
                  src={
                    selectedUser.profilePictureUrl ||
                    getDefaultAvatar(selectedUser.name)
                  }
                  alt={selectedUser.name}
                  className="w-20 h-20 rounded-full object-cover shadow-lg ring-2 ring-gray-200 transition-transform duration-300 hover:scale-105"
                  onError={(e) =>
                    ((e.target as HTMLImageElement).src = getDefaultAvatar(
                      selectedUser.name
                    ))
                  }
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-6">
                    <div>
                      <div className="font-bold text-2xl text-gray-900">
                        {selectedUser.name}
                      </div>
                      <div className="text-base text-gray-500 mt-2">
                        ID: {selectedUser.id} • Chức vụ:{" "}
                        {selectedUser.position || "—"}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-sm text-gray-600 font-semibold">
                        Vai trò chính:{" "}
                      </div>
                      <div className="px-4 py-2 bg-gray-100 rounded-2xl text-base font-bold text-gray-800 shadow-inner">
                        {selectedUser.role}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center flex-wrap gap-3">
                    {(selectedUser.roles && selectedUser.roles.length > 0
                      ? selectedUser.roles
                      : [selectedUser.role]
                    ).map((r) => (
                      <div
                        key={r}
                        className="text-sm bg-blue-50 px-4 py-2 rounded-full border border-blue-200 text-blue-700 font-semibold shadow-sm transition-shadow duration-200 hover:shadow-md"
                      >
                        {r}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <div className="font-bold text-2xl text-gray-900 mb-4">
                  Vai trò (roles) — tối đa 3
                </div>
                <div className="mt-4 flex flex-wrap gap-4">
                  {ALL_ROLES.map((r) => {
                    const disabled = r === "CEO";
                    const checked = localRoles.includes(r);
                    return (
                      <label
                        key={r}
                        className={`flex items-center gap-3 px-6 py-3 border rounded-2xl cursor-pointer select-none transition-all duration-300 hover:shadow-lg ${
                          checked
                            ? "bg-blue-100 border-blue-300 text-blue-800 shadow-md"
                            : "bg-white border-gray-200 text-gray-700"
                        } ${
                          disabled
                            ? "opacity-50 cursor-not-allowed"
                            : "hover:border-blue-400"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          onChange={() => toggleRole(r)}
                          className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 transition-colors duration-200"
                        />
                        <span className="text-base font-semibold">
                          {r}
                          {disabled ? " (không gán)" : ""}
                        </span>
                      </label>
                    );
                  })}
                </div>
                <div className="text-sm text-gray-500 mt-3 italic">
                  Ghi chú: vai trò chính (primary) sẽ lấy từ role[0] để tương
                  thích với phần còn lại của hệ thống.
                </div>
              </div>

              <div>
                <div className="font-bold text-2xl text-gray-900 mb-4">
                  Quyền mặc định từ vai trò
                </div>
                <div className="mt-4 text-base text-gray-700 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {availablePermissionsForSelectedRoles.map((p) => (
                    <div
                      key={p}
                      className="text-sm bg-gray-50 p-4 rounded-2xl border border-gray-200 shadow-sm hover:shadow-md transition-all duration-300 hover:bg-gray-100"
                    >
                      {p}
                    </div>
                  ))}
                  {availablePermissionsForSelectedRoles.length === 0 && (
                    <div className="col-span-full text-base text-gray-500 p-6 bg-gray-50 rounded-2xl text-center shadow-inner">
                      Chưa có quyền mặc định (chọn vai trò để thấy quyền).
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="font-bold text-2xl text-gray-900 mb-4">
                  Quyền bổ sung (bật/tắt)
                </div>
                <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {allPermissions.map((p) => {
                    const fromRole =
                      availablePermissionsForSelectedRoles.includes(p);
                    const checked = localPermissions.includes(p);
                    return (
                      <label
                        key={p}
                        className={`flex items-center gap-3 px-6 py-4 border rounded-2xl transition-all duration-300 hover:shadow-lg ${
                          fromRole
                            ? "bg-green-50 border-green-200"
                            : "bg-white border-gray-200"
                        } hover:border-gray-300`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleExtraPermission(p)}
                          className="w-5 h-5 rounded border-gray-300 text-green-600 focus:ring-green-500 transition-colors duration-200"
                        />
                        <div>
                          <div className="text-base font-semibold text-gray-900">
                            {p}
                          </div>
                          {fromRole && (
                            <div className="text-sm text-green-600">
                              (được cấp bởi vai trò)
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-4 border-t border-gray-100 pt-6">
                <button
                  onClick={resetLocal}
                  className="px-6 py-3 bg-gray-100 rounded-2xl hover:bg-gray-200 text-gray-700 font-semibold transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  Khôi phục
                </button>
                <button
                  onClick={() => setSelectedUser(null)}
                  className="px-6 py-3 bg-white border border-gray-200 rounded-2xl hover:bg-gray-50 text-gray-700 font-semibold transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  Đóng
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-2xl shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-blue-800 transition-all duration-300 font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save size={18} />
                  {saving ? "Đang lưu..." : "Lưu phân quyền"}
                </button>
              </div>

              {msg && (
                <div className="text-base text-green-600 mt-3 font-semibold bg-green-50 p-4 rounded-2xl shadow-inner">
                  {msg}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Section>
  );
};

export default RBACPage;