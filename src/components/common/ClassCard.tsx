import React from "react";
import { UserCircle, User, CalendarDays, Users, Edit } from "lucide-react";
import { ClassInfo } from "../../types";

export const ClassCard = ({ classInfo, onManage, onView } : { classInfo: ClassInfo, onManage: (classInfo: ClassInfo) => void, onView: (classInfo: ClassInfo) => void }) => {
  const studentsCount = (classInfo.students?.length ?? 0);
  const teacherLabel = classInfo.teacher || "-";
  const taLabel = classInfo.ta || "-";
  const courseLabel = (classInfo.courseName || (classInfo as any).courseId) || "Unknown";

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col">
      <div className="flex-grow">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="font-bold text-lg text-green-800 font-mono">{classInfo.classCode}</h3>
            <p className="text-sm text-gray-600">{courseLabel}</p>
          </div>
          <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
            classInfo.status === 'Đang diễn ra' ? 'bg-blue-100 text-blue-800' :
            classInfo.status === 'Sắp khai giảng' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'
          }`}>{classInfo.status}</span>
        </div>

        <div className="mt-4 space-y-2 text-sm text-gray-700">
          <div className="flex items-center gap-2">
            <UserCircle size={16} className="text-gray-500" />
            <span><strong>GV:</strong> {teacherLabel}</span>
          </div>
          {classInfo.ta && (
            <div className="flex items-center gap-2">
              <User size={16} className="text-gray-500" />
              <span><strong>TA:</strong> {taLabel}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-gray-500" />
            <span>{classInfo.schedule || "-"}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users size={16} className="text-gray-500" />
            <span>{studentsCount}/{classInfo.maxStudents ?? 0} học viên</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 border-t pt-4">
        <button onClick={() => onView(classInfo)} className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">Xem chi tiết</button>

        {/* Chỉ còn 1 nút quản lý (không hiển thị nút sửa TKB riêng nữa) */}
        <button onClick={() => onManage(classInfo)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 rounded-md hover:bg-green-700">
          {/* <Edit size={12} /> */}
          Quản lý lớp
        </button>
      </div>
    </div>
  );
};
