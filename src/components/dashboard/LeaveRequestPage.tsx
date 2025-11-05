import React, { useState, useMemo } from "react";
import { ClipboardCheck, Eye, Check, X } from "lucide-react";
import { Section } from "../common/Section";
import { LeaveRequestStatusBadge } from "../common/LeaveRequestStatusBadge";
import { LeaveRequest, User } from "../../types";
import { hasPermissions } from "../../utils/rbac";

interface LeaveRequestPageProps {
  requests: LeaveRequest[];
  onViewDetails: (request: LeaveRequest) => void;
  onApprove: (requestId: string) => void;
  onDeny: (requestId: string) => void;
  currentUser: User | null;
  loading?: boolean; // Thêm prop loading để hiển thị trạng thái tải
}

const STATUS_OPTIONS = [
    { value: 'all', label: 'Tất cả' },
    { value: 'Chờ duyệt', label: 'Chờ duyệt' },
    { value: 'Đã duyệt', label: 'Đã duyệt' },
    { value: 'Bị từ chối', label: 'Bị từ chối' },
];

export const LeaveRequestPage = ({ 
  requests, 
  onViewDetails, 
  onApprove, 
  onDeny, 
  currentUser,
  loading = false, 
}: LeaveRequestPageProps) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'all') return requests;
    return requests.filter(r => r.status === statusFilter);
  }, [requests, statusFilter]);

  const canApprove = hasPermissions(currentUser, ['APPROVE_LEAVE']);

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <ClipboardCheck size={28} />
                Quản lý đơn nghỉ phép
            </h1>
            <p className="text-gray-500 mt-1">Xem xét và phê duyệt các yêu cầu nghỉ phép của nhân sự.</p>
        </div>
      </div>
      
      {/* Filter Tabs */}
      <div className="bg-white p-2 rounded-lg shadow-sm border border-gray-200 mb-6 flex items-center gap-2">
        <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-md">
            {STATUS_OPTIONS.map(option => (
                <button
                    key={option.value}
                    onClick={() => setStatusFilter(option.value)}
                    className={`px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
                        statusFilter === option.value
                            ? 'bg-white shadow text-blue-600'
                            : 'text-gray-600 hover:bg-gray-200'
                    }`}
                >
                    {option.label}
                </button>
            ))}
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
            <tr>
              <th scope="col" className="py-3 px-6 text-left">Nhân sự</th>
              <th scope="col" className="py-3 px-6 text-left">Loại đơn</th>
              <th scope="col" className="py-3 px-6 text-left">Thời gian nghỉ</th>
              <th scope="col" className="py-3 px-6 text-center">Trạng thái</th>
              <th scope="col" className="py-3 px-6 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {loading ? (
              <tr><td colSpan={5} className="py-16 text-center text-gray-500">Đang tải danh sách đơn...</td></tr>
            ) : filteredRequests.length === 0 ? (
                <tr><td colSpan={5} className="py-16 text-center text-gray-500">
                    <h3 className="font-semibold text-gray-700">Không có đơn nghỉ phép</h3>
                    <p className="mt-1">Không có đơn nào phù hợp với bộ lọc hiện tại.</p>
                </td></tr>
            ) : (
              filteredRequests.map(req => (
                <tr key={req.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 px-6">
                    <div className="font-medium text-gray-900">{req.employeeName}</div>
                    <div className="text-xs text-gray-500">{req.employeeRole}</div>
                  </td>
                  <td className="py-4 px-6 text-gray-700">{req.leaveType}</td>
                  <td className="py-4 px-6 text-gray-700 whitespace-nowrap">
                    {new Date(req.startDate).toLocaleDateString('vi-VN')} - {new Date(req.endDate).toLocaleDateString('vi-VN')}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex justify-center">
                        <LeaveRequestStatusBadge status={req.status} />
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => onViewDetails(req)} 
                        className="flex items-center justify-center w-8 h-8 rounded-full text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                        title="Xem chi tiết"
                      >
                        <Eye size={16} />
                      </button>
                      {canApprove && req.status === 'Chờ duyệt' && (
                        <>
                          <button 
                            onClick={() => onApprove(req.id)} 
                            className="flex items-center justify-center w-8 h-8 rounded-full text-green-600 bg-green-100 hover:bg-green-200 transition-colors"
                            title="Duyệt đơn"
                          >
                            <Check size={16} />
                          </button>
                          <button 
                            onClick={() => onDeny(req.id)} 
                            className="flex items-center justify-center w-8 h-8 rounded-full text-red-600 bg-red-100 hover:bg-red-200 transition-colors"
                            title="Từ chối đơn"
                          >
                            <X size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};