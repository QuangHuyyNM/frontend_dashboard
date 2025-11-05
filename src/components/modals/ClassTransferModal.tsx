// src/components/modals/ClassTransferModal.tsx
import React, { useMemo, useState } from 'react';
import { Repeat2 } from 'lucide-react';
import {Modal} from '../common/Modal';
import { Student, ClassInfo } from '../../types';

interface ClassTransferModalProps {
  student: Student;
  fromClass: ClassInfo;
  allClasses: ClassInfo[];
  onClose: () => void;
  onConfirmTransfer: (studentId: string, fromClassCode: string, toClassCode: string) => void;
}

const ClassTransferModal = ({ student, fromClass, allClasses, onClose, onConfirmTransfer }: ClassTransferModalProps) => {
  const availableClasses = useMemo(() => 
    allClasses.filter(c => 
      c.classCode !== fromClass.classCode && 
      c.students.length < c.maxStudents
    ), [allClasses, fromClass]);

  const [toClassCode, setToClassCode] = useState(availableClasses[0]?.classCode || '');

  const handleConfirm = () => {
    if (!toClassCode) {
      alert("Vui lòng chọn lớp để chuyển đến.");
      return;
    }
    onConfirmTransfer(student.id, fromClass.classCode, toClassCode);
  };

  return (
    <Modal title="Chuyển lớp cho học viên" onClose={onClose}>
      <div className="space-y-4">
        <div className="p-4 bg-gray-50 rounded-lg border">
          <p className="text-sm text-gray-600">Học viên</p>
          <p className="font-semibold text-lg text-gray-800">{student.name}</p>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <p className="text-sm text-gray-600">Từ lớp</p>
            <p className="font-semibold text-lg text-yellow-800">{fromClass.classCode}</p>
          </div>
          <div className="p-4 bg-green-50 rounded-lg border border-green-200">
            <p className="text-sm text-gray-600">Đến lớp</p>
            <select 
              value={toClassCode} 
              onChange={e => setToClassCode(e.target.value)} 
              className="w-full mt-1 p-2 border border-gray-300 rounded-md bg-white font-semibold text-lg text-green-800"
            >
              {availableClasses.length > 0 ? 
                availableClasses.map(c => <option key={c.classCode} value={c.classCode}>{c.classCode} - {c.courseName}</option>) :
                <option value="">Không có lớp phù hợp</option>
              }
            </select>
          </div>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3 border-t pt-4">
        <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 font-semibold">Hủy</button>
        <button 
          onClick={handleConfirm} 
          disabled={!toClassCode}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold disabled:bg-gray-400"
        >
          <Repeat2 size={16} />
          Xác nhận chuyển
        </button>
      </div>
    </Modal>
  );
};

export default ClassTransferModal;