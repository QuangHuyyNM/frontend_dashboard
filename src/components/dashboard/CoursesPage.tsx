// src/components/dashboard/CoursesPage.tsx
import React, { useState, useMemo, useEffect } from "react";
import { Layers, PlusCircle, Tag, Search, DollarSign, BarChart2, BookCopy, Edit, Eye } from "lucide-react";
import { Section } from "../common/Section";
// import { CourseCard } from "../common/CourseCard"; // Component này sẽ được thay thế bằng JSX trực tiếp bên dưới
import CourseAddModal from "../../components/modals/CourseAddModal";
import CourseDetailModal from "../../components/modals/CourseDetailModal";
import CourseEditModal from "../../components/modals/CourseEditModal";
import { Course } from "../../types";

interface CoursesPageProps {
  courses: Course[];
  onCreateCourse: (c: Course) => void;
  onEdit: (c: Course) => void;
  onDeleted: (id: string) => void;
}

const normalize = (c: any): Course => {
  return {
    id: String(c.id ?? ""),
    name: String(c.name ?? ""),
    target: String(c.target ?? ""),
    level: c.level ?? "" ,
    category: c.category ?? "General",
    tuitionFee: Number(c.tuitionFee ?? c.tuition_fee ?? 0) || 0,
    sessions: Number(c.sessions ?? 0) || 0,
    description: c.description ?? "",
    createdAt: c.createdAt ?? c.created_at ?? undefined,
    updatedAt: c.updatedAt ?? c.updated_at ?? undefined,
  } as Course;
};

// Helper để định dạng tiền tệ
const formatCurrency = (value: number) => new Intl.NumberFormat('vi-VN').format(value);

export const CoursesPage: React.FC<CoursesPageProps> = ({ courses, onCreateCourse, onEdit, onDeleted }) => {
  // ----- PHẦN LOGIC VÀ STATE GIỮ NGUYÊN 100% (có bổ sung state cho filter) -----
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [localCourses, setLocalCourses] = useState<Course[]>(() => (courses || []).map(normalize));
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    setLocalCourses((courses || []).map(normalize));
  }, [courses]);

  useEffect(() => {
    const onCreated = (ev: any) => {
        const created = ev?.detail ? normalize(ev.detail) : null;
        if (!created) return;
        setLocalCourses(prev => [created, ...prev]);
    };
    const onUpdated = (ev: any) => {
        const updated = ev?.detail ? normalize(ev.detail) : null;
        if (!updated) return;
        setLocalCourses(prev => prev.map(c => (c.id === updated.id ? { ...c, ...updated } : c)));
    };
    const onDeleted = (ev: any) => {
        const id = ev?.detail;
        if (!id) return;
        setLocalCourses(prev => prev.filter(c => c.id !== id));
    };

    window.addEventListener("course:created", onCreated as EventListener);
    window.addEventListener("course:updated", onUpdated as EventListener);
    window.addEventListener("course:deleted", onDeleted as EventListener);

    return () => {
      window.removeEventListener("course:created", onCreated as EventListener);
      window.removeEventListener("course:updated", onUpdated as EventListener);
      window.removeEventListener("course:deleted", onDeleted as EventListener);
    };
  }, []);
  
  const uniqueCategories = useMemo(() => {
    return ["all", ...new Set(localCourses.map(c => (c.category && c.category.trim()) ? c.category : "General"))];
  }, [localCourses]);

  const filteredCourses = useMemo(() => {
    return localCourses.filter(course => {
        const searchMatch = searchQuery 
            ? course.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
              course.id.toLowerCase().includes(searchQuery.toLowerCase())
            : true;
        const categoryMatch = categoryFilter === 'all' 
            ? true 
            : (course.category || "General") === categoryFilter;
        return searchMatch && categoryMatch;
    });
  }, [localCourses, searchQuery, categoryFilter]);

  const groupedCourses = useMemo(() => {
    return filteredCourses.reduce((acc, course) => {
      const category = course.category && course.category.trim() ? course.category : "General";
      if (!acc[category]) acc[category] = [];
      acc[category].push(course);
      return acc;
    }, {} as Record<string, Course[]>);
  }, [filteredCourses]);

  const handleCreate = (newCourse: Course) => {
    const norm = normalize(newCourse);
    setLocalCourses(prev => [norm, ...prev]);
    try { onCreateCourse?.(norm); } catch (err) { console.error("onCreateCourse error", err); }
    setIsAddModalOpen(false);
  };
  const openDetail = (course: Course) => {
    setSelectedCourse(course);
    setIsDetailOpen(true);
  };
  const openEditFromDetail = () => {
    setIsDetailOpen(false);
    setIsEditOpen(true);
  };
  const handleDeleted = (id: string) => {
    setLocalCourses(prev => prev.filter(c => c.id !== id));
    try { onDeleted?.(id); } catch (err) { console.error("onDeleted error", err); }
    setIsDetailOpen(false);
    setSelectedCourse(null);
  };
  const handleEdit = (updatedCourse: Course) => {
    const norm = normalize(updatedCourse);
    setLocalCourses(prev => prev.map(c => c.id === norm.id ? { ...c, ...norm } : c));
    try { onEdit?.(norm); } catch (err) { console.error("onEdit error", err); }
    setIsEditOpen(false);
    setSelectedCourse(null);
  };
  
  // ----- PHẦN GIAO DIỆN ĐƯỢC THIẾT KẾ LẠI HOÀN TOÀN -----
  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      {/* Header */}
       <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6">
        <div>
            <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
                <Layers size={28} />
                Quản lý Khóa Học
            </h1>
            <p className="text-gray-500 mt-1">Tạo, xem và chỉnh sửa các khóa học của trung tâm.</p>
        </div>
         <button
          onClick={() => setIsAddModalOpen(true)}
          className="mt-4 md:mt-0 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          <PlusCircle size={16} />
          Thêm Khóa Học
        </button>
      </div>

      {/* Control Bar: Search & Filter */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 mb-6 flex flex-col md:flex-row items-center gap-4">
        <div className="relative w-full md:flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm theo tên hoặc mã khóa học..." 
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="w-full md:w-auto flex items-center gap-3">
           <label className="text-sm font-medium text-gray-700 whitespace-nowrap">Lọc theo danh mục:</label>
           <select 
             value={categoryFilter}
             onChange={(e) => setCategoryFilter(e.target.value)}
             className="w-full md:w-auto p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
           >
             {uniqueCategories.map(cat => (
               <option key={cat} value={cat}>{cat === 'all' ? 'Tất cả' : cat}</option>
             ))}
           </select>
        </div>
      </div>
      
      {/* Course List Section */}
      <div className="space-y-8">
        {filteredCourses.length === 0 ? (
            <div className="text-center py-16 p-4 bg-white border rounded-lg shadow-sm">
                <h3 className="font-semibold text-lg text-gray-700">Không tìm thấy khóa học</h3>
                <p className="text-gray-500 mt-1">Không có khóa học nào phù hợp với bộ lọc hiện tại.</p>
            </div>
        ) : (
            Object.entries(groupedCourses).map(([category, courseList]) => (
              <div key={category}>
                <div className="flex items-center gap-3 mb-4 pb-2 border-b-2 border-gray-200">
                  <Tag className="text-blue-600" />
                  <h3 className="text-xl font-bold text-gray-800 tracking-wide">{category}</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {courseList.map(course => (
                    // Đây là component CourseCard đã được thiết kế lại trực tiếp
                    <div
                      key={course.id}
                      role="button"
                      tabIndex={0}
                      className="bg-white rounded-lg shadow-md border border-gray-200 flex flex-col group cursor-pointer transition-all duration-300 hover:shadow-xl hover:-translate-y-1"
                      onClick={() => openDetail(course)}
                    >
                        <div className="p-5 flex-grow">
                            <h4 className="font-bold text-lg text-gray-900 leading-tight truncate group-hover:text-blue-600 transition-colors">{course.name}</h4>
                            <p className="text-xs font-mono text-gray-400 mt-1">ID: {course.id}</p>
                            <p className="text-sm text-gray-600 mt-3 h-10 line-clamp-2">{course.description || "Chưa có mô tả chi tiết."}</p>
                            
                            <div className="mt-4 pt-4 border-t space-y-2 text-sm">
                                <div className="flex items-center gap-3 text-gray-700">
                                    <DollarSign size={16} className="text-green-500" />
                                    <span>Học phí: <strong>{formatCurrency(course.tuitionFee)} VNĐ</strong></span>
                                </div>
                                <div className="flex items-center gap-3 text-gray-700">
                                    <BookCopy size={16} className="text-purple-500" />
                                    <span>Số buổi: <strong>{course.sessions}</strong></span>
                                </div>
                                <div className="flex items-center gap-3 text-gray-700">
                                    <BarChart2 size={16} className="text-yellow-500" />
                                    <span>Cấp độ: <strong>{course.level || 'N/A'}</strong></span>
                                </div>
                            </div>
                        </div>
                        <div className="border-t p-2 bg-gray-50">
                            <div className="grid grid-cols-2 gap-2">
                                <button onClick={(e) => { e.stopPropagation(); openDetail(course); }} className="flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-semibold border rounded-md bg-white text-gray-700 hover:bg-gray-100 transition-colors">
                                    <Eye size={14} /> Xem
                                </button>
                                <button onClick={(e) => { e.stopPropagation(); setSelectedCourse(course); setIsEditOpen(true); }} className="flex items-center justify-center gap-1.5 w-full py-1.5 text-xs font-semibold border rounded-md bg-white text-blue-600 hover:bg-blue-50 transition-colors">
                                    <Edit size={14} /> Sửa
                                </button>
                            </div>
                        </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
        )}
      </div>

      {/* Modals */}
      {isAddModalOpen && (
        <CourseAddModal
          onClose={() => setIsAddModalOpen(false)}
          onSave={handleCreate}
          categories={uniqueCategories.filter(c => c !== 'all')}
        />
      )}
      {isDetailOpen && selectedCourse && (
        <CourseDetailModal
          course={selectedCourse}
          onClose={() => { setIsDetailOpen(false); setSelectedCourse(null); }}
          onEdit={openEditFromDetail}
          onDeleted={handleDeleted}
        />
      )}
      {isEditOpen && selectedCourse && (
        <CourseEditModal
          course={selectedCourse}
          categories={uniqueCategories.filter(c => c !== 'all')}
          onClose={() => { setIsEditOpen(false); setSelectedCourse(null); }}
          onEdit={handleEdit}
        />
      )}
    </div>
  );
};