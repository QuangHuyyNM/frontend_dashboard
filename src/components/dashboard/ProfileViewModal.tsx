// src/components/dashboard/ProfileViewModal.tsx
import React from "react";
import { X, Mail, Phone, CalendarDays, UserSquare, Briefcase, FileIcon } from "lucide-react";

type UserMinimal = {
  id: string;
  name: string;
  role: string;
  position?: string;
  email?: string;
  phone?: string;
  startDate?: string;
  dob?: string;
  gender?: string;
  profilePictureUrl?: string;
  profileFileUrl?: string;
};

const DEFAULT_AVATAR = "data:image/svg+xml,..."; // (Giữ nguyên chuỗi SVG của bạn)

// Helper component để hiển thị thông tin nhất quán
const InfoRow = ({ icon: Icon, label, value, isLink = false }: { icon: React.ElementType, label: string, value?: string | null, isLink?: boolean }) => (
    <div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
            <Icon size={14} />
            <span>{label}</span>
        </div>
        {isLink && value ? (
            <a href={value} target="_blank" rel="noreferrer" className="mt-1 block text-sm font-medium text-blue-600 underline hover:text-blue-800">
                Xem file hồ sơ
            </a>
        ) : (
            <p className="mt-1 text-sm font-semibold text-gray-800">{value || "Chưa có"}</p>
        )}
    </div>
);


export default function ProfileViewModal({
  isOpen,
  onClose,
  user,
}: {
  isOpen: boolean;
  onClose: () => void;
  user: UserMinimal;
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-fade-in">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg overflow-hidden transform transition-all animate-slide-up">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gray-50">
          <h3 className="text-lg font-semibold text-gray-800">Hồ sơ nhân sự</h3>
          <button onClick={onClose} className="p-1.5 rounded-full text-gray-500 hover:bg-gray-200 hover:text-gray-800 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Cột trái: Avatar và thông tin chính */}
          <div className="flex flex-col items-center text-center">
            <img
              src={user.profilePictureUrl || DEFAULT_AVATAR}
              alt={user.name}
              onError={(e) => ((e.target as HTMLImageElement).src = DEFAULT_AVATAR)}
              className="w-32 h-32 rounded-full object-cover border-4 border-white shadow-md"
            />
            <h4 className="mt-4 font-bold text-xl text-gray-900">{user.name}</h4>
            <p className="text-sm text-gray-600 mt-1">{user.position || "Administrator"}</p>
            <span className="mt-3 text-xs px-3 py-1 font-semibold rounded-full bg-blue-100 text-blue-800">{user.role}</span>
          </div>

          {/* Cột phải: Thông tin chi tiết */}
          <div className="md:col-span-2 space-y-6">
            <div>
              <h5 className="font-semibold text-gray-700 mb-3 border-b pb-2">Thông tin liên hệ</h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InfoRow icon={Mail} label="Email" value={user.email ?? "admin@local"} />
                <InfoRow icon={Phone} label="Điện thoại" value={user.phone} />
              </div>
            </div>
            <div>
              <h5 className="font-semibold text-gray-700 mb-3 border-b pb-2">Thông tin cá nhân</h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InfoRow icon={CalendarDays} label="Ngày sinh" value={user.dob} />
                <InfoRow icon={Briefcase} label="Ngày vào làm" value={user.startDate} />
                <InfoRow icon={UserSquare} label="Giới tính" value={user.gender} />
                <InfoRow icon={FileIcon} label="Hồ sơ (file)" value={user.profileFileUrl} isLink={true} />
              </div>
            </div>
          </div>
        </div>
        
        {/* Footer */}
        <div className="flex justify-end p-4 bg-gray-50 border-t">
          <button onClick={onClose} className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-200 text-gray-800 hover:bg-gray-300 transition-colors">
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}