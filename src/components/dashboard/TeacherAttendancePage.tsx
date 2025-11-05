// src/components/dashboard/TeacherAttendancePage.tsx
import React, { useEffect, useMemo, useState } from "react";
import { Check, X, Clock, ClipboardCheck, Loader2 } from "lucide-react";
import { Section } from "../common/Section";
import { ClassInfo, StaffAttendanceRecord, User } from "../../types";
import { ScheduleParser } from "../../types";

interface TeacherAttendancePageProps {
  classes: ClassInfo[];
  staff: User[];
  attendanceRecords: StaffAttendanceRecord[];
  onUpdateAttendance: (sessionId: string, status: "PRESENT" | "ABSENT") => Promise<any> | void;
  currentUser: User | null;
}

export const TeacherAttendancePage = ({
  classes,
  staff,
  attendanceRecords,
  onUpdateAttendance,
  currentUser,
}: TeacherAttendancePageProps) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% -----
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [updatingSessions, setUpdatingSessions] = useState<Record<string, boolean>>({});

  function normalizeClass(cls: any) {
    return {
      classCode: cls.classCode ?? cls.class_code ?? cls.class_code?.toString(),
      courseName: cls.courseName ?? cls.course_name ?? cls.course_id ?? cls.courseId ?? "Unknown Course",
      schedule: cls.schedule ?? "",
      teacherRef: cls.teacher_id ?? cls.teacherId ?? cls.teacher ?? null,
      taRef: cls.ta_id ?? cls.taId ?? cls.ta ?? null,
    };
  }

  const sessionsForSelectedDate = useMemo(() => {
    const today = new Date(selectedDate + "T00:00:00");
    const dayOfWeek = today.getDay();

    const allSessions = (classes || [])
      .filter((clsRaw) => {
        const cls = normalizeClass(clsRaw);
        try {
          const parsedSchedule = (ScheduleParser && ScheduleParser.parse && typeof ScheduleParser.parse === "function")
            ? ScheduleParser.parse(cls.schedule)
            : null;
          if (parsedSchedule && Array.isArray(parsedSchedule.days)) {
            return parsedSchedule.days.includes(dayOfWeek);
          }
          return true;
        } catch (e) {
          return true;
        }
      })
      .flatMap((clsRaw) => {
        const cls = normalizeClass(clsRaw);
        const sessionTimeMatch = (cls.schedule || "").match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/);
        const sessionTime = sessionTimeMatch ? `${sessionTimeMatch[1]} - ${sessionTimeMatch[2]}` : "N/A";
        const classCode = cls.classCode || "UNKNOWN";

        const teacher = staff.find((s) => s && (s.id === cls.teacherRef || s.name === cls.teacherRef));
        const ta = staff.find((s) => s && (s.id === cls.taRef || s.name === cls.taRef));

        const teacherSession = teacher
          ? {
              sessionId: `${selectedDate}-${classCode}-${teacher.id}`,
              classCode,
              courseName: cls.courseName,
              sessionTime,
              personName: teacher.name,
              personId: teacher.id,
              role: "Giáo viên",
            }
          : null;

        const taSession = ta
          ? {
              sessionId: `${selectedDate}-${classCode}-${ta.id}`,
              classCode,
              courseName: cls.courseName,
              sessionTime,
              personName: ta.name,
              personId: ta.id,
              role: "Trợ giảng",
            }
          : null;

        return [teacherSession, taSession].filter(Boolean);
      })
      .map((session: any) => {
        const record = (attendanceRecords || []).find((r) => r.sessionId === session.sessionId);
        return { ...session, status: record ? record.status : "PENDING" };
      })
      .sort((a: any, b: any) => String(a.sessionTime).localeCompare(String(b.sessionTime)));

    if (currentUser && (currentUser.role === "TEACHER" || currentUser.role === "TA")) {
      return allSessions.filter((s: any) => s.personId === currentUser.id);
    }

    return allSessions;
  }, [selectedDate, classes, attendanceRecords, staff, currentUser]);

  const getStatusBadge = (status: StaffAttendanceRecord["status"] | "PENDING") => {
    switch (status) {
      case "PRESENT":
        return (
          <span className="flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
            <Check size={14} /> Đã dạy
          </span>
        );
      case "ABSENT":
        return (
          <span className="flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">
            <X size={14} /> Vắng
          </span>
        );
      case "PENDING":
      default:
        return (
          <span className="flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">
            <Clock size={14} /> Chờ điểm danh
          </span>
        );
    }
  };

  const handleMark = async (sessionId: string, status: "PRESENT" | "ABSENT") => {
    if (!onUpdateAttendance || updatingSessions[sessionId]) return;
    setUpdatingSessions((s) => ({ ...s, [sessionId]: true }));
    try {
      await onUpdateAttendance(sessionId, status);
      window.dispatchEvent(new CustomEvent("staff-attendance:updated", { detail: { sessionId, status } }));
    } catch (err) {
      console.error("Lỗi khi cập nhật chấm công:", err);
      alert("Cập nhật chấm công thất bại. Vui lòng thử lại.");
    } finally {
      setUpdatingSessions((s) => {
        const copy = { ...s };
        delete copy[sessionId];
        return copy;
      });
    }
  };

  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
       <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <ClipboardCheck size={28} />
                Chấm công nhân sự
            </h1>
            <p className="text-gray-500 mt-1">Ghi nhận trạng thái làm việc của Giáo viên và Trợ giảng.</p>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <label htmlFor="attendance-date" className="font-semibold text-gray-700 text-sm">Chọn ngày:</label>
          <input
            type="date"
            id="attendance-date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full md:w-auto p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            aria-label="Chọn ngày chấm công"
          />
        </div>
        <div className="text-sm font-medium text-gray-600 w-full md:w-auto text-left md:text-right">
            Tổng số ca dạy hôm nay: <span className="font-bold text-blue-600">{sessionsForSelectedDate.length}</span>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500 font-semibold">
            <tr>
              <th scope="col" className="py-3 px-6 text-left">Lớp học</th>
              <th scope="col" className="py-3 px-6 text-left">Thời gian</th>
              <th scope="col" className="py-3 px-6 text-left">Nhân sự</th>
              <th scope="col" className="py-3 px-6 text-left">Vai trò</th>
              <th scope="col" className="py-3 px-6 text-center">Trạng thái</th>
              <th scope="col" className="py-3 px-6 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {sessionsForSelectedDate.length > 0 ? (
              sessionsForSelectedDate.map((session: any) => (
                <tr key={session.sessionId} className="hover:bg-gray-50 transition-colors">
                  <td className="p-4 px-6">
                    <div className="font-bold text-gray-800">{session.courseName}</div>
                    <div className="text-xs font-mono text-gray-500">{session.classCode}</div>
                  </td>
                  <td className="p-4 px-6 font-mono whitespace-nowrap">{session.sessionTime}</td>
                  <td className="p-4 px-6 font-medium text-gray-900">{session.personName}</td>
                  <td className="p-4 px-6 text-gray-600">{session.role}</td>
                  <td className="p-4 px-6">
                    <div className="flex justify-center">
                        {getStatusBadge(session.status)}
                    </div>
                  </td>
                  <td className="p-4 px-6">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleMark(session.sessionId, "PRESENT")}
                        disabled={session.status === "PRESENT" || !!updatingSessions[session.sessionId]}
                        className="flex items-center justify-center w-9 h-9 text-green-700 bg-green-100 rounded-full hover:bg-green-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
                        title="Đánh dấu 'Đã dạy'"
                        aria-label={`Mark present for ${session.sessionId}`}
                      >
                        {updatingSessions[session.sessionId] ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check size={18} />}
                      </button>

                      <button
                        onClick={() => handleMark(session.sessionId, "ABSENT")}
                        disabled={session.status === "ABSENT" || !!updatingSessions[session.sessionId]}
                        className="flex items-center justify-center w-9 h-9 text-red-700 bg-red-100 rounded-full hover:bg-red-200 disabled:opacity-50 disabled:cursor-not-allowed transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                        title="Đánh dấu 'Vắng'"
                        aria-label={`Mark absent for ${session.sessionId}`}
                      >
                        {updatingSessions[session.sessionId] ? <Loader2 className="h-4 w-4 animate-spin" /> : <X size={18} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>
                    <div className="text-center py-16 text-gray-500">
                        <ClipboardCheck className="mx-auto h-12 w-12 text-gray-400" />
                        <h3 className="mt-2 text-lg font-semibold text-gray-800">Không có ca dạy</h3>
                        <p className="mt-1 text-sm">Không có lịch giảng dạy nào được tìm thấy cho ngày đã chọn.</p>
                    </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TeacherAttendancePage;