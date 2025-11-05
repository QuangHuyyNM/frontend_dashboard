// src/components/dashboard/ClassesAndTimetablePage.tsx
import React, { useState, useMemo, useEffect } from "react";
import {
  GraduationCap,
  PlusCircle,
  Search,
  Calendar,
  Users,
  User,
  Clock,
  Eye,
  Settings,
  List,
  CalendarDays,
  CalendarIcon,
} from "lucide-react";
import { Section } from "../common/Section";
import ClassAddModal from "../../components/modals/ClassAddModal";
import ClassDetailModal from "../../components/modals/ClassDetailModal";
import ClassEditModal from "../../components/modals/ClassEditModal";
import {
  ClassInfo,
  Course,
  User as StaffUser,
  WaitingListEntry,
} from "../../types";
import { WeeklyTimetableView } from "../dashboard/WeeklyTimetableView";
import { MonthlyTimetableView } from "../dashboard/MonthlyTimetableView";
import api from "../../services/axiosClient"; // Import API client for delete operations

interface Props {
  classes: ClassInfo[];
  courses: Course[];
  staff: StaffUser[];
  onAddClass: (
    newClassData: Omit<ClassInfo, "classCode" | "status">,
    addedStudentIds: string[]
  ) => void;
  students: any[];
  waitingList: WaitingListEntry[];
  onManageClass: (classInfo: ClassInfo) => void;
  onOpenEditModal: (classInfo: ClassInfo) => void;
  allClasses: ClassInfo[];
}

const StatusBadge = ({ status }: { status: string }) => {
  let colorClasses = "bg-gray-100 text-gray-800";
  switch (status) {
    case "Đang diễn ra":
      colorClasses = "bg-green-100 text-green-800";
      break;
    case "Sắp diễn ra":
    case "Sắp khai giảng":
      colorClasses = "bg-blue-100 text-blue-800";
      break;
    case "Đã kết thúc":
      colorClasses = "bg-red-100 text-red-800";
      break;
  }
  return (
    <span
      className={`px-2.5 py-0.5 text-xs font-semibold rounded-full ${colorClasses}`}
    >
      {status}
    </span>
  );
};

export const ClassesAndTimetablePage: React.FC<Props> = ({
  classes,
  courses,
  staff,
  onAddClass,
  students,
  waitingList,
  onManageClass,
  onOpenEditModal,
  allClasses,
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [view, setView] = useState<"list" | "week" | "month">("list");
  const [localClasses, setLocalClasses] = useState<ClassInfo[]>(classes);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);

  // Sync localClasses with props.classes when it changes
  useEffect(() => {
    setLocalClasses(classes);
  }, [classes]);

  // Handle opening modals
  const openDetail = (classInfo: ClassInfo) => {
    setSelectedClass(classInfo);
    setIsDetailOpen(true);
    setIsEditOpen(false);
  };

  const openEdit = (classInfo: ClassInfo) => {
    setSelectedClass(classInfo);
    setIsEditOpen(true);
    setIsDetailOpen(false);
  };

  // Handle class creation
  const handleCreate = (newClass: ClassInfo, addedIds: string[] = []) => {
    setLocalClasses((prev) =>
      prev.some((c) => c.classCode === newClass.classCode)
        ? prev
        : [newClass, ...prev]
    );
    try {
      onAddClass(newClass, addedIds);
    } catch (error) {
      console.error("Error adding class:", error);
    }
    setIsModalOpen(false);
  };

  // Handle class update
  const handleSaved = (updatedClass: ClassInfo) => {
    setLocalClasses((prev) =>
      prev.map((c) =>
        c.classCode === updatedClass.classCode ? { ...c, ...updatedClass } : c
      )
    );

    // Xóa dòng này để tránh mở modal mới!!!
    // try { onEditClass(updatedClass); } catch (error) { ... }

    // Thay bằng dispatch event để sync với parent (RTEDashboard)
    window.dispatchEvent(
      new CustomEvent("class:updated", { detail: updatedClass })
    );

    setIsEditOpen(false);
    setSelectedClass(null);
  };

  // Handle class deletion
  const handleDeleted = async (code: string): Promise<void> => {
    try {
      await api.delete(`/classes/${encodeURIComponent(code)}`);
      setLocalClasses((prev) => prev.filter((c) => c.classCode !== code));
      setIsDetailOpen(false);
      setSelectedClass(null);
    } catch (error) {
      console.error("Error deleting class:", error);
      alert("Xóa lớp học thất bại. Vui lòng thử lại.");
      throw error;
    }
  };

  // Filter classes based on search query
  const filteredClasses = useMemo(() => {
    if (!searchQuery) return localClasses;
    return localClasses.filter(
      (c) =>
        (c.classCode || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.courseName || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase()) ||
        (c.teacher || "").toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [localClasses, searchQuery]);

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <GraduationCap size={28} />
            Lớp học & Thời khóa biểu
          </h1>
          <p className="text-gray-500 mt-1">
            Quản lý danh sách lớp, xếp lịch và theo dõi thời khóa biểu.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="mt-4 md:mt-0 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          <PlusCircle size={16} />
          Tạo Lớp học mới
        </button>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row items-center gap-4">
        <div className="flex items-center p-1 bg-gray-100 rounded-lg">
          <button
            onClick={() => setView("list")}
            className={`flex items-center gap-2 px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
              view === "list"
                ? "bg-white shadow text-blue-600"
                : "text-gray-600 hover:bg-gray-200"
            }`}
          >
            <List size={16} />
            Danh sách
          </button>
          <button
            onClick={() => setView("week")}
            className={`flex items-center gap-2 px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
              view === "week"
                ? "bg-white shadow text-blue-600"
                : "text-gray-600 hover:bg-gray-200"
            }`}
          >
            <CalendarDays size={16} />
            Lịch Tuần
          </button>
          <button
            onClick={() => setView("month")}
            className={`flex items-center gap-2 px-4 py-1.5 text-sm font-semibold rounded-md transition-colors ${
              view === "month"
                ? "bg-white shadow text-blue-600"
                : "text-gray-600 hover:bg-gray-200"
            }`}
          >
            <CalendarIcon size={16} />
            Lịch Tháng
          </button>
        </div>
        <div className="relative w-full md:w-auto md:ml-auto">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm lớp, khóa học, giáo viên..."
            className="w-full md:w-80 pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {view === "list" && (
        <>
          {filteredClasses.length === 0 ? (
            <div className="text-center py-16 p-4 bg-white border rounded-lg shadow-sm">
              <h3 className="font-semibold text-lg text-gray-700">
                Không tìm thấy lớp học
              </h3>
              <p className="text-gray-500 mt-1">
                Không có lớp học nào phù hợp với từ khóa tìm kiếm.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredClasses.map((c) => (
                <div
                  key={c.classCode}
                  className="bg-white rounded-lg shadow-md border border-gray-200 flex flex-col group transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                >
                  <div className="p-5 flex-grow">
                    <div className="flex justify-between items-start">
                      <h3 className="font-bold text-lg text-gray-900 leading-tight group-hover:text-blue-600 transition-colors pr-4">
                        {c.courseName}
                      </h3>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-sm font-mono text-gray-500">
                      {c.classCode}
                    </p>
                    <div className="mt-4 pt-4 border-t space-y-3 text-sm">
                      <div className="flex items-center gap-3 text-gray-700">
                        <User size={16} className="text-blue-500" />
                        <span>
                          GV: <strong>{c.teacher || "N/A"}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-gray-700">
                        <Calendar size={16} className="text-purple-500" />
                        <span>
                          Lịch học: <strong>{c.schedule || "N/A"}</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-gray-700">
                        <Users size={16} className="text-green-500" />
                        <span>
                          Sĩ số:{" "}
                          <strong>
                            {Array.isArray(c.students) ? c.students.length : 0}{" "}
                            / {c.maxStudents || "N/A"}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="border-t p-2 bg-gray-50">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => openDetail(c)}
                        className="flex items-center justify-center gap-1.5 w-full py-2 text-sm font-semibold border rounded-md bg-white text-gray-700 hover:bg-gray-100 transition-colors"
                      >
                        <Eye size={14} /> Chi tiết
                      </button>
                      <button
                        onClick={() => openEdit(c)}
                        className="flex items-center justify-center gap-1.5 w-full py-2 text-sm font-semibold border rounded-md bg-white text-blue-600 hover:bg-blue-50 transition-colors"
                      >
                        <Settings size={14} /> Quản lý
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {(view === "week" || view === "month") && (
        <div className="bg-white rounded-lg shadow-md border border-gray-200 p-0 md:p-4">
          {view === "week" && <WeeklyTimetableView classes={localClasses} />}
          {view === "month" && <MonthlyTimetableView classes={localClasses} />}
        </div>
      )}

      {isModalOpen && (
        <ClassAddModal
          onClose={() => setIsModalOpen(false)}
          onSave={handleCreate}
          courses={courses}
          staff={staff}
          students={students}
          allClasses={allClasses}
        />
      )}
      {isDetailOpen && selectedClass && (
        <ClassDetailModal
          classInfo={selectedClass}
          courses={courses}
          onClose={() => {
            setIsDetailOpen(false);
            setSelectedClass(null);
          }}
          onManage={openEdit}
          onDelete={handleDeleted}
        />
      )}
      {isEditOpen && selectedClass && (
        <ClassEditModal
          classInfo={selectedClass}
          courses={courses}
          staff={staff}
          onClose={() => {
            setIsEditOpen(false);
            setSelectedClass(null);
          }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
};
