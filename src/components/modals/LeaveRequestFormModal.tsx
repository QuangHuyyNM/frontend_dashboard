import React, { useState } from 'react';
import {Modal} from '../common/Modal';
import { LeaveRequest, User } from '../../types';
import { CheckCircle2 } from 'lucide-react';
import { hasPermissions } from '../../utils/rbac';

interface LeaveRequestFormModalProps {
  currentUser: User | null;
  onClose: () => void;
  onSubmit: (request: Omit<LeaveRequest, 'id' | 'employeeId' | 'employeeName' | 'employeeRole' | 'requestedDate'>) => void;
}

const LeaveRequestFormModal = ({ currentUser, onClose, onSubmit }: LeaveRequestFormModalProps) => {
  const today = new Date().toISOString().slice(0, 10);
  const [formData, setFormData] = useState({
    leaveType: 'Nghỉ phép năm' as LeaveRequest['leaveType'],
    startDate: today,
    endDate: today,
    reason: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.startDate || !formData.endDate || !formData.reason) {
      alert('Vui lòng điền đầy đủ các trường bắt buộc.');
      return;
    }
    if (new Date(formData.startDate) > new Date(formData.endDate)) {
      alert('Ngày bắt đầu không được lớn hơn ngày kết thúc.');
      return;
    }
    onSubmit(formData);
    onClose();
  };

  return (
    <Modal title="Tạo Đơn Xin Nghỉ" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Loại nghỉ phép</label>
            <select
              name="leaveType"
              value={formData.leaveType}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="Nghỉ phép năm">Nghỉ phép năm</option>
              <option value="Nghỉ ốm">Nghỉ ốm</option>
              <option value="Nghỉ không lương">Nghỉ không lương</option>
              <option value="Chế độ">Chế độ</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Ngày bắt đầu</label>
            <input
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Ngày kết thúc</label>
            <input
              type="date"
              name="endDate"
              value={formData.endDate}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Lý do</label>
            <textarea
              name="reason"
              value={formData.reason}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
              rows={4}
            />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3 border-t pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-semibold"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-semibold"
          >
            <CheckCircle2 size={16} />
            Gửi đơn
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default LeaveRequestFormModal;