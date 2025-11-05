import React, { useState, useEffect, useMemo } from "react";
import { X, Loader2, AlertTriangle, Wand2 } from "lucide-react";
import { Modal } from "../common/Modal";
import api from "../../services/axiosClient";
import { ClassInfo, Course, User } from "../../types";

interface Props {
  onClose: () => void;
  onSave: (created: ClassInfo, addedStudentIds: string[]) => void;
  courses: Course[];
  staff?: User[];
  students?: { id: string; name: string }[];
  allClasses?: ClassInfo[];
}

const DEFAULT_STATUS = "Sắp khai giảng";
const genClassCode = (courseId = "") => {
  const t = String(Date.now()).slice(-4);
  const prefix = (courseId || "CL").replace(/\s+/g, "").toUpperCase();
  return `${prefix}-${t}`;
};
const toNumberSafe = (v: any) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0;
};

const ClassAddModal: React.FC<Props> = ({
  onClose,
  onSave,
  courses = [],
  staff = [],
  students = [],
  allClasses = [],
}) => {
  const [classCode, setClassCode] = useState("");
  const [courseId, setCourseId] = useState<string>(courses?.[0]?.id ?? "");
  const [teacherId, setTeacherId] = useState<string | "">("");
  const [taId, setTaId] = useState<string | "">("");
  const [schedule, setSchedule] = useState("");
  const [maxStudents, setMaxStudents] = useState<number>(12);
  const [status, setStatus] = useState<string>(DEFAULT_STATUS);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoGenTried, setAutoGenTried] = useState(false);

  useEffect(() => {
    if (courses.length > 0 && !courseId) setCourseId(courses[0].id);
  }, [courses, courseId]);

  const courseOptions = useMemo(
    () => courses.map((c) => ({ id: c.id, name: c.name })),
    [courses]
  );
  const teacherOptions = useMemo(
    () =>
      staff
        .filter((s) => s?.role?.includes("TEACHER") || s?.role?.includes("TA"))
        .map((s) => ({ id: s.id, name: s.name })),
    [staff]
  );
  const studentOptions = useMemo(
    () => students.map((s) => ({ id: s.id, name: s.name })),
    [students]
  );

  const validate = () => {
    if (!courseId || !String(courseId).trim())
      return "Bạn phải chọn 1 khóa học.";
    if (!schedule || !String(schedule).trim()) return "Bạn phải nhập lịch học.";
    if (!maxStudents || toNumberSafe(maxStudents) <= 0)
      return "Số học viên tối đa phải lớn hơn 0.";
    if (
      selectedStudentIds.length > 0 &&
      selectedStudentIds.some((id) => !students.find((s) => s.id === id))
    )
      return "Một hoặc nhiều học viên được chọn không hợp lệ.";
    if (selectedStudentIds.length > maxStudents)
      return "Số học viên được chọn vượt quá sĩ số tối đa.";
    return null;
  };

  const handleToggleStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    if (error) setError(null);
  };

  const tryAutoGenerateCode = () => {
    const gen = genClassCode(courseId);
    setClassCode(gen);
    setAutoGenTried(true);
    setError(null);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);

    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    setSaving(true);
    try {
      const courseObj = courses.find((c) => c.id === courseId);
      const payload: any = {
        classCode:
          classCode && String(classCode).trim()
            ? String(classCode).trim()
            : null,
        courseId,
        courseName: courseObj?.name ?? null,
        teacherId: teacherId || null,
        taId: taId || null,
        schedule: String(schedule).trim(),
        maxStudents: toNumberSafe(maxStudents),
        status: status || DEFAULT_STATUS,
        studentIds: selectedStudentIds,
        notes: notes || null,
      };

      const res = await api.post("/classes", payload);
      const created: ClassInfo = res?.data
        ? {
            ...res.data,
            students: selectedStudentIds.map(
              (id) =>
                students.find((s) => s.id === id) || { id, name: "Unknown" }
            ),
          }
        : {
            classCode: payload.classCode ?? genClassCode(courseId),
            courseId: payload.courseId,
            courseName: payload.courseName,
            teacherId: payload.teacherId,
            taId: payload.taId,
            schedule: payload.schedule,
            maxStudents: payload.maxStudents,
            status: payload.status,
            students: selectedStudentIds.map(
              (id) =>
                students.find((s) => s.id === id) || { id, name: "Unknown" }
            ),
            notes: payload.notes ?? null,
            createdAt: new Date().toISOString(),
          };

      onSave(created, selectedStudentIds);
      onClose();
    } catch (err: any) {
      console.error("ClassAddModal.create error:", err);
      const statusCode = err?.response?.status;
      if (statusCode === 409) {
        setError(
          !autoGenTried
            ? "Mã lớp trùng. Bạn có muốn tự tạo mã tự động? Nhấn 'Tạo mã tự động'."
            : "Mã lớp vẫn trùng sau khi tự tạo. Vui lòng thử lại."
        );
      } else if (statusCode === 400 || statusCode === 422) {
        const msg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Dữ liệu không hợp lệ.";
        setError(String(msg));
      } else {
        setError("Lỗi khi tạo lớp. Vui lòng thử lại.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Tạo Lớp Học Mới" onClose={() => !saving && onClose()}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mã lớp (tùy chọn)
            </label>
            <div className="flex gap-2">
              <input
                name="classCode"
                value={classCode}
                onChange={(e) => setClassCode(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
                placeholder="Để trống để tự tạo"
                autoComplete="off"
                disabled={saving}
              />
              <button
                type="button"
                onClick={tryAutoGenerateCode}
                className="px-3 py-2 bg-gray-100 rounded-md hover:bg-gray-200"
                title="Tạo mã tự động"
              >
                <Wand2 size={16} />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Khóa học*
            </label>
            <select
              name="courseId"
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md"
              required
              disabled={saving}
            >
              {courseOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Lịch học*
            </label>
            <input
              name="schedule"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md"
              placeholder="VD: T2,T4 18:00-19:30"
              required
              disabled={saving}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Giáo viên
            </label>
            <select
              name="teacherId"
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full p-2 border rounded"
              disabled={saving}
            >
              <option value="">-- Chưa chọn --</option>
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Trợ giảng
            </label>
            <select
              name="taId"
              value={taId}
              onChange={(e) => setTaId(e.target.value)}
              className="w-full p-2 border rounded"
              disabled={saving}
            >
              <option value="">-- Chưa chọn --</option>
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sĩ số tối đa*
            </label>
            <input
              type="number"
              min={1}
              name="maxStudents"
              value={String(maxStudents)}
              onChange={(e) => setMaxStudents(toNumberSafe(e.target.value))}
              className="w-full p-2 border rounded"
              disabled={saving}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Trạng thái
            </label>
            <select
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full p-2 border rounded"
              disabled={saving}
            >
              <option value="Sắp khai giảng">Sắp khai giảng</option>
              <option value="Đang diễn ra">Đang diễn ra</option>
              <option value="Đã kết thúc">Đã kết thúc</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Thêm học viên (tùy chọn)
            </label>
            <div className="mt-1 max-h-40 overflow-auto border rounded p-3 bg-white">
              {studentOptions.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {studentOptions.map((s) => (
                    <label
                      key={s.id}
                      className="flex items-center gap-2 text-sm p-1 hover:bg-gray-100 rounded"
                    >
                      <input
                        type="checkbox"
                        checked={selectedStudentIds.includes(s.id)}
                        onChange={() => handleToggleStudent(s.id)}
                        disabled={saving}
                        className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>
                        {s.name}{" "}
                        <span className="text-xs text-gray-400">({s.id})</span>
                      </span>
                    </label>
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">
                  Không có dữ liệu học viên.
                </div>
              )}
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ghi chú (tùy chọn)
            </label>
            <textarea
              name="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full p-2 border rounded"
              disabled={saving}
            />
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 flex items-center gap-2 p-2 bg-red-50 rounded-md">
            <AlertTriangle size={16} /> {error}
          </p>
        )}

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <button
            type="button"
            onClick={() => !saving && onClose()}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Đang tạo...
              </>
            ) : (
              "Tạo lớp"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default ClassAddModal;
