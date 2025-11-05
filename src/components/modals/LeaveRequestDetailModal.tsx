import React from 'react';
import {Modal} from '../common/Modal';
import { LeaveRequest, User } from '../../types';
import { CheckCircle2, XCircle } from 'lucide-react';
import { hasPermissions } from '../../utils/rbac';
import {LeaveRequestStatusBadge} from '../common/LeaveRequestStatusBadge';

interface LeaveRequestDetailModalProps {
  request: LeaveRequest;
  onClose: () => void;
  onApprove: (requestId: string) => void;
  onReject: (requestId: string) => void;
  currentUser: User | null;
}

const LeaveRequestDetailModal = ({ request, onClose, onApprove, onReject, currentUser }: LeaveRequestDetailModalProps) => {
  const canApprove = hasPermissions(currentUser, ['APPROVE_LEAVE']);

  return (
    <Modal title={`Chi tiết đơn nghỉ: ${request.employeeName}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-600">Mã nhân viên</p>
            <p className="font-medium text-gray-800">{request.employeeId}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Vai trò</p>
            <p className="font-medium text-gray-800">{request.employeeRole}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Loại nghỉ phép</p>
            <p className="font-medium text-gray-800">{request.leaveType}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Trạng thái</p>
            <LeaveRequestStatusBadge status={request.status} />
          </div>
          <div>
            <p className="text-sm text-gray-600">Ngày bắt đầu</p>
            <p className="font-medium text-gray-800">{new Date(request.startDate).toLocaleDateString('vi-VN')}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Ngày kết thúc</p>
            <p className="font-medium text-gray-800">{new Date(request.endDate).toLocaleDateString('vi-VN')}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Ngày gửi đơn</p>
            <p className="font-medium text-gray-800">{new Date(request.requestedDate).toLocaleDateString('vi-VN')}</p>
          </div>
          <div className="md:col-span-2">
            <p className="text-sm text-gray-600">Lý do</p>
            <p className="font-medium text-gray-800">{request.reason}</p>
          </div>
        </div>
        {canApprove && request.status === 'Chờ duyệt' && (
          <div className="mt-6 flex justify-end gap-3 border-t pt-4">
            <button
              onClick={() => onReject(request.id)}
              className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold"
            >
              <XCircle size={16} />
              Từ chối
            </button>
            <button
              onClick={() => onApprove(request.id)}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
            >
              <CheckCircle2 size={16} />
              Duyệt
            </button>
          </div>
        )}
        <div className="mt-6 flex justify-end gap-3 border-t pt-4">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-semibold"
          >
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default LeaveRequestDetailModal;