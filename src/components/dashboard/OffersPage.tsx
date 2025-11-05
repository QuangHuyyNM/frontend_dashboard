import React, { useState, useEffect, useCallback } from "react";
import {
  Ticket,
  PlusCircle,
  Search,
  ChevronDown,
  Percent,
  DollarSign,
  Calendar,
  Users,
  Edit,
  Trash2,
  Eye,
  RefreshCw
} from "lucide-react";
import { Section } from "../common/Section";
import { User } from "../../types";
import { hasPermissions } from "../../utils/rbac";
import { admissionsService, Voucher } from "../../services/admissionsService";
import { toast } from "react-hot-toast";
import { Modal } from "../common/Modal";

interface OffersPageProps {
  staff: User[];
}

export const OffersPage: React.FC<OffersPageProps> = ({ staff }) => {
  const currentUser = staff && staff.length > 0 ? staff[0] : undefined;

  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(12);
  const [total, setTotal] = useState<number>(0);

  // modal states
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Voucher | null>(null);
  const [viewing, setViewing] = useState<Voucher | null>(null);

  const fetchVouchers = useCallback(async (opts?: { page?: number; limit?: number; search?: string; status?: string }) => {
    setLoading(true);
    try {
      const params = {
        page: opts?.page ?? page,
        limit: opts?.limit ?? limit,
        search: typeof opts?.search !== "undefined" ? opts?.search : searchTerm,
        status: (typeof opts?.status !== "undefined" ? opts?.status : statusFilter) === "ALL" ? undefined : (opts?.status ?? statusFilter),
      } as any;

      const data = await admissionsService.getVouchers(params);

      if (data && Array.isArray(data.data)) {
        setVouchers(data.data);
      } else if (data && Array.isArray((data as any).rows)) {
        setVouchers((data as any).rows);
      } else {
        setVouchers([]);
      }

      if (data && data.pagination) {
        setPage(data.pagination.page || 1);
        setLimit(data.pagination.limit || limit);
        setTotal(data.pagination.total || 0);
      } else if (Array.isArray(data.data)) {
        setTotal((data.data || []).length);
      } else {
        setTotal(0);
      }
    } catch (err: any) {
      console.error("fetchVouchers error", err);
      if (err?.response?.status === 403) {
        toast.error("Bạn không có quyền xem voucher (403).");
      } else {
        toast.error("Lỗi khi tải danh sách voucher");
      }
    } finally {
      setLoading(false);
    }
  }, [page, limit, searchTerm, statusFilter]);

  useEffect(() => {
    fetchVouchers({ page: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // debounce simple (400ms)
  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      fetchVouchers({ page: 1, search: searchTerm, status: statusFilter });
    }, 400);
    return () => clearTimeout(t);
  }, [searchTerm, statusFilter, limit]);

  useEffect(() => {
    fetchVouchers({ page, limit });
  }, [page]);

  const handleCreateOpen = () => setCreating(true);
  const handleCreateClose = () => setCreating(false);

  const handleView = (v: Voucher) => setViewing(v);
  const handleViewClose = () => setViewing(null);

  const handleEdit = (v: Voucher) => setEditing(v);
  const handleEditClose = () => setEditing(null);

  const handleDelete = async (id: string) => {
    if (!confirm("Xác nhận xóa voucher này?")) return;
    try {
      await admissionsService.deleteVoucher(id);
      toast.success("Xóa thành công");
      fetchVouchers({ page, limit });
    } catch (err) {
      console.error(err);
      toast.error("Xóa thất bại");
    }
  };

  const onCreate = async (payload: any) => {
    try {
      const res = await admissionsService.createVoucher(payload);
      toast.success("Tạo voucher thành công");
      setCreating(false);
      fetchVouchers({ page: 1, limit });
    } catch (err) {
      console.error(err);
      toast.error("Tạo voucher thất bại");
    }
  };

  const onUpdate = async (id: string, payload: any) => {
    try {
      await admissionsService.updateVoucher(id, payload);
      toast.success("Cập nhật voucher thành công");
      setEditing(null);
      fetchVouchers({ page, limit });
    } catch (err) {
      console.error(err);
      toast.error("Cập nhật thất bại");
    }
  };

  const getDiscountDisplay = (v: Voucher) => {
    return v.discount_type === "PERCENTAGE"
      ? `${v.discount_value}%`
      : new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(v.discount_value);
  };

  const getUsesLeft = (v: Voucher) => {
    return v.max_uses === 0 ? "Vô hạn" : `${Math.max(0, v.max_uses - (v.used_count || 0))} / ${v.max_uses}`;
  };

  const getStatusColor = (status: Voucher["status"]) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-100 text-green-800 border-green-200";
      case "INACTIVE":
        return "bg-gray-100 text-gray-800 border-gray-200";
      case "EXPIRED":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-blue-100 text-blue-800 border-blue-200";
    }
  };

  const filteredVouchers = vouchers.filter((v) =>
    (v.code || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (v.description || "").toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(total / limit || 1));

  return (
    <Section
      title="Ưu đãi & Voucher"
      icon={Ticket}
      actions={
        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm code hoặc mô tả..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
            />
          </div>

          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-200">
            <option value="ALL">Tất cả trạng thái</option>
            <option value="ACTIVE">Đang hoạt động</option>
            <option value="INACTIVE">Tạm dừng</option>
            <option value="EXPIRED">Hết hạn</option>
          </select>

          <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }} className="px-3 py-2 border rounded-xl text-sm">
            <option value={6}>6 / trang</option>
            <option value={12}>12 / trang</option>
            <option value={24}>24 / trang</option>
          </select>

          <button type="button" onClick={() => fetchVouchers({ page: 1, limit })} className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 rounded-xl text-sm transition-all duration-200" title="Làm mới">
            <RefreshCw size={16} />
          </button>

          {hasPermissions(currentUser, ["EDIT_CRM"]) && (
            <button type="button" onClick={handleCreateOpen} className="flex items-center gap-2 px-6 py-2.5 text-sm bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg transition-all duration-200 font-semibold transform hover:scale-105">
              <PlusCircle size={16} /> Thêm Voucher
            </button>
          )}
        </div>
      }
    >
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Code</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Mô tả</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Giảm giá</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Hiệu lực</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Sử dụng</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Trạng thái</th>
                <th className="px-4 py-4 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>

            <tbody className="bg-white divide-y divide-gray-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <div className="flex items-center justify-center gap-3">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                      <div className="text-gray-600">Đang tải voucher...</div>
                    </div>
                  </td>
                </tr>
              ) : filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <Ticket className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                    <p className="text-lg font-medium">Chưa có ưu đãi nào</p>
                    <p className="mt-1">Bắt đầu bằng cách thêm voucher đầu tiên.</p>
                  </td>
                </tr>
              ) : (
                filteredVouchers.map((voucher) => (
                  <tr key={voucher.id} className="transition-all duration-200 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button type="button" onClick={() => handleView(voucher)} className="font-semibold text-blue-700 hover:text-blue-900 hover:underline transition-colors flex items-center gap-2">
                        <span>{voucher.code}</span>
                        <ChevronDown size={14} className="opacity-50" />
                      </button>
                    </td>

                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate" title={voucher.description}>{voucher.description}</td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                        {voucher.discount_type === "PERCENTAGE" ? <Percent size={12} className="mr-1" /> : <DollarSign size={12} className="mr-1" />}
                        {getDiscountDisplay(voucher)}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex items-center gap-1">
                        <Calendar size={14} />
                        {voucher.valid_from ? new Date(voucher.valid_from).toLocaleDateString("vi-VN", { month: "short", day: "numeric" }) : "—"}
                        {" - "}
                        {voucher.valid_to ? new Date(voucher.valid_to).toLocaleDateString("vi-VN", { month: "short", day: "numeric" }) : "—"}
                      </div>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        <Users size={12} className="mr-1" />
                        {getUsesLeft(voucher)}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(voucher.status)}`}>{voucher.status}</span>
                    </td>

                    <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex justify-end gap-1">
                        {hasPermissions(currentUser, ["EDIT_CRM"]) && (
                          <>
                            <button type="button" onClick={() => handleView(voucher)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="Xem chi tiết"><Eye size={16} /></button>
                            <button type="button" onClick={() => handleEdit(voucher)} className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-all" title="Chỉnh sửa"><Edit size={16} /></button>
                            <button type="button" onClick={() => handleDelete(voucher.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all" title="Xóa"><Trash2 size={16} /></button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {(!loading && filteredVouchers.length > 0) && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="text-sm text-gray-500">Hiển thị {filteredVouchers.length} / Tổng {total}</div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setPage(1)} disabled={page <= 1} className="px-3 py-1 border rounded disabled:opacity-50">«</button>
              <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="px-3 py-1 border rounded disabled:opacity-50">Trước</button>

              <div className="px-3 py-1 border rounded text-sm">Trang {page} / {totalPages}</div>

              <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className="px-3 py-1 border rounded disabled:opacity-50">Sau</button>
              <button type="button" onClick={() => setPage(totalPages)} disabled={page >= totalPages} className="px-3 py-1 border rounded disabled:opacity-50">»</button>
            </div>
          </div>
        )}
      </div>

      {/* Modals: Create / Edit / View */}
      {creating && (
        <Modal title="Thêm Voucher" onClose={handleCreateClose}>
          <VoucherForm onCancel={handleCreateClose} onSave={onCreate} />
        </Modal>
      )}

      {editing && (
        <Modal title="Chỉnh sửa Voucher" onClose={handleEditClose}>
          <VoucherForm initial={editing} onCancel={handleEditClose} onSave={async (p) => onUpdate(editing.id, p)} />
        </Modal>
      )}

      {viewing && (
        <Modal title="Chi tiết Voucher" size="large" onClose={handleViewClose}>
          <VoucherView voucher={viewing} onClose={handleViewClose} onEdit={() => { setEditing(viewing); setViewing(null); }} />
        </Modal>
      )}
    </Section>
  );
};

export default OffersPage;

/* ---------------- VoucherForm component ---------------- */

const VoucherForm: React.FC<{ initial?: Partial<Voucher>; onSave: (p: any) => Promise<void>; onCancel: () => void }> = ({ initial = {}, onSave, onCancel }) => {
  const [code, setCode] = useState(initial.code || "");
  const [description, setDescription] = useState(initial.description || "");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED">((initial.discount_type as any) || "PERCENTAGE");
  const [discountValue, setDiscountValue] = useState<number>((initial.discount_value as any) || 0);
  const [minPurchase, setMinPurchase] = useState<number>((initial.min_purchase as any) || 0);
  const [maxUses, setMaxUses] = useState<number>((initial.max_uses as any) || 0);
  const [validFrom, setValidFrom] = useState<string>(initial.valid_from ? formatDateInput(initial.valid_from) : "");
  const [validTo, setValidTo] = useState<string>(initial.valid_to ? formatDateInput(initial.valid_to) : "");
  const [applicableCourses, setApplicableCourses] = useState<string>((initial.applicable_courses && Array.isArray(initial.applicable_courses)) ? (initial.applicable_courses as string[]).join(",") : (initial.applicable_courses as any) || "");
  const [saving, setSaving] = useState(false);

  function formatDateInput(d: string | Date) {
    const dt = new Date(d);
    if (!isFinite(dt.getTime())) return "";
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const day = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!code.trim()) return toast.error("Code là bắt buộc");
    setSaving(true);
    const payload: any = {
      code: code.trim(),
      description: description.trim(),
      discount_type: discountType,
      discount_value: Number(discountValue || 0),
      min_purchase: Number(minPurchase || 0),
      max_uses: Number(maxUses || 0),
      valid_from: validFrom || null,
      valid_to: validTo || null,
      applicable_courses: applicableCourses ? applicableCourses.split(",").map(s => s.trim()).filter(Boolean) : null,
    };

    try {
      await onSave(payload);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label className="text-sm font-medium">Mã code</label>
        <input value={code} onChange={(e) => setCode(e.target.value)} className="w-full mt-1 p-3 border rounded-xl" />
      </div>

      <div>
        <label className="text-sm font-medium">Mô tả</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="w-full mt-1 p-3 border rounded-xl" rows={3} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)} className="p-3 border rounded-xl">
          <option value="PERCENTAGE">Phần trăm</option>
          <option value="FIXED">Cố định</option>
        </select>
        <input type="number" value={discountValue} onChange={(e) => setDiscountValue(Number(e.target.value))} className="p-3 border rounded-xl" placeholder="Giá trị giảm" />
        <input type="number" value={minPurchase} onChange={(e) => setMinPurchase(Number(e.target.value))} className="p-3 border rounded-xl" placeholder="Tối thiểu (VND)" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input type="number" value={maxUses} onChange={(e) => setMaxUses(Number(e.target.value))} className="p-3 border rounded-xl" placeholder="Số lần tối đa (0 = vô hạn)" />
        <input type="text" value={applicableCourses} onChange={(e) => setApplicableCourses(e.target.value)} className="p-3 border rounded-xl" placeholder="Danh sách course (C001,C002)" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="p-3 border rounded-xl" />
        <input type="date" value={validTo} onChange={(e) => setValidTo(e.target.value)} className="p-3 border rounded-xl" />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t">
        <button type="button" onClick={onCancel} className="px-4 py-2 border rounded-xl">Hủy</button>
        <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white rounded-xl">{saving ? 'Đang lưu...' : 'Lưu'}</button>
      </div>
    </form>
  );
};

/* ---------------- VoucherView component ---------------- */

const VoucherView: React.FC<{ voucher: Voucher; onClose: () => void; onEdit: () => void }> = ({ voucher, onClose, onEdit }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-xl font-bold">{voucher.code}</h3>
          <div className="text-sm text-gray-500">{voucher.description}</div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-700">
            <div><strong>Giảm giá:</strong> {voucher.discount_type === 'PERCENTAGE' ? `${voucher.discount_value}%` : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(voucher.discount_value)}</div>
            <div><strong>Hiệu lực:</strong> {voucher.valid_from} — {voucher.valid_to}</div>
            <div><strong>Sử dụng:</strong> {voucher.max_uses === 0 ? 'Vô hạn' : `${voucher.used_count || 0} / ${voucher.max_uses}`}</div>
            <div><strong>Trạng thái:</strong> {voucher.status}</div>
          </div>
        </div>

        <div className="text-right flex flex-col gap-2">
          <button type="button" onClick={onEdit} className="px-3 py-2 bg-amber-500 text-white rounded-lg">Chỉnh sửa</button>
          <button type="button" onClick={onClose} className="px-3 py-2 border rounded-lg">Đóng</button>
        </div>
      </div>

      <div className="p-4 bg-gray-50 rounded-lg">
        <h4 className="font-semibold mb-2">Chi tiết thêm</h4>
        <div className="text-sm text-gray-600">Applicable courses: {Array.isArray(voucher.applicable_courses) ? voucher.applicable_courses.join(', ') : String(voucher.applicable_courses)}</div>
      </div>
    </div>
  );
};
