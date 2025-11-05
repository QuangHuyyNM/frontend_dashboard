// src/components/dashboard/AdmissionsSchedulePage.tsx
import React, { useEffect, useMemo, useState } from "react";
import {
  PhoneCall,
  Calendar,
  Clock,
  User,
  MapPin,
  Plus,
  Edit,
  Trash2,
  CheckCircle,
  XCircle,
  Loader2,
  Search,
} from "lucide-react";
import { Section } from "../common/Section";
import appointmentsService, {
  Appointment,
  AppointmentPayload,
} from "../../services/appointmentsService";
import { Lead } from "../../types";
import classNames from "classnames";

// props: staff, leads (from parent)
interface AdmissionsSchedulePageProps {
  staff: { id: string; name: string }[];
  leads: Lead[];
}

const DATE_TO_COMPARE = new Date().toISOString().slice(0, 10);

const formatDate = (d: string) => {
  try {
    return new Date(d).toLocaleDateString("vi-VN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return d;
  }
};

export const AdmissionsSchedulePage: React.FC<AdmissionsSchedulePageProps> = ({
  staff,
  leads,
}) => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("");
  const [filterAssigned, setFilterAssigned] = useState<string>("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [searchTimer, setSearchTimer] = useState<number | null>(null);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (q) params.q = q;
      if (filterStatus) params.status = filterStatus;
      if (filterAssigned) params.assigned_to = filterAssigned;
      const res = await appointmentsService.fetchAppointments(params);
      setAppointments(res.rows || []);
      setTotal(res.total || 0);
    } catch (err) {
      console.error("fetch appointments error", err);
      setAppointments([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  // debounce filters / q
  useEffect(() => {
    if (searchTimer) window.clearTimeout(searchTimer);
    const t = window.setTimeout(() => {
      setPage(1);
      fetchList();
    }, 350);
    setSearchTimer(t);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, filterStatus, filterAssigned]);

  const upcoming = useMemo(() => {
    return appointments
      .filter((a) => a.status === "pending" && a.date >= DATE_TO_COMPARE)
      .sort((a, b) =>
        (a.date + " " + a.time).localeCompare(b.date + " " + b.time)
      );
  }, [appointments]);

  const past = useMemo(() => {
    return appointments
      .filter((a) => !(a.status === "pending" && a.date >= DATE_TO_COMPARE))
      .sort((a, b) =>
        (b.date + " " + b.time).localeCompare(a.date + " " + a.time)
      );
  }, [appointments]);

  const openAdd = () => {
    setShowAddModal(true);
    setSelected(null);
  };

  const openEdit = (appt: Appointment) => {
    setSelected(appt);
    setShowAddModal(true);
  };

  const closeModal = () => {
    setShowAddModal(false);
    setSelected(null);
  };

  const handleCreateOrUpdate = async (
    payload: AppointmentPayload,
    id?: string
  ) => {
    setActionLoading(true);
    try {
      if (id) {
        await appointmentsService.updateAppointment(id, payload);
      } else {
        await appointmentsService.createAppointment(payload);
      }
      await fetchList();
      closeModal();
    } catch (err: any) {
      console.error("save appt error", err);
      alert(err?.message || "Lưu thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatus = async (id: string, status: Appointment["status"]) => {
    setActionLoading(true);
    try {
      await appointmentsService.updateStatus(id, status);
      await fetchList();
    } catch (err) {
      console.error("update status", err);
      alert("Cập nhật trạng thái thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Xác nhận xóa lịch hẹn?")) return;
    setActionLoading(true);
    try {
      await appointmentsService.deleteAppointment(id);
      await fetchList();
    } catch (err) {
      console.error("delete appt", err);
      alert("Xóa thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <Section
      title="Lịch hẹn & Gọi"
      icon={PhoneCall}
      actions={
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={16}
            />
            <input
              placeholder="Tìm Lịch hẹn / Lead..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10 pr-3 py-2 rounded-full border border-gray-200 w-72 focus:ring-2 focus:ring-blue-300 shadow-sm"
            />
          </div>

          <div className="hidden md:flex items-center gap-2">
            <select
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border rounded-lg bg-white"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="pending">Chờ</option>
              <option value="completed">Hoàn thành</option>
              <option value="cancelled">Hủy</option>
            </select>

            <select
              value={filterAssigned}
              onChange={(e) => {
                setFilterAssigned(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 border rounded-lg bg-white"
            >
              <option value="">Tất cả người phụ trách</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={openAdd}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-green-500 text-white rounded-full shadow-lg transform active:scale-95"
          >
            <Plus size={16} /> Thêm lịch hẹn
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-gradient-to-r from-white to-gray-50 p-6 rounded-2xl border border-gray-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-3">
                <Calendar size={22} className="text-blue-600" /> Lịch hẹn sắp
                tới
              </h3>
              <div className="text-sm text-gray-500">
                Góc nhìn nhanh — sắp xếp theo ngày
              </div>
            </div>

            {loading ? (
              <div className="p-12 text-center">
                <Loader2
                  className="animate-spin mx-auto text-blue-600"
                  size={36}
                />
              </div>
            ) : upcoming.length === 0 ? (
              <div className="p-8 bg-white rounded-lg text-center text-gray-500 border border-dashed">
                Chưa có lịch hẹn sắp tới
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcoming.slice(0, 6).map((appt) => (
                  <div
                    key={appt.id}
                    className="bg-white rounded-xl border border-gray-100 p-4 shadow hover:shadow-lg transition transform hover:-translate-y-0.5"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex items-start gap-3">
                        <div
                          className={classNames(
                            "p-3 rounded-xl flex items-center justify-center shadow-sm",
                            appt.type === "call"
                              ? "bg-gradient-to-br from-blue-50 to-blue-100 text-blue-600"
                              : "bg-gradient-to-br from-green-50 to-green-100 text-green-600"
                          )}
                        >
                          {appt.type === "call" ? (
                            <PhoneCall size={18} />
                          ) : (
                            <MapPin size={18} />
                          )}
                        </div>
                        <div>
                          <div className="text-sm text-gray-500">
                            {appt.lead_name || "—"}
                          </div>
                          <div className="font-semibold text-gray-900">
                            {appt.lead_phone || appt.lead_id}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={classNames(
                            "px-2 py-1 rounded-full text-xs font-semibold",
                            {
                              "bg-yellow-50 text-yellow-800":
                                appt.status === "pending",
                              "bg-green-50 text-green-800":
                                appt.status === "completed",
                              "bg-red-50 text-red-800":
                                appt.status === "cancelled",
                            }
                          )}
                        >
                          {appt.status === "pending"
                            ? "Chờ"
                            : appt.status === "completed"
                            ? "Hoàn thành"
                            : "Hủy"}
                        </div>
                        <div className="text-sm text-gray-500 mt-2">
                          {formatDate(appt.date)}
                        </div>
                        <div className="text-lg font-bold">{appt.time}</div>
                      </div>
                    </div>

                    {appt.location && (
                      <div className="mt-3 text-sm text-gray-600 flex items-center gap-2">
                        <MapPin size={14} />
                        {appt.location}
                      </div>
                    )}
                    {appt.notes && (
                      <div
                        className="mt-2 text-sm text-gray-700 italic max-w-md truncate"
                        title={appt.notes}
                      >
                        {appt.notes}
                      </div>
                    )}

                    <div className="flex gap-2 mt-4">
                      <button
                        onClick={() => openEdit(appt)}
                        className="flex-1 py-2 bg-gray-50 rounded-md text-sm hover:bg-gray-100 border"
                      >
                        <Edit size={14} className="inline mr-2" />
                        Chi tiết
                      </button>
                      <button
                        onClick={() => handleStatus(appt.id, "completed")}
                        className="py-2 px-3 bg-emerald-50 text-emerald-700 rounded-md hover:bg-emerald-100"
                        title="Đánh dấu hoàn thành"
                      >
                        <CheckCircle />
                      </button>
                      <button
                        onClick={() => handleStatus(appt.id, "cancelled")}
                        className="py-2 px-3 bg-red-50 text-red-700 rounded-md hover:bg-red-100"
                        title="Hủy lịch"
                      >
                        <XCircle />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Clock size={20} className="text-gray-600" /> Lịch sử gần đây
                </h3>
                <div className="text-sm text-gray-500">Tổng quan hoạt động</div>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y table-fixed">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">
                        Lead
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">
                        Loại
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">
                        Thời gian
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500">
                        Ghi chú
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">
                        Trạng thái
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500">
                        Hành động
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {past.map((appt) => (
                      <tr key={appt.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <User size={16} className="text-gray-400" />
                            <div>
                              <div className="text-sm font-medium text-gray-900">
                                {appt.lead_name || appt.lead_id}
                              </div>
                              <div className="text-xs text-gray-500">
                                {appt.lead_phone || "—"}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {appt.type === "call" ? "Gọi điện" : "Hẹn gặp"}
                        </td>
                        <td className="px-4 py-3 text-sm text-gray-600">
                          {formatDate(appt.date)} {appt.time}
                        </td>
                        <td
                          className="px-4 py-3 text-sm text-gray-700 max-w-xs truncate"
                          title={appt.notes}
                        >
                          {appt.notes}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span
                            className={classNames(
                              "inline-flex px-2 py-1 rounded-full text-xs font-semibold",
                              {
                                "bg-green-100 text-green-800":
                                  appt.status === "completed",
                                "bg-red-100 text-red-800":
                                  appt.status === "cancelled",
                                "bg-yellow-100 text-yellow-800":
                                  appt.status === "pending",
                              }
                            )}
                          >
                            {appt.status === "completed"
                              ? "Hoàn thành"
                              : appt.status === "cancelled"
                              ? "Hủy"
                              : "Chờ"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <button
                              onClick={() => openEdit(appt)}
                              className="text-indigo-600 hover:text-indigo-900"
                            >
                              <Edit size={16} />
                            </button>
                            <button
                              onClick={() => handleDelete(appt.id)}
                              className="text-red-600 hover:text-red-900"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="px-4 py-3 bg-gray-50 flex items-center justify-between mt-4 rounded-b">
                <div className="text-sm text-gray-600">
                  Hiển thị {appointments.length} / Tổng {total}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPage(1)}
                    disabled={page <= 1}
                    className="px-2 py-1 border rounded disabled:opacity-50"
                  >
                    «
                  </button>
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="px-3 py-1 border rounded disabled:opacity-50"
                  >
                    Trước
                  </button>
                  <div className="px-3 py-1 border rounded text-sm">
                    Trang {page}
                  </div>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 border rounded"
                  >
                    Sau
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: quick stats / upcoming mini calendar */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl p-4 border shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs text-gray-500">Tổng lịch hẹn</div>
                <div className="text-2xl font-bold">{total}</div>
              </div>
              <div className="text-right">
                <div className="text-xs text-gray-500">Sắp tới</div>
                <div className="text-lg font-semibold">{upcoming.length}</div>
              </div>
            </div>
            <div className="mt-4">
              <div className="text-sm text-gray-600">Người phụ trách</div>
              <div className="flex flex-wrap gap-2 mt-2">
                {staff.slice(0, 6).map((s) => (
                  <div
                    key={s.id}
                    className="px-3 py-1 bg-gray-100 rounded-full text-sm"
                  >
                    {s.name}
                  </div>
                ))}
                {staff.length > 6 && (
                  <div className="px-3 py-1 bg-gray-100 rounded-full text-sm">
                    +{staff.length - 6}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border shadow-sm">
            <div className="text-sm text-gray-500">Lịch nhỏ</div>
            <div className="mt-3">
              {upcoming.slice(0, 5).map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between py-2"
                >
                  <div className="text-sm">
                    <div className="font-medium">
                      {u.lead_name || u.lead_id}
                    </div>
                    <div className="text-xs text-gray-500">
                      {formatDate(u.date)} • {u.time}
                    </div>
                  </div>
                  <div className="text-sm text-gray-400">
                    {u.type === "call" ? <PhoneCall /> : <MapPin />}
                  </div>
                </div>
              ))}
              {upcoming.length === 0 && (
                <div className="text-sm text-gray-500">Không có</div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showAddModal && (
        <AppointmentModal
          open={showAddModal}
          onClose={closeModal}
          onSave={handleCreateOrUpdate}
          leads={leads}
          staff={staff}
          initial={selected || null}
          loading={actionLoading}
        />
      )}
    </Section>
  );
};

export default AdmissionsSchedulePage;

/* ---------------- Appointment Modal component ---------------- */

interface AppointmentModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (payload: AppointmentPayload, id?: string) => void;
  leads: Lead[];
  staff: { id: string; name: string }[];
  initial: Appointment | null;
  loading?: boolean;
}

const AppointmentModal: React.FC<AppointmentModalProps> = ({
  open,
  onClose,
  onSave,
  leads,
  staff,
  initial,
  loading,
}) => {
  const [leadId, setLeadId] = useState<string>(initial?.lead_id || "");
  const [assignedTo, setAssignedTo] = useState<string>(
    initial?.assigned_to || ""
  );
  const [date, setDate] = useState<string>(
    initial?.date || new Date().toISOString().slice(0, 10)
  );
  const [time, setTime] = useState<string>(initial?.time || "09:00");
  const [type, setType] = useState<"call" | "meeting">(initial?.type || "call");
  const [location, setLocation] = useState<string>(initial?.location || "");
  const [notes, setNotes] = useState<string>(initial?.notes || "");

  useEffect(() => {
    setLeadId(initial?.lead_id || "");
    setAssignedTo(initial?.assigned_to || "");
    setDate(initial?.date || new Date().toISOString().slice(0, 10));
    setTime(initial?.time || "09:00");
    setType(initial?.type || "call");
    setLocation(initial?.location || "");
    setNotes(initial?.notes || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!date || !time) return alert("Vui lòng chọn ngày và giờ");
    const payload: AppointmentPayload = {
      lead_id: leadId || null,
      assigned_to: assignedTo || null,
      date,
      time,
      type,
      location: location || null,
      notes: notes || null,
    };
    onSave(payload, initial?.id);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl z-10 overflow-hidden border">
        <div className="p-6 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 flex items-center justify-center text-white shadow">
              <Calendar />
            </div>
            <div>
              <h3 className="text-lg font-semibold">
                {initial ? "Chỉnh sửa lịch hẹn" : "Thêm lịch hẹn mới"}
              </h3>
              <div className="text-sm text-gray-500">
                Điền thông tin lịch hẹn và nhấn Lưu
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-800"
          >
            <XCircle />
          </button>
        </div>
        <form onSubmit={submit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Lead (tùy chọn)
              </label>
              <select
                value={leadId || ""}
                onChange={(e) => setLeadId(e.target.value)}
                className="w-full p-3 border rounded-lg bg-white"
              >
                <option value="">-- Chọn lead --</option>
                {leads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} • {l.phone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Người phụ trách (tùy chọn)
              </label>
              <select
                value={assignedTo || ""}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full p-3 border rounded-lg bg-white"
              >
                <option value="">-- Chọn nhân sự --</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Ngày
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full p-3 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Giờ
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full p-3 border rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Loại
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as any)}
                className="w-full p-3 border rounded-lg"
              >
                <option value="call">Gọi điện</option>
                <option value="meeting">Hẹn gặp</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Địa điểm
              </label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Nếu hẹn gặp..."
                className="w-full p-3 border rounded-lg"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Ghi chú
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              className="w-full p-3 border rounded-lg"
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded-lg"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg shadow"
            >
              {loading ? "Đang lưu..." : initial ? "Lưu thay đổi" : "Thêm lịch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
