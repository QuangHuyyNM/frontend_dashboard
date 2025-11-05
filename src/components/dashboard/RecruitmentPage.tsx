// src/components/dashboard/RecruitmentPage.tsx
import React, { useEffect, useState } from "react";
import { PlusCircle, Edit, Trash2, Eye, UserSearch, Search } from "lucide-react";
import { Section } from "../common/Section";
import api from "../../services/axiosClient";
import { Recruitment } from "../../types";
import RecruitmentDetailModal from "../modals/RecruitmentDetailModal";
import RecruitmentFormModal from "../modals/RecruitmentFormModal";

interface RecruitmentPageProps {
  currentUser: any;
}

// Component con để hiển thị badge trạng thái cho đẹp
const StatusBadge = ({ status }: { status: string }) => {
    let colorClasses = "bg-gray-100 text-gray-800"; // Mặc định
    switch (status) {
        case 'Mới':
            colorClasses = "bg-blue-100 text-blue-800";
            break;
        case 'Phỏng vấn':
            colorClasses = "bg-yellow-100 text-yellow-800";
            break;
        case 'Đã duyệt':
            colorClasses = "bg-green-100 text-green-800";
            break;
        case 'Từ chối':
            colorClasses = "bg-red-100 text-red-800";
            break;
    }
    return (
        <span className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${colorClasses}`}>
            {status}
        </span>
    );
};


export const RecruitmentPage = ({ currentUser }: RecruitmentPageProps) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const [recruitments, setRecruitments] = useState<Recruitment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(""); // Thêm state cho tìm kiếm

  const [modalState, setModalState] = useState<{ type: string | null; data: any | null }>({
    type: null,
    data: null,
  });

  const fetchRecruitments = async () => {
    setLoading(true);
    try {
      const res = await api.get("/recruitments");
      setRecruitments(res.data || []);
      setError(null);
    } catch (err: any) {
      console.error("Lỗi tải danh sách ứng viên:", err);
      setError(err?.response?.data?.message || err.message || "Không thể tải danh sách");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecruitments();
  }, []);

  const handleAddRecruitment = async (newRecruitment: Recruitment) => {
    try {
      const res = await api.post("/recruitments", newRecruitment);
      const created = res.data || newRecruitment;
      setRecruitments((prev) => [created, ...prev]);
      setModalState({ type: null, data: null });
    } catch (err: any) {
      console.error("Lỗi thêm ứng viên:", err);
      const msg = err?.response?.data?.message || err.message || "Lỗi server";
      alert(`❌ Lỗi khi thêm ứng viên: ${msg}`);
    }
  };

  const handleUpdateRecruitment = async (updated: Recruitment) => {
    try {
      const res = await api.put(`/recruitments/${encodeURIComponent(updated.id)}`, updated);
      const updatedRec = res.data || updated;
      setRecruitments((prev) =>
        prev.map((r) => (r.id === updatedRec.id ? { ...r, ...updatedRec } : r))
      );
      setModalState({ type: null, data: null });
    } catch (err: any) {
      console.error("Lỗi cập nhật ứng viên:", err);
      const msg = err?.response?.data?.message || err.message || "Lỗi server";
      alert(`❌ Cập nhật thất bại: ${msg}`);
    }
  };

  const handleDeleteRecruitment = async (id: string) => {
    if (!window.confirm("Bạn có chắc muốn xóa hồ sơ ứng viên này?")) return;
    try {
      await api.delete(`/recruitments/${encodeURIComponent(id)}`);
      setRecruitments((prev) => prev.filter((r) => r.id !== id));
    } catch (err: any) {
      console.error("Lỗi xóa ứng viên:", err);
      const msg = err?.response?.data?.message || err.message || "Lỗi server";
      alert(`❌ Xóa thất bại: ${msg}`);
    }
  };

  const filteredRecruitments = recruitments.filter(r => 
    (r.name || "").toLowerCase().includes(search.toLowerCase()) ||
    (r.position || "").toLowerCase().includes(search.toLowerCase()) ||
    (r.phone || "").toLowerCase().includes(search.toLowerCase())
  );
  
  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <UserSearch size={28} />
                Quản lý tuyển dụng
            </h1>
            <p className="text-gray-500 mt-1">Theo dõi và quản lý hồ sơ các ứng viên tiềm năng.</p>
        </div>
      </div>

      {/* Control Bar: Search & Add Button */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row items-center gap-4">
        <div className="relative w-full md:flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Tìm theo tên, vị trí, SĐT..." 
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>
        <button 
          onClick={() => setModalState({ type: "add", data: null })} 
          className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          <PlusCircle size={16} /> Thêm ứng viên
        </button>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
            <tr>
              <th scope="col" className="py-3 px-6 text-left">Tên ứng viên</th>
              <th scope="col" className="py-3 px-6 text-left">Vị trí ứng tuyển</th>
              <th scope="col" className="py-3 px-6 text-left">Số điện thoại</th>
              <th scope="col" className="py-3 px-6 text-center">Trạng thái</th>
              <th scope="col" className="py-3 px-6 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={5} className="py-16 text-center text-gray-500">Đang tải danh sách ứng viên...</td></tr>
            ) : filteredRecruitments.length === 0 ? (
                <tr><td colSpan={5} className="py-16 text-center text-gray-500">
                    <h3 className="font-semibold text-gray-700">Không tìm thấy ứng viên</h3>
                    <p className="mt-1">Không có ứng viên nào phù hợp với từ khóa tìm kiếm.</p>
                </td></tr>
            ) : (
              filteredRecruitments.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-6 font-medium text-gray-900">{r.name}</td>
                  <td className="py-4 px-6 text-gray-700">{r.position}</td>
                  <td className="py-4 px-6 text-gray-700">{r.phone}</td>
                  <td className="py-4 px-6 text-center">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                        <button 
                            onClick={() => setModalState({ type: "view", data: r })}
                            className="flex items-center justify-center w-8 h-8 rounded-full text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                            title="Xem chi tiết"
                        >
                            <Eye size={16} />
                        </button>
                        <button 
                            onClick={() => setModalState({ type: "edit", data: r })}
                            className="flex items-center justify-center w-8 h-8 rounded-full text-blue-600 bg-blue-100 hover:bg-blue-200 transition-colors"
                            title="Chỉnh sửa"
                        >
                            <Edit size={16} />
                        </button>
                        <button 
                            onClick={() => handleDeleteRecruitment(r.id)}
                            className="flex items-center justify-center w-8 h-8 rounded-full text-red-600 bg-red-100 hover:bg-red-200 transition-colors"
                            title="Xóa"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modals Section */}
      {modalState.type === "add" && (
        <RecruitmentFormModal
          onClose={() => setModalState({ type: null, data: null })}
          onSave={handleAddRecruitment}
        />
      )}
      {modalState.type === "edit" && modalState.data && (
        <RecruitmentFormModal
          initialData={modalState.data}
          onClose={() => setModalState({ type: null, data: null })}
          onSave={handleUpdateRecruitment}
        />
      )}
      {modalState.type === "view" && modalState.data && (
        <RecruitmentDetailModal
          recruitment={modalState.data}
          onClose={() => setModalState({ type: null, data: null })}
        />
      )}
    </div>
  );
};