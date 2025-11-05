// src/components/dashboard/TakeAttendanceView.tsx
import React, { useMemo, useState } from "react";
import { ArrowLeft, Save, Check, X, Clock, UserMinus } from "lucide-react";
import { ClassForAttendance, AttendanceStatus } from "../../types";

interface TakeAttendanceViewProps {
  classData: ClassForAttendance;
  onBack: () => void;
  onSave: (records: Record<string, AttendanceStatus>) => void;
}

// Helper component để hiển thị nút trạng thái
const StatusButton = ({ status, currentStatus, onClick }: { status: AttendanceStatus, currentStatus: AttendanceStatus, onClick: () => void }) => {
    const isActive = status === currentStatus;
    let styles = "";
    let Icon = Clock;

    switch (status) {
        case "Present":
            styles = isActive ? "bg-green-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-green-100";
            Icon = Check;
            break;
        case "Absent":
            styles = isActive ? "bg-red-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-red-100";
            Icon = X;
            break;
        case "Late":
            styles = isActive ? "bg-yellow-500 text-white" : "bg-gray-100 text-gray-700 hover:bg-yellow-100";
            Icon = Clock;
            break;
        case "Excused":
            styles = isActive ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-blue-100";
            Icon = UserMinus;
            break;
        default: // Not Set
            styles = isActive ? "bg-gray-400 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200";
            Icon = Clock; // Hoặc một icon khác
            break;
    }
    
    // Đổi tên "Not Set" thành "Chưa điểm danh" cho dễ hiểu
    const label = status === 'Not Set' ? 'Chờ' : 
                  status === 'Present' ? 'Có mặt' :
                  status === 'Absent' ? 'Vắng' :
                  status === 'Late' ? 'Trễ' : 'Có phép';

    return (
        <button onClick={onClick} className={`flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${styles}`}>
            <Icon size={14} />
            <span>{label}</span>
        </button>
    );
};

export const TakeAttendanceView: React.FC<TakeAttendanceViewProps> = ({ classData, onBack, onSave }) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const initial = useMemo(() => {
    const out: Record<string, AttendanceStatus> = {};
    (classData?.students || []).forEach((s: any) => {
      out[s.id] = (s as any).attendanceStatus || "Not Set";
    });
    return out;
  }, [classData]);

  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, AttendanceStatus>>(initial);

  const updateStatus = (studentId: string, status: AttendanceStatus) => {
    setAttendanceRecords(prev => ({ ...prev, [studentId]: status }));
  };

  const handleSave = () => {
    if (!attendanceRecords || Object.keys(attendanceRecords).length === 0) {
      console.warn("TakeAttendanceView.handleSave: no attendance records to save");
      return;
    }
    onSave(attendanceRecords);
  };

  const statusOptions: AttendanceStatus[] = ["Present", "Absent", "Late", "Excused"];

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-4 rounded-lg shadow-sm border flex items-center justify-between">
        <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-gray-900 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors">
          <ArrowLeft size={18} />
          Quay lại danh sách
        </button>

        <div className="text-center">
          <h3 className="text-xl font-bold text-gray-800">{classData.courseName} — {classData.classCode}</h3>
          <p className="text-sm text-gray-500">{classData.date ?? ""} {classData.time ? `| ${classData.time}` : ""}</p>
        </div>

        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          <Save size={16} />
          Lưu điểm danh
        </button>
      </div>

      {/* Attendance List */}
      <div className="space-y-3">
        {(!classData.students || classData.students.length === 0) ? (
            <div className="py-16 text-center text-gray-500 bg-white rounded-lg border">
                <Users className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-lg font-semibold text-gray-800">Lớp học trống</h3>
                <p className="mt-1 text-sm">Chưa có học viên nào trong lớp này để điểm danh.</p>
            </div>
        ) : (
          classData.students.map(student => (
            <div key={student.id} className="bg-white p-4 rounded-lg shadow-sm border flex flex-col sm:flex-row items-center justify-between gap-4">
              {/* Student Info */}
              <div className="flex items-center gap-4 w-full sm:w-auto">
                <img
                  src={student.profilePictureUrl || `https://ui-avatars.com/api/?name=${student.name}&background=e0e7ff&color=4338ca`}
                  alt={student.name}
                  onError={(e: any) => { e.currentTarget.src = `https://ui-avatars.com/api/?name=${student.name}&background=e0e7ff&color=4338ca`; }}
                  className="w-12 h-12 rounded-full object-cover"
                />
                <div>
                  <p className="font-semibold text-gray-900">{student.name || "—"}</p>
                  <p className="text-xs text-gray-500 font-mono">{student.id}</p>
                </div>
              </div>

              {/* Status Buttons */}
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {statusOptions.map(status => (
                  <StatusButton 
                    key={status} 
                    status={status} 
                    currentStatus={attendanceRecords[student.id] ?? "Not Set"}
                    onClick={() => updateStatus(student.id, status)}
                  />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TakeAttendanceView;