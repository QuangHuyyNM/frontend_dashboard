// frontend/src/components/AttendanceReportPage.tsx
import React, { useMemo, useState, useEffect } from "react";
import { ChartBar, Users, Calendar, Filter } from "lucide-react";
import { Section } from "../common/Section";
import {
  ClassInfo,
  AttendanceRecord,
  User,
  AttendanceStatus,
} from "../../types";

interface AttendanceReportPageProps {
  classes: ClassInfo[];
  attendanceHistory: AttendanceRecord[];
  currentUser: User | null;
  onSelectionChange?: (classCode: string, month: string) => void;
}

const normalizeStatus = (raw: string | undefined | null): AttendanceStatus | "Unknown" => {
    if (!raw) return "Unknown";
    const s = String(raw).trim().toLowerCase();
    if (["present", "p"].includes(s)) return "Present";
    if (["absent", "a", "vắng"].includes(s)) return "Absent";
    if (["late", "l", "trễ"].includes(s)) return "Late";
    if (["excused", "e", "phép"].includes(s)) return "Excused";
    return "Unknown";
};

export const AttendanceReportPage = ({
  classes,
  attendanceHistory,
  currentUser,
  onSelectionChange,
}: AttendanceReportPageProps) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const isTeacherOrTA = !!currentUser && (currentUser.role === "TEACHER" || currentUser.role === "TA");

  const teachers = useMemo(() => {
    const set = new Set<string>();
    classes.forEach((c) => { if (c.teacher) set.add(c.teacher); });
    return ["all", ...Array.from(set)];
  }, [classes]);

  const [selectedTeacher, setSelectedTeacher] = useState<string>("all");

  const filteredClasses = useMemo(() => {
    if (isTeacherOrTA) {
      return classes.filter(c => c.teacher === currentUser.name || c.ta === currentUser.name);
    }
    if (selectedTeacher === "all") return classes;
    return classes.filter((c) => c.teacher === selectedTeacher);
  }, [classes, selectedTeacher, isTeacherOrTA, currentUser]);

  const [selectedClassCode, setSelectedClassCode] = useState<string>(filteredClasses[0]?.classCode || "");

  useEffect(() => {
    if (filteredClasses.length > 0 && !filteredClasses.some(c => c.classCode === selectedClassCode)) {
      setSelectedClassCode(filteredClasses[0].classCode);
    } else if (filteredClasses.length === 0) {
      setSelectedClassCode("");
    }
  }, [filteredClasses, selectedClassCode]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);

  useEffect(() => {
    if (typeof onSelectionChange === 'function') {
      onSelectionChange(selectedClassCode, selectedMonth);
    }
  }, [selectedClassCode, selectedMonth, onSelectionChange]);

  const reportData = useMemo(() => {
    if (!selectedClassCode) return [];
    const targetClass = classes.find((c) => c.classCode === selectedClassCode);
    if (!targetClass) return [];

    return (targetClass.students || []).map((student) => {
      const studentRecords = attendanceHistory.filter((record) => 
        record &&
        record.studentId === student.id &&
        record.classCode === selectedClassCode &&
        String(record.date).startsWith(selectedMonth)
      );
      const summary = studentRecords.reduce((acc: Record<string, number>, rec) => {
        const key = normalizeStatus(rec.status as any);
        if (key !== "Unknown") acc[key] = (acc[key] || 0) + 1;
        return acc;
      }, {});
      const total = Object.values(summary).reduce((sum, count) => sum + count, 0);
      return { ...student, total, present: summary["Present"] || 0, absent: summary["Absent"] || 0, late: summary["Late"] || 0, excused: summary["Excused"] || 0, };
    });
  }, [selectedClassCode, selectedMonth, classes, attendanceHistory]);

  const overallRate = useMemo(() => {
    const totalPresentOrLate = reportData.reduce((s, r) => s + (r.present || 0) + (r.late || 0), 0);
    const totalSessions = reportData.reduce((s, r) => s + (r.total || 0), 0);
    if (totalSessions === 0) return "N/A";
    return ((totalPresentOrLate / totalSessions) * 100).toFixed(1);
  }, [reportData]);
  
  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <ChartBar size={28} />
                Báo cáo chuyên cần
            </h1>
            <p className="text-gray-500 mt-1">Thống kê và phân tích tỷ lệ đi học của học viên theo từng lớp.</p>
        </div>
      </div>

      {/* Filter Section */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2"><Filter size={16}/>Bộ lọc báo cáo</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {!isTeacherOrTA && (
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Giáo viên</label>
                <select value={selectedTeacher} onChange={(e) => setSelectedTeacher(e.target.value)} className="w-full p-2 border border-gray-300 rounded-lg">
                  <option value="all">Tất cả giáo viên</option>
                  {teachers.slice(1).map((t) => (<option key={t} value={t}>{t}</option>))}
                </select>
              </div>
            )}
            <div className={isTeacherOrTA ? "md:col-span-2" : ""}>
              <label className="block text-sm font-medium text-gray-600 mb-1">Lớp học</label>
              <select value={selectedClassCode} onChange={(e) => setSelectedClassCode(e.target.value)} className="w-full p-2 border border-gray-300 rounded-lg" disabled={filteredClasses.length === 0}>
                {filteredClasses.length > 0 ? (
                  filteredClasses.map((c) => ( <option key={c.classCode} value={c.classCode}>{c.classCode} - {c.courseName}</option> ))
                ) : ( <option value="">Không có lớp để chọn</option> )}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-600 mb-1">Tháng</label>
              <input type="month" value={selectedMonth} onChange={(e) => setSelectedMonth(e.target.value)} className="w-full p-2 border border-gray-300 rounded-lg" />
            </div>
        </div>
      </div>
      
      {/* Report Table Section */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
        <div className="p-4 bg-gray-50 border-b flex flex-col md:flex-row items-center justify-between gap-4">
            <h3 className="font-bold text-lg text-gray-800">Báo cáo chi tiết</h3>
            <div className="bg-green-100 p-3 rounded-lg flex flex-col justify-center items-center text-center">
                <p className="text-sm font-semibold text-green-800">Tỷ lệ chuyên cần chung</p>
                <p className="text-3xl font-bold text-green-700 mt-1">{overallRate === "N/A" ? "N/A" : `${overallRate}%`}</p>
            </div>
        </div>
        <div className="overflow-x-auto">
            <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
                    <tr>
                        <th scope="col" className="py-3 px-6 text-left">Học viên</th>
                        <th scope="col" className="py-3 px-6 text-center">Tổng số buổi</th>
                        <th scope="col" className="py-3 px-6 text-center text-green-600">Có mặt</th>
                        <th scope="col" className="py-3 px-6 text-center text-red-600">Vắng</th>
                        <th scope="col" className="py-3 px-6 text-center text-yellow-600">Đi trễ</th>
                        <th scope="col" className="py-3 px-6 text-center text-blue-600">Xin phép</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                    {reportData.length > 0 ? (
                        reportData.map((student) => (
                            <tr key={student.id} className="hover:bg-gray-50">
                                <td className="py-4 px-6">
                                    <div className="flex items-center gap-3">
                                        <img src={student.profilePictureUrl || `https://ui-avatars.com/api/?name=${student.name}&background=e0e7ff&color=4338ca`} alt={student.name} className="w-9 h-9 rounded-full object-cover"/>
                                        <div>
                                            <p className="font-semibold text-gray-900">{student.name}</p>
                                            <p className="text-xs text-gray-500 font-mono">{student.id}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="py-4 px-6 text-center font-bold text-gray-800">{student.total}</td>
                                <td className="py-4 px-6 text-center font-semibold text-green-600">{student.present}</td>
                                <td className="py-4 px-6 text-center font-semibold text-red-600">{student.absent}</td>
                                <td className="py-4 px-6 text-center font-semibold text-yellow-600">{student.late}</td>
                                <td className="py-4 px-6 text-center font-semibold text-blue-600">{student.excused}</td>
                            </tr>
                        ))
                    ) : (
                        <tr>
                            <td colSpan={6} className="text-center py-16 text-gray-500">
                                <h3 className="font-semibold text-gray-700">Không có dữ liệu</h3>
                                <p className="mt-1">Chưa có dữ liệu điểm danh cho lớp và tháng đã chọn.</p>
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
      </div>
    </div>
  );
};