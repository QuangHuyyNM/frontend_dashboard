// src/components/dashboard/AttendancePage.tsx
import React, { useMemo, useState } from "react";
import { Check, X, Clock, ClipboardCheck, CalendarDays, User as UserIcon, Users } from "lucide-react";
import { CheckSquare } from "lucide-react";
import { Section } from "../common/Section";
import { ClassForAttendance, AttendanceStatus, User } from "../../types";
import TakeAttendanceView from "./TakeAttendanceView";

interface AttendancePageProps {
  classesForToday: ClassForAttendance[];
  onUpdateAttendance: (classData: ClassForAttendance, records: Record<string, AttendanceStatus>) => void;
  currentUser: User | null;
}

export const AttendancePage: React.FC<AttendancePageProps> = ({ classesForToday, onUpdateAttendance, currentUser }) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const [selectedClass, setSelectedClass] = useState<ClassForAttendance | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState('all');
  const isTeacherOrTA = currentUser && (currentUser.role === 'TEACHER' || currentUser.role === 'TA');

  const teachers = useMemo(() => {
    const teacherSet = new Set(classesForToday.map(c => c.teacher));
    return ['all', ...Array.from(teacherSet)];
  }, [classesForToday]);

  const filteredClasses = useMemo(() => {
    if (isTeacherOrTA) {
        // Nếu là giáo viên, chỉ hiện lớp của họ
        return classesForToday.filter(c => c.teacher === currentUser.name);
    }
    if (selectedTeacher === 'all') {
      return classesForToday;
    }
    return classesForToday.filter(c => c.teacher === selectedTeacher);
  }, [classesForToday, selectedTeacher, isTeacherOrTA, currentUser]);

  const handleSave = (records: Record<string, AttendanceStatus>) => {
    if (!selectedClass) {
      console.warn("AttendancePage.handleSave: no selectedClass (cannot save).");
      return;
    }
    onUpdateAttendance(selectedClass, records);
    setSelectedClass(null);
  };

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----

  // Giao diện khi đang điểm danh chi tiết
  if (selectedClass) {
    return (
      <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
        <Section title={`Điểm danh lớp: ${selectedClass.classCode}`} icon={CheckSquare}>
          <TakeAttendanceView
            classData={selectedClass}
            onBack={() => setSelectedClass(null)}
            onSave={handleSave}
          />
        </Section>
      </div>
    );
  }

  // Giao diện danh sách các lớp cần điểm danh
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <CheckSquare size={28} />
                Điểm danh hằng ngày
            </h1>
            <p className="text-gray-500 mt-1">Ghi nhận sự có mặt của học viên trong các lớp học hôm nay.</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
        {!isTeacherOrTA && (
          <div className="w-full md:w-auto">
            <select id="teacher-filter-attendance" value={selectedTeacher} onChange={e => setSelectedTeacher(e.target.value)} className="w-full md:w-64 p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
              <option value="all">Tất cả giáo viên</option>
              {teachers.slice(1).map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        )}
        <div className="text-sm font-medium text-gray-600 text-left md:text-right w-full flex items-center gap-2 md:ml-auto">
            <CalendarDays size={16} className="text-gray-400"/>
            <span>{new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      {filteredClasses.length === 0 ? (
        <div className="text-center py-16 p-4 bg-white border rounded-lg shadow-sm">
            <ClipboardCheck className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-lg font-semibold text-gray-800">Không có lớp học</h3>
            <p className="mt-1 text-sm text-gray-500">
                {isTeacherOrTA 
                    ? "Bạn không có lịch dạy nào hôm nay." 
                    : `Không có lớp học nào được lên lịch cho hôm nay ${selectedTeacher !== 'all' ? `của giáo viên ${selectedTeacher}` : ''}.`
                }
            </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredClasses.map(c => (
            <div key={c.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
              <div>
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-lg text-blue-800 font-mono">{c.classCode}</h3>
                    <p className="text-sm text-gray-600 font-medium">{c.courseName}</p>
                  </div>
                  <span className={`px-2 py-1 text-xs font-semibold rounded-full ${ c.status === 'Completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                    {c.status === 'Completed' ? 'Đã điểm danh' : 'Chờ'}
                  </span>
                </div>
                <div className="mt-4 space-y-2 text-sm border-t pt-4">
                  <p className="flex items-center gap-2"><Clock size={14} className="text-gray-400"/> <strong className="text-gray-500 font-medium">Thời gian:</strong> {c.time}</p>
                  <p className="flex items-center gap-2"><UserIcon size={14} className="text-gray-400"/> <strong className="text-gray-500 font-medium">Giáo viên:</strong> {c.teacher}</p>
                  <p className="flex items-center gap-2"><Users size={14} className="text-gray-400"/> <strong className="text-gray-500 font-medium">Sĩ số:</strong> {c.students.length} học viên</p>
                </div>
              </div>
              <div className="mt-5">
                <button 
                  onClick={() => setSelectedClass(c)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
                >
                  {c.status === 'Completed' ? 'Xem & Sửa' : 'Bắt đầu điểm danh'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};