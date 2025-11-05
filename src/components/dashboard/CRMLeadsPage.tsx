// src/components/dashboard/CRMLeadsPage.tsx
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  Megaphone,
  PlusCircle,
  Filter,
  MoreVertical,
  Search,
  ChevronDown,
  Edit,
  Trash,
  Eye,
} from "lucide-react";
import { Lead, User } from "../../types";
import leadsService from "../../services/leadService";
import { Modal } from "../common/Modal";
import classNames from "classnames";

interface Props {
  staff: User[]; // để map assigned_to -> display name
  currentUser?: User | null;
}

const STATUS_OPTIONS = [
  "Mới",
  "Đã liên hệ",
  "Hẹn test",
  "Đã chốt",
  "Không tiềm năng",
];

export const CRMLeadsPage: React.FC<Props> = ({
  staff,
  currentUser = null,
}) => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [viewing, setViewing] = useState<Lead | null>(null);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState("last_contacted:desc");

  // debounce search & filters
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      load();
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status, assignedTo, limit, sort]);

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [page]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await leadsService.fetchLeads({
        page,
        limit,
        q: q || undefined,
        status: status || undefined,
        assigned_to: assignedTo || undefined,
        sort,
      });
      setLeads(data.rows || []);
      setTotal(data.total || 0);
    } catch (err: any) {
      console.error("fetchLeads error:", err);
      // If error message contains permission / auth keywords, show clear message
      const msg = err?.message || String(err) || "Không thể tải leads";
      if (
        msg.toLowerCase().includes("permission") ||
        msg.toLowerCase().includes("forbidden") ||
        msg.includes("403")
      ) {
        setError(
          "Bạn không có quyền thực hiện thao tác này (403). Vui lòng kiểm tra phân quyền."
        );
      } else if (
        msg.toLowerCase().includes("unauthorized") ||
        msg.includes("401")
      ) {
        setError(
          "Chưa đăng nhập hoặc phiên hết hạn (401). Vui lòng đăng nhập lại."
        );
      } else {
        setError(msg);
      }
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, q, status, assignedTo, sort]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const staffMap = useMemo(() => {
    const map: Record<string, string> = {};
    staff.forEach((s) => (map[s.id] = s.name || s.id));
    return map;
  }, [staff]);

  // CRUD handlers
  const handleCreate = async (payload: Partial<Lead>) => {
    try {
      setLoading(true);
      setError(null);
      await leadsService.createLead(payload);
      setCreating(false);
      setPage(1);
      await load();
    } catch (e: any) {
      console.error("createLead error:", e);
      const msg = e?.message || "Tạo thất bại";
      if (msg.toLowerCase().includes("forbidden") || msg.includes("403")) {
        alert("Bạn không có quyền tạo lead (403).");
      } else {
        alert(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (id: string, payload: Partial<Lead>) => {
    try {
      setLoading(true);
      setError(null);
      await leadsService.updateLead(id, payload);
      setEditing(null);
      await load();
    } catch (e: any) {
      console.error("updateLead error:", e);
      const msg = e?.message || "Cập nhật thất bại";
      if (msg.toLowerCase().includes("forbidden") || msg.includes("403")) {
        alert("Bạn không có quyền cập nhật lead (403).");
      } else {
        alert(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Xác nhận xóa lead này?")) return;
    try {
      setLoading(true);
      setError(null);
      await leadsService.deleteLead(id);
      await load();
    } catch (e: any) {
      console.error("deleteLead error:", e);
      const msg = e?.message || "Xóa thất bại";
      if (msg.toLowerCase().includes("forbidden") || msg.includes("403")) {
        alert("Bạn không có quyền xóa lead (403).");
      } else {
        alert(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  // UI small subcomponents
  const EmptyState = () => (
    <div className="p-12 text-center">
      <Megaphone className="mx-auto text-gray-300" size={48} />
      <h3 className="mt-4 text-lg font-semibold">Chưa có lead nào</h3>
      <p className="mt-2 text-sm text-gray-500">
        Bắt đầu bằng cách thêm lead đầu tiên của bạn.
      </p>
      <div className="mt-6 flex justify-center">
        <button
          disabled={loading}
          onClick={() => setCreating(true)}
          className="px-6 py-2 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-xl shadow hover:scale-[1.02] transition-transform"
        >
          Thêm lead
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-3">
            <Megaphone className="text-indigo-600" />
            CRM Leads
          </h1>
          <p className="text-sm text-gray-500">
            Quản lý tiềm năng—từ lead đến khách hàng. Giao diện chuyên nghiệp,
            trực quan.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm theo tên, điện thoại hoặc id..."
              className="pl-10 pr-4 py-2 border rounded-xl w-72 focus:ring-2 focus:ring-indigo-300"
            />
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={16}
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border rounded-xl"
          >
            <option value="">Tất cả trạng thái</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={assignedTo}
            onChange={(e) => {
              setAssignedTo(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 border rounded-xl"
          >
            <option value="">Tất cả người phụ trách</option>
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="px-2 py-2 border rounded-xl"
          >
            <option value={6}>6 / trang</option>
            <option value={12}>12 / trang</option>
            <option value={24}>24 / trang</option>
          </select>

          <button
            disabled={loading}
            onClick={() => setCreating(true)}
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-xl flex items-center gap-2 shadow hover:shadow-lg"
          >
            <PlusCircle size={16} /> Thêm Lead
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin inline-block">
              <svg className="h-10 w-10 text-indigo-600" viewBox="0 0 50 50">
                <circle
                  cx="25"
                  cy="25"
                  r="20"
                  stroke="currentColor"
                  strokeWidth="5"
                  fill="none"
                  strokeLinecap="round"
                ></circle>
              </svg>
            </div>
            <div className="mt-4 text-gray-600">Đang tải...</div>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-red-600">{error}</div>
        ) : leads.length === 0 ? (
          <EmptyState />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full table-auto">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600">
                      Họ & tên
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600">
                      Số điện thoại
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600">
                      Nguồn
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600">
                      Người phụ trách
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600">
                      Trạng thái
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600">
                      Liên hệ cuối
                    </th>
                    <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y">
                  {leads.map((lead, i) => (
                    <tr
                      key={lead.id}
                      className={classNames(
                        "hover:bg-indigo-50 transition-colors",
                        i % 2 === 0 ? "bg-white" : "bg-gray-50"
                      )}
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-sm text-gray-900">
                          {lead.name}
                        </div>
                        <div className="text-xs text-gray-500">{lead.id}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-800">
                          {lead.phone || "—"}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 text-blue-800">
                          {lead.source || "—"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-800">
                        {lead.assigned_to
                          ? staffMap[lead.assigned_to] || lead.assigned_to
                          : "Chưa gán"}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={classNames(
                            "px-3 py-1 text-xs font-semibold rounded-full",
                            {
                              "bg-green-100 text-green-700":
                                lead.status === "Đã chốt",
                              "bg-yellow-100 text-yellow-700":
                                lead.status === "Đã liên hệ" ||
                                lead.status === "Hẹn test",
                              "bg-gray-100 text-gray-700":
                                lead.status === "Mới" || !lead.status,
                              "bg-red-100 text-red-700":
                                lead.status === "Không tiềm năng",
                            }
                          )}
                        >
                          {lead.status || "Mới"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {lead.last_contacted
                          ? new Date(lead.last_contacted).toLocaleDateString(
                              "vi-VN"
                            )
                          : "—"}
                      </td>
                      <td className="px-4 py-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            disabled={loading}
                            onClick={() => setViewing(lead)}
                            title="Xem"
                            className="p-2 hover:bg-gray-100 rounded-md text-indigo-600"
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            disabled={loading}
                            onClick={() => setEditing(lead)}
                            title="Sửa"
                            className="p-2 hover:bg-gray-100 rounded-md text-amber-600"
                          >
                            <Edit size={16} />
                          </button>
                          <button
                            disabled={loading}
                            onClick={() => handleDelete(lead.id)}
                            title="Xóa"
                            className="p-2 hover:bg-red-50 rounded-md text-red-600"
                          >
                            <Trash size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* footer / pagination */}
            <div className="px-6 py-4 bg-gray-50 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="text-sm text-gray-600">
                Hiển thị {leads.length} / Tổng {total}
              </div>
              <div className="flex items-center gap-2">
                <button
                  className="px-3 py-1 border rounded disabled:opacity-50"
                  onClick={() => setPage(1)}
                  disabled={page <= 1}
                >
                  «
                </button>
                <button
                  className="px-3 py-1 border rounded disabled:opacity-50"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                >
                  Trước
                </button>
                <div className="px-3 py-1 border rounded text-sm">
                  Trang {page} / {totalPages}
                </div>
                <button
                  className="px-3 py-1 border rounded disabled:opacity-50"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                >
                  Sau
                </button>
                <button
                  className="px-3 py-1 border rounded disabled:opacity-50"
                  onClick={() => setPage(totalPages)}
                  disabled={page >= totalPages}
                >
                  »
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {creating && (
        <Modal title="Thêm Lead mới" onClose={() => setCreating(false)}>
          <LeadForm
            initial={{}}
            staff={staff}
            onCancel={() => setCreating(false)}
            onSave={handleCreate}
          />
        </Modal>
      )}

      {viewing && (
        <Modal
          title="Chi tiết Lead"
          onClose={() => setViewing(null)}
          size="large"
        >
          <LeadView
            lead={viewing}
            staffMap={staffMap}
            onClose={() => setViewing(null)}
            onEdit={() => {
              setEditing(viewing);
              setViewing(null);
            }}
          />
        </Modal>
      )}

      {editing && (
        <Modal title="Chỉnh sửa Lead" onClose={() => setEditing(null)}>
          <LeadForm
            initial={editing}
            staff={staff}
            onCancel={() => setEditing(null)}
            onSave={(payload) => handleUpdate(editing.id, payload)}
          />
        </Modal>
      )}
    </div>
  );
};

/* ---------- small components: LeadForm, LeadView ---------- */

const LeadForm: React.FC<{
  initial: Partial<Lead>;
  staff: User[];
  onSave: (p: Partial<Lead>) => void;
  onCancel: () => void;
}> = ({ initial, staff, onSave, onCancel }) => {
  const [name, setName] = useState(initial.name || "");
  const [phone, setPhone] = useState(initial.phone || "");
  const [source, setSource] = useState(initial.source || "");
  const [assigned_to, setAssignedTo] = useState(initial.assigned_to || "");
  const [status, setStatus] = useState(initial.status || "Mới");
  const [saving, setSaving] = useState(false);

  const submit = async (e?: any) => {
    e?.preventDefault();
    if (!name.trim()) return alert("Tên bắt buộc");
    setSaving(true);
    try {
      await onSave({
        name,
        phone,
        source,
        assigned_to,
        status,
        last_contacted: new Date().toISOString().slice(0, 10),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-sm font-medium">Họ & tên</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full mt-1 p-3 border rounded-xl"
        />
      </div>
      <div>
        <label className="text-sm font-medium">Số điện thoại</label>
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="w-full mt-1 p-3 border rounded-xl"
        />
      </div>
      <div>
        <label className="text-sm font-medium">Nguồn</label>
        <input
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="w-full mt-1 p-3 border rounded-xl"
          placeholder="Facebook / Website / Walk-in..."
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <select
          value={assigned_to}
          onChange={(e) => setAssignedTo(e.target.value)}
          className="p-3 border rounded-xl"
        >
          <option value="">Chọn người phụ trách</option>
          {staff.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="p-3 border rounded-xl"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border rounded-xl"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 bg-indigo-600 text-white rounded-xl"
        >
          {saving ? "Đang lưu..." : "Lưu"}
        </button>
      </div>
    </form>
  );
};

const LeadView: React.FC<{
  lead: Lead;
  staffMap: Record<string, string>;
  onClose: () => void;
  onEdit: () => void;
}> = ({ lead, staffMap, onClose, onEdit }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-bold">{lead.name}</h3>
          <div className="text-sm text-gray-500">{lead.id}</div>
          <div className="text-sm mt-2">
            <strong>Số điện thoại:</strong> {lead.phone || "—"}
          </div>
          <div className="text-sm">
            <strong>Nguồn:</strong> {lead.source || "—"}
          </div>
          <div className="text-sm">
            <strong>Người phụ trách:</strong>{" "}
            {lead.assigned_to
              ? staffMap[lead.assigned_to] || lead.assigned_to
              : "Chưa gán"}
          </div>
          <div className="text-sm">
            <strong>Trạng thái:</strong> {lead.status || "Mới"}
          </div>
          <div className="text-sm">
            <strong>Liên hệ cuối:</strong>{" "}
            {lead.last_contacted
              ? new Date(lead.last_contacted).toLocaleString("vi-VN")
              : "—"}
          </div>
        </div>
        <div className="text-right">
          <div className="text-green-600 font-semibold">Priority</div>
          <div className="mt-4 flex flex-col gap-2">
            <button
              onClick={onEdit}
              className="px-3 py-2 bg-amber-500 text-white rounded-lg"
            >
              Chỉnh sửa
            </button>
            <button onClick={onClose} className="px-3 py-2 border rounded-lg">
              Đóng
            </button>
          </div>
        </div>
      </div>

      <div className="p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">Ghi chú & lịch sử</h4>
        <div className="text-sm text-gray-600">
          (Phần lịch sử / note có thể được load thêm từ API riêng — hiện demo
          hiển thị placeholder.)
        </div>
      </div>
    </div>
  );
};

export default CRMLeadsPage;
