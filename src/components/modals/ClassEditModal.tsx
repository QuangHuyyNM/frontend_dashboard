// src/components/modals/ClassEditModal.tsx
import React, { useState, useEffect, useMemo } from "react";
import { Loader2, AlertTriangle } from "lucide-react";
import { Modal } from "../common/Modal";
import api from "../../services/axiosClient";
import { ClassInfo, Course, User } from "../../types";

interface Props {
  classInfo: ClassInfo; // expects at least classCode
  courses: Course[];
  staff?: User[];
  students?: { id: string; name: string }[];
  onClose: () => void;
  onSaved: (updated: ClassInfo) => void;
}

const toNumberSafe = (v: any) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.trunc(n)) : 0;
};

const ClassEditModal: React.FC<Props> = ({
  classInfo,
  courses = [],
  staff = [],
  students = [],
  onClose,
  onSaved,
}) => {
  const [form, setForm] = useState<Partial<ClassInfo>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch latest class details from server when modal opens (classCode present)
  useEffect(() => {
    const code = (classInfo as any)?.classCode;
    if (!code) {
      setForm({});
      return;
    }

    let mounted = true;
    const fetchClass = async () => {
      setLoading(true);
      try {
        // GET /api/classes/:id should return teacher_id / ta_id / course_id / max_students / schedule / notes ...
        const res = await api.get(`/classes/${encodeURIComponent(code)}`);
        const data = res.data || {};

        if (!mounted) return;

        const course = (courses || []).find(
          (c) =>
            c.id === data.course_id ||
            c.id === (classInfo as any).courseId ||
            c.name === (classInfo as any).courseName
        );

        setForm({
          ...data,
          // normalize fields for controlled inputs
          courseId:
            course?.id ?? data.course_id ?? (classInfo as any).courseId ?? null,
          teacherId:
            data.teacher_id ??
            data.teacherId ??
            (classInfo as any).teacherId ??
            null,
          taId: data.ta_id ?? data.taId ?? (classInfo as any).taId ?? null,
          schedule: data.schedule ?? (classInfo as any).schedule ?? "",
          maxStudents:
            data.max_students ??
            data.maxStudents ??
            (classInfo as any).maxStudents ??
            0,
          status: data.status ?? (classInfo as any).status ?? "Sắp khai giảng",
          notes: data.notes ?? (classInfo as any).notes ?? "",
        });
      } catch (err: any) {
        // fallback: nếu API lỗi, dùng classInfo prop (nếu có)
        console.warn(
          "Không lấy được chi tiết lớp, dùng props classInfo:",
          err?.message || err
        );
        const course = (courses || []).find(
          (c) =>
            c.id === (classInfo as any).courseId ||
            c.name === (classInfo as any).courseName
        );
        setForm({
          ...classInfo,
          courseId: course?.id ?? (classInfo as any).courseId ?? null,
          teacherId: (classInfo as any).teacherId ?? null,
          taId: (classInfo as any).taId ?? null,
          schedule: classInfo.schedule ?? "",
          maxStudents: classInfo.maxStudents ?? 0,
          status: classInfo.status ?? "Sắp khai giảng",
          notes: (classInfo as any).notes ?? "",
        });
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchClass();

    return () => {
      mounted = false;
    };
    // only re-run when classCode changes
  }, [classInfo?.classCode]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    if (name === "maxStudents") {
      setForm((prev) => ({ ...prev, [name]: toNumberSafe(value) }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
    if (error) setError(null);
  };

  const validate = () => {
    if (!form.courseId && !form.courseName)
      return "Khóa học không được để trống.";
    if (!form.schedule) return "Lịch học không được để trống.";
    if (toNumberSafe(form.maxStudents) <= 0)
      return "Sĩ số tối đa phải lớn hơn 0.";
    return null;
  };

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (saving) return;
    setError(null);

    const v = validate();
    if (v) {
      setError(v);
      return;
    }

    setSaving(true);
    try {
      const courseObj = (courses || []).find(
        (c) => c.id === (form as any).courseId
      );
      const payload: any = {
        courseId: (form as any).courseId || null,
        // backend expects course_id maybe — your PUT route should map accordingly
        course_name: courseObj?.name ?? form.courseName ?? null,
        teacher_id: (form as any).teacherId || null,
        ta_id: (form as any).taId || null,
        schedule: form.schedule,
        max_students: toNumberSafe(form.maxStudents),
        status: form.status,
        notes: (form as any).notes,
      };

      const res = await api.put(
        `/classes/${encodeURIComponent((classInfo as any).classCode)}`,
        payload
      );

      const updatedData = res.data || { ...form, ...payload };

      const updated: ClassInfo = {
        ...classInfo,
        ...form,
        ...updatedData,
      } as ClassInfo;

      onSaved(updated);
      onClose();
    } catch (err: any) {
      console.error("Lỗi khi lưu lớp:", err);
      setError(
        err?.response?.data?.message || err?.message || "Lỗi khi cập nhật lớp."
      );
    } finally {
      setSaving(false);
    }
  };

  const teacherOptions = useMemo(
    () => (staff || []).map((s) => ({ id: s.id, name: s.name })),
    [staff]
  );

  return (
    <Modal
      title={`Quản lý lớp: ${(classInfo as any).classCode ?? "-"}`}
      onClose={() => !saving && onClose()}
    >
      {loading ? (
        <div className="p-6 text-center">
          Đang tải dữ liệu lớp...{" "}
          <Loader2 className="inline-block ml-2 animate-spin" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Khóa học*
              </label>
              <select
                name="courseId"
                value={(form as any).courseId || ""}
                onChange={handleChange}
                className="w-full p-2 border border-gray-300 rounded-md"
                disabled={saving}
              >
                <option value="">-- Chọn khóa --</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id} — {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Giáo viên
              </label>
              <select
                name="teacherId"
                value={(form as any).teacherId || ""}
                onChange={handleChange}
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
                value={(form as any).taId || ""}
                onChange={handleChange}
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
                Lịch học*
              </label>
              <input
                name="schedule"
                value={form.schedule || ""}
                onChange={handleChange}
                required
                className="w-full p-2 border rounded"
                disabled={saving}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sĩ số tối đa*
              </label>
              <input
                type="number"
                name="maxStudents"
                min={1}
                value={String(form.maxStudents ?? 0)}
                onChange={handleChange}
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
                value={form.status || ""}
                onChange={handleChange}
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
                Ghi chú
              </label>
              <textarea
                name="notes"
                value={(form as any).notes || ""}
                onChange={handleChange}
                className="w-full p-2 border rounded"
                rows={3}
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
                  <Loader2 className="animate-spin" size={16} /> Đang lưu...
                </>
              ) : (
                "Lưu thay đổi"
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};

export default ClassEditModal;
