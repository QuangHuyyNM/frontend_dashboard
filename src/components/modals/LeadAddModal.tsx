import React, { useState } from 'react';
import {Modal} from '../common/Modal';
import { Lead, User } from '../../types';
import { CheckCircle2 } from 'lucide-react';

interface LeadAddModalProps {
  onClose: () => void;
  onSave: (newLead: Omit<Lead, 'id' | 'lastContacted'>) => void;
  staff: User[];
}

const LeadAddModal = ({ onClose, onSave, staff }: LeadAddModalProps) => {
  const admissionsStaff = staff.filter(s => s.role === 'ADMISSIONS' || s.role === 'CEO');
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    source: 'Facebook' as Lead['source'],
    assignedTo: admissionsStaff[0]?.name || '',
    status: 'Mới' as Lead['status'],
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.assignedTo) {
      alert('Vui lòng điền đầy đủ các trường bắt buộc.');
      return;
    }
    onSave(formData);
    onClose();
  };

  return (
    <Modal title="Thêm Lead Mới" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Tên Lead</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Số điện thoại</label>
            <input
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              required
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Nguồn</label>
            <select
              name="source"
              value={formData.source}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="Facebook">Facebook</option>
              <option value="Website">Website</option>
              <option value="Walk-in">Walk-in</option>
              <option value="Referral">Referral</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Trạng thái</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            >
              <option value="Mới">Mới</option>
              <option value="Đã liên hệ">Đã liên hệ</option>
              <option value="Hẹn test">Hẹn test</option>
              <option value="Đã chốt">Đã chốt</option>
              <option value="Không tiềm năng">Không tiềm năng</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Phân công cho</label>
            <select
              name="assignedTo"
              value={formData.assignedTo}
              onChange={handleChange}
              className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
            >
              {admissionsStaff.map(s => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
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
            Thêm Lead
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default LeadAddModal;