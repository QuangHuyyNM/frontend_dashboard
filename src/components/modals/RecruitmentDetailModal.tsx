// src/components/modals/RecruitmentDetailModal.tsx
import React from "react";
import { Modal } from "../common/Modal";
import { Recruitment } from "../../types";
import { User, Briefcase, Phone, Mail, FileText, CheckCircle, XCircle, Clock } from "lucide-react";

interface Props {
  recruitment: Recruitment;
  onClose: () => void;
}

// Helper component để hiển thị thông tin nhất quán
const InfoRow = ({ icon: Icon, label, value }: { icon: React.ElementType, label: string, value?: string | null }) => (
    <div className="flex items-start">
        <Icon className="w-4 h-4 mr-3 mt-1 flex-shrink-0 text-gray-500" />
        <div className="flex flex-col">
            <span className="text-sm font-medium text-gray-500">{label}</span>
            <span className="text-base text-gray-800 font-semibold">{value || "—"}</span>
        </div>
    </div>
);

// Helper component để hiển thị badge trạng thái
const StatusBadge = ({ status }: { status: string }) => {
    let colorClasses = "bg-gray-100 text-gray-800";
    let Icon = Clock;
    switch (status) {
        case 'Mới':
            colorClasses = "bg-blue-100 text-blue-800";
            Icon = Clock;
            break;
        case 'Phỏng vấn':
            colorClasses = "bg-yellow-100 text-yellow-800";
            Icon = User;
            break;
        case 'Đã duyệt':
        case 'Trúng tuyển':
            colorClasses = "bg-green-100 text-green-800";
            Icon = CheckCircle;
            break;
        case 'Từ chối':
        case 'Loại':
            colorClasses = "bg-red-100 text-red-800";
            Icon = XCircle;
            break;
    }
    return (
        <div className={`flex items-center gap-2 px-3 py-1.5 text-sm font-semibold rounded-lg ${colorClasses}`}>
            <Icon size={16} />
            <span>{status}</span>
        </div>
    );
};


const RecruitmentDetailModal = ({ recruitment, onClose }: Props) => (
  <Modal title={`Chi tiết ứng viên`} onClose={onClose}>
    <div className="space-y-6 p-2">
        {/* Thông tin chính */}
        <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex-shrink-0">
                <div className="w-24 h-24 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                    <User size={48} />
                </div>
            </div>
            <div className="text-center sm:text-left">
                <h3 className="text-2xl font-bold text-gray-900">{recruitment.name}</h3>
                <p className="text-md text-gray-600 mt-1">{recruitment.position}</p>
            </div>
        </div>

        {/* Thông tin chi tiết */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            <InfoRow icon={Phone} label="Số điện thoại" value={recruitment.phone} />
            <InfoRow icon={Mail} label="Email" value={recruitment.email} />
        </div>
        
        <div className="border-t pt-4">
            <div className="flex items-center gap-4">
                <span className="text-sm font-medium text-gray-500">Trạng thái:</span>
                <StatusBadge status={recruitment.status} />
            </div>
        </div>

        {recruitment.note && (
            <div className="border-t pt-4">
                <InfoRow icon={FileText} label="Ghi chú" value={null} />
                <div className="mt-2 pl-7 text-sm text-gray-700 bg-gray-50 p-3 rounded-md border">
                    <p style={{ whiteSpace: 'pre-wrap' }}>{recruitment.note}</p>
                </div>
            </div>
        )}

    </div>
  </Modal>
);

export default RecruitmentDetailModal;