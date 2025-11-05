// src/components/common/CourseCard.tsx
import React from "react";
import { Edit, Banknote, Calendar } from "lucide-react";
import { Course } from "../../types";

export const CourseCard = ({ course, onEdit, onView }: { course: Course; onEdit?: () => void; onView?: () => void }) => {
  const formatCurrency = (v: number) => {
    try { return new Intl.NumberFormat("vi-VN").format(Number(v || 0)) + " VNĐ"; } catch { return `${v} VNĐ`; }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 flex flex-col justify-between">
      <div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-lg font-bold text-green-700 bg-green-100 px-3 py-1 rounded-md">{course.id}</span>
          <h3 className="font-semibold text-gray-800 text-base">{course.name}</h3>
        </div>

        <p className="text-sm text-gray-600 mt-3"><strong className="font-medium text-gray-700">Đối tượng:</strong> {course.target || "-"}</p>

        {course.level ? (
          <p className="text-sm text-gray-600 mt-1"><strong className="font-medium text-gray-700">Cấp độ:</strong> {course.level}</p>
        ) : null}

        <div className="mt-2 pt-2 border-t border-gray-100 space-y-1.5">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Banknote size={14} className="text-gray-400" />
            <strong className="font-medium text-gray-700">Học phí:</strong>
            <span className="font-semibold text-green-700">{formatCurrency(Number(course.tuitionFee || 0))}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar size={14} className="text-gray-400" />
            <strong className="font-medium text-gray-700">Thời lượng:</strong>
            <span>{Number(course.sessions || 0)} buổi/khóa</span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2 border-t pt-4">
        <button onClick={(e) => { e.stopPropagation(); onView && onView(); }} className="px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-200 rounded-md hover:bg-gray-300">Xem chi tiết</button>

        <button onClick={(e) => { e.stopPropagation(); onEdit && onEdit(); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-green-600 rounded-md hover:bg-green-700">
          <Edit size={12} /> Chỉnh sửa
        </button>
      </div>
    </div>
  );
};
