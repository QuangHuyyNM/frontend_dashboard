// src/components/dashboard/HREmployeesPage.tsx
import React, { useEffect, useState } from "react";
import { Users, UserPlus, Search, Trash2, Edit } from "lucide-react";
import { Section } from "../common/Section";
import { User } from "../../types";
import { hasPermissions } from "../../utils/rbac";
import employeeService from "../../services/employeeService";
import EmployeeAddModal from "../modals/EmployeeAddModal";
import EmployeeEditModal from "../modals/EmployeeEditModal";
import EmployeeDeleteModal from "../modals/EmployeeDeleteModal";
import EmployeeDetailModal from "../modals/EmployeeDetailModal";

interface HREmployeesPageProps {
  staff?: User[];
  currentUser: User | null;
  onAddEmployee?: (u: User) => Promise<boolean>;
  onUpdateEmployee?: (u: User) => Promise<void>;
  onDeleteEmployee?: (id: string) => Promise<void>;
}

export const HREmployeesPage = ({
  staff: staffProp,
  currentUser,
  onAddEmployee,
  onUpdateEmployee,
  onDeleteEmployee,
}: HREmployeesPageProps) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% (CẬP NHẬT ĐỒNG BỘ) -----
  const [staff, setStaff] = useState<User[]>(staffProp ?? []);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [modalState, setModalState] = useState<{
    type: string | null;
    data: User | null;
  }>({ type: null, data: null });
  const [nextId, setNextId] = useState(1);

  useEffect(() => {
    if (staff.length > 0) {
      const maxId = staff.reduce((max, emp) => {
        const num = parseInt((emp.id || "RTE0").replace(/^RTE/, ""), 10);
        return !isNaN(num) && num > max ? num : max;
      }, 0);
      setNextId(maxId + 1);
    } else {
      setNextId(1);
    }
  }, [staff]);

  useEffect(() => {
    let mounted = true;
    const fetchData = async () => {
      setLoading(true);
      try {
        const data = await employeeService.getEmployees();
        console.log("Fetched employee data:", data);
        if (mounted) {
          // defensive: ensure array
          if (Array.isArray(data)) setStaff(data);
          else if (data && Array.isArray((data as any).data))
            setStaff((data as any).data);
        }
      } catch (err) {
        console.error("Error loading employees:", err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (!Array.isArray(staffProp) || staffProp.length === 0) {
      fetchData();
    } else if (mounted) {
      setStaff(staffProp);
    }

    return () => {
      mounted = false;
    };
  }, [staffProp, employeeService]);

  const handleAddEmployee = async (newEmployee: User): Promise<boolean> => {
    try {
      const result = await (onAddEmployee
        ? onAddEmployee(newEmployee)
        : employeeService.createEmployee(newEmployee));
      if (result) {
        // Fetch lại dữ liệu sau khi thêm để đảm bảo đồng bộ
        const data = await employeeService.getEmployees();
        setStaff(Array.isArray(data) ? data : (data as any).data || []);
        setModalState({ type: null, data: null });
        return true;
      }
      return false;
    } catch (err) {
      console.error("Error adding employee:", err);
      return false;
    }
  };

  const handleUpdateEmployee = async (updated: User): Promise<void> => {
    try {
      const payload = { ...updated, status: updated.status || "ACTIVE" }; // Đảm bảo status luôn có
      await (onUpdateEmployee
        ? onUpdateEmployee(payload)
        : employeeService.updateEmployee(updated.id, payload));
      // Fetch lại dữ liệu sau khi cập nhật để sync state
      const data = await employeeService.getEmployees();
      setStaff(Array.isArray(data) ? data : (data as any).data || []);
      console.log("Updated employee data:", updated);
      setModalState({ type: null, data: null });
    } catch (err) {
      console.error("Error updating employee:", err);
      throw err;
    }
  };

  const handleConfirmDelete = async (id: string): Promise<boolean> => {
    try {
      await (onDeleteEmployee
        ? onDeleteEmployee(id)
        : employeeService.deleteEmployee(id));
      // Fetch lại dữ liệu sau khi xóa để đảm bảo đồng bộ
      const data = await employeeService.getEmployees();
      setStaff(Array.isArray(data) ? data : (data as any).data || []);
      setModalState({ type: null, data: null });
      return true;
    } catch (err) {
      console.error("Error deleting employee:", err);
      return false;
    }
  };

  const getNextEmployeeId = () => `RTE${String(nextId).padStart(3, "0")}`;

  const filteredStaff = staff.filter(
    (e) =>
      (e.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (e.id || "").toLowerCase().includes(search.toLowerCase()) ||
      (e.role || "").toLowerCase().includes(search.toLowerCase())
  );

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="p-6 md:p-8 bg-gradient-to-b from-white to-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-6">
        <div className="flex items-start gap-4">
          <div className="bg-gradient-to-br from-indigo-600 to-emerald-500 text-white rounded-xl p-3 shadow-lg">
            <Users size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900">
              Hồ sơ nhân sự
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Quản lý, tìm kiếm và chỉnh sửa thông tin nhân viên
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-96">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={16}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên, mã NV, vai trò..."
              className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg shadow-sm focus:ring-2 focus:ring-indigo-400 focus:border-indigo-400 bg-white"
            />
          </div>

          {hasPermissions(currentUser, ["EDIT_HR"]) && (
            <button
              onClick={() => setModalState({ type: "addEmployee", data: null })}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg shadow hover:scale-[1.01] transition-transform"
            >
              <UserPlus size={16} /> Thêm nhân sự
            </button>
          )}
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[900px]">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
              <tr>
                <th className="py-3 px-6">Mã NV</th>
                <th className="py-3 px-6">Họ & Tên</th>
                <th className="py-3 px-6">Chức danh</th>
                <th className="py-3 px-6">Vai trò</th>
                <th className="py-3 px-6 text-center">Trạng thái</th>
                <th className="py-3 px-6 text-center">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-500">
                    Đang tải dữ liệu nhân sự...
                  </td>
                </tr>
              ) : filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-gray-500">
                    <h3 className="font-semibold text-gray-700">
                      Không tìm thấy nhân sự
                    </h3>
                    <p className="mt-1">
                      Hãy thử một từ khóa khác hoặc thêm nhân sự mới.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredStaff.map((employee) => {
                  // defensive: position may be undefined from some responses -> fallback to role
                  const positionDisplay =
                    employee.position ||
                    (employee as any).position ||
                    (employee.role ? `${employee.role}` : "—");
                  return (
                    <tr
                      key={employee.id}
                      onClick={() =>
                        setModalState({ type: "viewEmployee", data: employee })
                      }
                      className="hover:bg-gray-50 cursor-pointer"
                    >
                      <td className="py-4 px-6 font-mono text-gray-700">
                        {employee.id}
                      </td>

                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gray-100 overflow-hidden">
                            {employee.profilePictureUrl ? (
                              // eslint-disable-next-line jsx-a11y/img-redundant-alt
                              <img
                                src={employee.profilePictureUrl}
                                alt="avatar"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-sm font-semibold text-gray-600">
                                {(employee.name || "–")
                                  .split(" ")
                                  .slice(-1)[0]
                                  ?.slice(0, 2)
                                  .toUpperCase()}
                              </span>
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">
                              {employee.name}
                            </div>
                            <div className="text-xs text-gray-500">
                              {employee.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-gray-700">
                        {/* tooltip to reveal long titles */}
                        <div
                          className="truncate max-w-[220px]"
                          title={positionDisplay || ""}
                        >
                          {positionDisplay}
                        </div>
                      </td>

                      <td className="py-4 px-6 text-gray-600">
                        {employee.roles && (employee.roles as any[]).length > 0
                          ? (employee.roles as any[])[0]
                          : employee.role}
                      </td>

                      <td className="py-4 px-6 text-center">
                        <span
                          className={`inline-flex items-center gap-2 px-3 py-0.5 text-xs font-semibold rounded-full ${
                            (employee.status || "ACTIVE") === "ACTIVE"
                              ? "bg-green-100 text-green-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {(employee.status || "ACTIVE") === "ACTIVE"
                            ? "Hoạt động"
                            : "Tạm ngưng"}
                        </span>
                      </td>

                      <td className="py-4 px-6">
                        <div
                          className="flex items-center justify-center gap-3"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() =>
                              setModalState({
                                type: "editEmployee",
                                data: employee,
                              })
                            }
                            className="p-2 rounded-md hover:bg-gray-100"
                            title="Chỉnh sửa"
                          >
                            <Edit size={16} className="text-indigo-600" />
                          </button>
                          <button
                            onClick={() =>
                              setModalState({
                                type: "deleteEmployee",
                                data: employee,
                              })
                            }
                            className="p-2 rounded-md hover:bg-gray-100"
                            title="Xóa"
                          >
                            <Trash2 size={16} className="text-red-600" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals Section */}
      {modalState.type === "viewEmployee" && modalState.data && (
        <EmployeeDetailModal
          employee={modalState.data}
          currentUser={currentUser}
          onClose={() => setModalState({ type: null, data: null })}
          onEdit={() =>
            setModalState({ type: "editEmployee", data: modalState.data })
          }
          onDelete={() =>
            setModalState({ type: "deleteEmployee", data: modalState.data })
          }
          onPictureUpdate={(id, url) =>
            handleUpdateEmployee({
              ...modalState.data,
              id,
              profilePictureUrl: url,
            } as User)
          }
        />
      )}
      {modalState.type === "addEmployee" && (
        <EmployeeAddModal
          onClose={() => setModalState({ type: null, data: null })}
          onSave={handleAddEmployee}
          nextId={getNextEmployeeId()}
        />
      )}
      {modalState.type === "editEmployee" && modalState.data && (
        <EmployeeEditModal
          employee={modalState.data}
          onClose={() => setModalState({ type: null, data: null })}
          onSave={handleUpdateEmployee}
        />
      )}
      {modalState.type === "deleteEmployee" && modalState.data && (
        <EmployeeDeleteModal
          employee={modalState.data}
          onClose={() => setModalState({ type: null, data: null })}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
};

export default HREmployeesPage;
