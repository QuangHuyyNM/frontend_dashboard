import React, { useEffect, useMemo, useState } from "react";
import {
  Wallet,
  DollarSign,
  Clock,
  AlertCircle,
  Send,
  Search,
  Eye,
  X,
} from "lucide-react";
import { Section } from "../common/Section";
import { StatCard } from "../common/StatCard";
import invoicesService, { Invoice } from "../../services/invoiceService";
import paymentsService from "../../services/paymentsService";
import classNames from "classnames";

const formatCurrency = (v: number) => v.toLocaleString("vi-VN");

const AccountsReceivablePage: React.FC = () => {
  const [q, setQ] = useState("");
  const [filterStatus, setFilterStatus] = useState<
    "all" | "pending" | "overdue" | "paid"
  >("all");
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(12);

  // modal: payment
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<"BANK" | "CASH" | "OTHER">("BANK");
  const [actionLoading, setActionLoading] = useState(false);

  // modal: view
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewInvoice, setViewInvoice] = useState<Invoice | null>(null);

  // modal: remind confirmation
  const [remindModalOpen, setRemindModalOpen] = useState(false);
  const [remindInvoice, setRemindInvoice] = useState<Invoice | null>(null);

  // stats derived
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      const byQ =
        q.trim() === "" ||
        (inv.student_name || "").toLowerCase().includes(q.toLowerCase()) ||
        (inv.invoice_number || "").toLowerCase().includes(q.toLowerCase());
      const byStatus =
        filterStatus === "all" ||
        (filterStatus === "pending" &&
          (inv.status === "UNPAID" || inv.status === "PARTIAL")) ||
        (filterStatus === "overdue" && inv.status === "OVERDUE") ||
        (filterStatus === "paid" && inv.status === "PAID");
      return byQ && byStatus;
    });
  }, [invoices, q, filterStatus]);

  const totalOutstanding = useMemo(
    () =>
      filteredInvoices
        .filter((i) => i.status !== "PAID")
        .reduce((s, i) => s + Number(i.total_amount - (i.paid_amount || 0)), 0),
    [filteredInvoices]
  );
  const overdueAmount = useMemo(
    () =>
      filteredInvoices
        .filter((i) => i.status === "OVERDUE")
        .reduce((s, i) => s + Number(i.total_amount - (i.paid_amount || 0)), 0),
    [filteredInvoices]
  );
  const pendingCount = useMemo(
    () =>
      filteredInvoices.filter(
        (i) => i.status === "UNPAID" || i.status === "PARTIAL"
      ).length,
    [filteredInvoices]
  );

  const fetchList = async () => {
    setLoading(true);
    try {
      const params: any = { page, limit };
      if (q) params.q = q;
      if (filterStatus) params.status = filterStatus;
      const res = await invoicesService.fetchInvoices(params);
      setInvoices(res.rows || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      console.error("fetch invoices error", err);
      alert(err?.message || "Không thể tải hóa đơn");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, [page, limit]);

  // actions
  const openPayModal = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setPayAmount(Number((inv.total_amount || 0) - (inv.paid_amount || 0)));
    setPayMethod("BANK");
    setPayModalOpen(true);
  };

  const handleRecordPayment = async () => {
    if (!selectedInvoice) return;
    if (!payAmount || payAmount <= 0) return alert("Số tiền không hợp lệ");
    setActionLoading(true);
    try {
      const payload = {
        amount: payAmount,
        method: payMethod,
        note: `Ghi nhận từ UI`,
      };
      await paymentsService.recordPayment(selectedInvoice.id, payload);
      await fetchList();
      setPayModalOpen(false);
      setSelectedInvoice(null);
    } catch (err: any) {
      console.error("record payment error", err);
      alert(err?.message || "Ghi nhận thanh toán thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendReminder = async () => {
    if (!remindInvoice) return;
    setActionLoading(true);
    try {
      await invoicesService.sendReminder(remindInvoice.id, {
        reminder_type: "MANUAL",
        channel: "INAPP",
        details: `Manual reminder by UI`,
      });
      alert("Đã gửi nhắc nhở (log).");
      setRemindModalOpen(false);
      setRemindInvoice(null);
    } catch (err: any) {
      console.error("send reminder", err);
      alert(err?.message || "Gửi nhắc nhở thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  const openViewModal = (inv: Invoice) => {
    setViewInvoice(inv);
    setViewModalOpen(true);
  };

  const openRemindModal = (inv: Invoice) => {
    setRemindInvoice(inv);
    setRemindModalOpen(true);
  };

  return (
    <div className="space-y-8 p-6 bg-gradient-to-b from-gray-50 to-white min-h-screen">
      <div className="flex items-center justify-between">
        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
          Công nợ & Nhắc phí
        </h1>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={20}
            />
            <input
              type="text"
              placeholder="Tìm kiếm khách hàng hoặc hóa đơn..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 w-72"
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="px-4 py-2 border border-gray-200 rounded-xl focus:outline-none"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="pending">Chờ thanh toán</option>
            <option value="overdue">Quá hạn</option>
            <option value="paid">Đã thanh toán</option>
          </select>
          <button
            onClick={fetchList}
            className="px-4 py-2 bg-slate-100 rounded"
          >
            Làm mới
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          title="Tổng công nợ"
          value={formatCurrency(totalOutstanding)}
          icon={DollarSign}
          color="bg-emerald-600"
          suffix=" VND"
        />
        <StatCard
          title="Quá hạn"
          value={formatCurrency(overdueAmount)}
          icon={AlertCircle}
          color="bg-red-600"
          suffix=" VND"
        />
        <StatCard
          title="Hóa đơn chờ"
          value={pendingCount}
          icon={Clock}
          color="bg-yellow-600"
          suffix=" hóa đơn"
        />
      </div>

      <Section title="Danh sách hóa đơn" icon={Wallet}>
        <div className="overflow-x-auto">
          <table className="w-full bg-white rounded-2xl border border-gray-100 shadow-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500">
                  Mã
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500">
                  Khách hàng
                </th>
                <th className="px-6 py-4 text-right text-xs font-bold text-gray-500">
                  Số tiền
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500">
                  Ngày đến hạn
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500">
                  Trạng thái
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500">
                  Còn nợ
                </th>
                <th className="px-6 py-4 text-left text-xs font-bold text-gray-500">
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredInvoices.map((inv) => {
                const outstanding =
                  Number(inv.total_amount || 0) - Number(inv.paid_amount || 0);
                return (
                  <tr
                    key={inv.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 font-mono text-sm font-semibold">
                      {inv.invoice_number}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {inv.student_name || inv.student_id || "-"}
                    </td>
                    <td className="px-6 py-4 text-right text-sm font-semibold">
                      {formatCurrency(Number(inv.total_amount || 0))} VND
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {inv.due_date
                        ? new Date(inv.due_date).toLocaleDateString("vi-VN")
                        : "-"}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span
                        className={classNames(
                          "inline-flex px-2 py-1 text-xs rounded-full font-semibold",
                          {
                            "bg-green-100 text-green-800":
                              inv.status === "PAID",
                            "bg-yellow-100 text-yellow-800":
                              inv.status === "PARTIAL" ||
                              inv.status === "UNPAID",
                            "bg-red-100 text-red-800": inv.status === "OVERDUE",
                          }
                        )}
                      >
                        {inv.status === "PAID"
                          ? "Đã thanh toán"
                          : inv.status === "OVERDUE"
                          ? "Quá hạn"
                          : inv.status === "PARTIAL"
                          ? "Thanh toán một phần"
                          : "Chờ thanh toán"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      {outstanding > 0
                        ? `${formatCurrency(outstanding)} VND`
                        : "-"}
                    </td>
                    <td className="px-6 py-4 text-sm flex gap-2">
                      {outstanding > 0 && (
                        <button
                          onClick={() => openPayModal(inv)}
                          className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg"
                        >
                          Ghi nhận thanh toán
                        </button>
                      )}
                      {outstanding > 0 && (
                        <button
                          onClick={() => openRemindModal(inv)}
                          className="px-3 py-1 bg-amber-50 text-amber-700 rounded-lg flex items-center gap-1"
                        >
                          <Send size={14} /> Nhắc
                        </button>
                      )}
                      <button
                        onClick={() => openViewModal(inv)}
                        className="px-3 py-1 bg-slate-50 text-slate-700 rounded-lg flex items-center gap-1"
                      >
                        <Eye size={14} /> Xem
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-12 text-center text-gray-500"
                  >
                    Không có hóa đơn phù hợp
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 bg-gray-50 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Hiển thị {filteredInvoices.length} / Tổng {total}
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
              className="px-3 py-1 border rounded"
            >
              Trước
            </button>
            <div className="px-3 py-1 border rounded text-sm">Trang {page}</div>
            <button
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 border rounded"
            >
              Sau
            </button>
          </div>
        </div>
      </Section>

      {/* Payment Modal */}
      {payModalOpen && selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                Ghi nhận thanh toán - {selectedInvoice.invoice_number}
              </h3>
              <button
                onClick={() => setPayModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="text-gray-600">Khách hàng:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {selectedInvoice.student_name || selectedInvoice.student_id}
                </div>
                <div className="text-gray-600">Tổng:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {formatCurrency(Number(selectedInvoice.total_amount))} VND
                </div>
                <div className="text-gray-600">Đã thanh toán:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {formatCurrency(Number(selectedInvoice.paid_amount || 0))} VND
                </div>
                <div className="text-gray-600">Còn nợ:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {formatCurrency(
                    Number(selectedInvoice.total_amount || 0) -
                      Number(selectedInvoice.paid_amount || 0)
                  )}{" "}
                  VND
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Số tiền thanh toán
                </label>
                <input
                  type="number"
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Phương thức
                </label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as any)}
                  className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                >
                  <option value="BANK">Chuyển khoản</option>
                  <option value="CASH">Tiền mặt</option>
                  <option value="OTHER">Khác</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  onClick={() => setPayModalOpen(false)}
                  className="px-6 py-2.5 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                >
                  Hủy
                </button>
                <button
                  onClick={handleRecordPayment}
                  disabled={actionLoading}
                  className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {actionLoading ? "Đang lưu..." : "Ghi nhận"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewModalOpen && viewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                Chi tiết hóa đơn - {viewInvoice.invoice_number}
              </h3>
              <button
                onClick={() => setViewModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="text-gray-600">Khách hàng:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {viewInvoice.student_name || viewInvoice.student_id || "-"}
                </div>
                <div className="text-gray-600">Tổng tiền:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {formatCurrency(Number(viewInvoice.total_amount || 0))} VND
                </div>
                <div className="text-gray-600">Đã thu:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {formatCurrency(Number(viewInvoice.paid_amount || 0))} VND
                </div>
                <div className="text-gray-600">Còn nợ:</div>
                <div className="font-semibold text-gray-900 text-right">
                  {formatCurrency(
                    Number(viewInvoice.total_amount || 0) -
                      Number(viewInvoice.paid_amount || 0)
                  )}{" "}
                  VND
                </div>
                <div className="text-gray-600">Ngày đến hạn:</div>
                <div className="text-right">
                  {viewInvoice.due_date
                    ? new Date(viewInvoice.due_date).toLocaleDateString("vi-VN")
                    : "-"}
                </div>
                <div className="text-gray-600">Trạng thái:</div>
                <div className="text-right">
                  <span
                    className={classNames(
                      "px-3 py-1 rounded-full text-xs font-semibold",
                      {
                        "bg-emerald-100 text-emerald-800":
                          viewInvoice.status === "PAID",
                        "bg-amber-100 text-amber-800":
                          viewInvoice.status === "PARTIAL" ||
                          viewInvoice.status === "UNPAID",
                        "bg-red-100 text-red-800":
                          viewInvoice.status === "OVERDUE",
                      }
                    )}
                  >
                    {viewInvoice.status === "PAID"
                      ? "Đã thanh toán"
                      : viewInvoice.status === "OVERDUE"
                      ? "Quá hạn"
                      : viewInvoice.status === "PARTIAL"
                      ? "Thanh toán một phần"
                      : "Chờ thanh toán"}
                  </span>
                </div>
                <div className="text-gray-600">Ghi chú:</div>
                <div className="text-right text-gray-500">
                  {viewInvoice.notes || "-"}
                </div>
              </div>
              <div className="flex justify-end pt-4 border-t border-gray-100">
                <button
                  onClick={() => setViewModalOpen(false)}
                  className="px-6 py-2.5 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-colors"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Remind Confirmation Modal */}
      {remindModalOpen && remindInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                Xác nhận gửi nhắc nhở
              </h3>
              <button
                onClick={() => setRemindModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-gray-700">
                Bạn có chắc muốn gửi nhắc nhở cho hóa đơn{" "}
                <span className="font-semibold">
                  {remindInvoice.invoice_number}
                </span>{" "}
                của khách hàng{" "}
                <span className="font-semibold">
                  {remindInvoice.student_name || remindInvoice.student_id}
                </span>
                ?
              </p>
              <p className="text-sm text-gray-500">
                Nhắc nhở sẽ được ghi log và gửi qua kênh INAPP (thông báo trong
                hệ thống).
              </p>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  onClick={() => setRemindModalOpen(false)}
                  className="px-6 py-2.5 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-colors disabled:opacity-50"
                  disabled={actionLoading}
                >
                  Hủy
                </button>
                <button
                  onClick={handleSendReminder}
                  className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-yellow-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                  disabled={actionLoading}
                >
                  {actionLoading ? "Đang gửi..." : "Gửi nhắc nhở"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export { AccountsReceivablePage };
export default AccountsReceivablePage;
