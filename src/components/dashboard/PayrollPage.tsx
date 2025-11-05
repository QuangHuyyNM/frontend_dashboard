// src/components/dashboard/PayrollPage.tsx
import React, { useMemo, useState, useEffect } from "react";
import {
  FileText,
  Calculator,
  Loader2,
  Users,
  Clock,
  DownloadCloud,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Section } from "../common/Section";
import { User } from "../../types";
import { hasPermissions } from "../../utils/rbac";
import payrollService from "../../services/payrollService";
import PaymentModal from "../modals/PaymentModal";
import PayslipDetailModal from "../modals/PayslipDetailModal";
import toast, { Toaster } from "react-hot-toast";

interface PayrollPageProps {
  currentUser: User | null;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    amount || 0
  );

const SmallBadge: React.FC<{
  children: React.ReactNode;
  type?: "ok" | "warn";
}> = ({ children, type }) => (
  <span
    className={`px-4 py-1.5 text-sm font-medium rounded-full shadow-sm ${
      type === "ok"
        ? "bg-green-100 text-green-800"
        : "bg-yellow-100 text-yellow-800"
    }`}
  >
    {children}
  </span>
);

export const PayrollPage: React.FC<PayrollPageProps> = ({ currentUser }) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 7)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [running, setRunning] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailPayslip, setDetailPayslip] = useState<any | null>(null);
  const [detailPayments, setDetailPayments] = useState<any[]>([]);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [activePayslip, setActivePayslip] = useState<any | null>(null);

  const load = async (month?: number, year?: number) => {
    setIsLoading(true);
    try {
      const params: any = {};
      if (month) params.month = month;
      if (year) params.year = year;
      const res = await payrollService.fetchPayslips(params);
      if (Array.isArray(res)) setPayslips(res);
      else setPayslips(res.rows || []);
    } catch (err: any) {
      console.error(err);
      toast.error("Lỗi khi tải payslips: " + (err?.message || err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    load(m, y);
  }, [selectedDate]);

  const summary = useMemo(() => {
    const totalPayslips = payslips.length;
    const totalPayroll = payslips.reduce(
      (s, p) => s + Number(p.total_pay || p.totalPay || 0),
      0
    );
    const avgHourly = payslips.length
      ? payslips.reduce(
          (s, p) => s + Number(p.hourly_rate || p.hourlyRate || 0),
          0
        ) / payslips.length
      : 0;
    const paidCount = payslips.filter(
      (p) =>
        String(p.status || "")
          .toLowerCase()
          .includes("đã") ||
        String(p.status || "")
          .toLowerCase()
          .includes("paid")
    ).length;
    return { totalPayslips, totalPayroll, avgHourly, paidCount };
  }, [payslips]);

  const filtered = useMemo(() => {
    const q = (search || "").toLowerCase().trim();
    if (!q) return payslips;
    return payslips.filter((p: any) => {
      return (
        (p.employee_name || p.employeeName || "").toLowerCase().includes(q) ||
        (p.employee_id || p.employeeId || "")
          .toString()
          .toLowerCase()
          .includes(q) ||
        (p.employee_role || p.employeeRole || "").toLowerCase().includes(q)
      );
    });
  }, [payslips, search]);

  const handleRunPayroll = async (force = false) => {
    const [year, month] = selectedDate.split("-").map(Number);
    if (!hasPermissions(currentUser, ["RUN_PAYROLL"])) {
      toast.error("Bạn không có quyền chạy payroll");
      return;
    }
    if (
      !confirm(`Chạy payroll cho ${month}/${year}${force ? " (force)" : ""}?`)
    )
      return;
    setRunning(true);
    const id = toast.loading("Đang chạy payroll...");
    try {
      await payrollService.runPayroll(month, year, { force });
      toast.dismiss(id);
      toast.success("Chạy payroll thành công");
      await load(month, year);
    } catch (err: any) {
      console.error(err);
      toast.dismiss(id);
      toast.error(
        "Lỗi khi chạy payroll: " +
          (err?.response?.data?.message || err?.message || err)
      );
    } finally {
      setRunning(false);
    }
  };

  const openDetail = async (id: string) => {
    try {
      const res = await payrollService.fetchPayslipById(id);
      setDetailPayslip(res.payslip || null);
      setDetailPayments(res.payments || []);
      setDetailOpen(true);
    } catch (err: any) {
      console.error(err);
      toast.error("Lỗi khi lấy chi tiết payslip: " + (err?.message || err));
    }
  };

  const closeDetail = () => {
    setDetailOpen(false);
    setDetailPayslip(null);
    setDetailPayments([]);
  };

  const openPaymentModal = (p: any) => {
    setActivePayslip(p);
    setPaymentModalOpen(true);
  };

  const handlePaymentSubmit = async (payload: {
    amount: number;
    method: string;
    reference?: string | null;
    note?: string | null;
  }) => {
    if (!activePayslip) return;
    const id = toast.loading("Ghi nhận thanh toán...");
    try {
      await payrollService.markPaid(activePayslip.id, payload);
      toast.dismiss(id);
      toast.success("Thanh toán đã được ghi nhận");
      // refresh
      await load(activePayslip.month, activePayslip.year);
      if (detailOpen && detailPayslip && detailPayslip.id === activePayslip.id)
        openDetail(activePayslip.id);
      setPaymentModalOpen(false);
      setActivePayslip(null);
    } catch (err: any) {
      toast.dismiss(id);
      toast.error("Lỗi khi ghi nhận thanh toán: " + (err?.message || err));
      throw err;
    }
  };

  const handleRecalc = async (p: any) => {
    if (!hasPermissions(currentUser, ["RUN_PAYROLL"])) {
      toast.error("Bạn không có quyền thực hiện thao tác này");
      return;
    }
    if (
      !confirm(
        `Tính lại payslip của ${p.employee_name} cho ${p.month}/${p.year}?`
      )
    )
      return;
    const id = toast.loading("Đang tính lại...");
    try {
      await payrollService.recalcPayslip(p.id);
      toast.dismiss(id);
      toast.success("Tính lại thành công");
      await load(p.month, p.year);
      if (detailOpen && detailPayslip && detailPayslip.id === p.id)
        openDetail(p.id);
    } catch (err: any) {
      toast.dismiss(id);
      toast.error("Lỗi khi tính lại: " + (err?.message || err));
    }
  };

  const handleDelete = async (p: any) => {
    if (!hasPermissions(currentUser, ["RUN_PAYROLL"])) {
      toast.error("Bạn không có quyền thực hiện thao tác này");
      return;
    }
    if (
      !confirm(
        `Bạn có chắc muốn xóa payslip của ${p.employee_name} (${p.month}/${p.year})?`
      )
    )
      return;
    const id = toast.loading("Đang xóa...");
    try {
      await payrollService.deletePayslip(p.id);
      toast.dismiss(id);
      toast.success("Đã xóa payslip");
      await load(p.month, p.year);
      if (detailOpen && detailPayslip && detailPayslip.id === p.id)
        closeDetail();
    } catch (err: any) {
      toast.dismiss(id);
      toast.error("Lỗi khi xóa payslip: " + (err?.message || err));
    }
  };

  const handleDownloadPdf = async (p: any) => {
    const id = toast.loading("Tạo PDF...");
    try {
      const arrayBuffer = await payrollService.downloadPayslipPdf(p.id);
      toast.dismiss(id);
      const blob = new Blob([arrayBuffer], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `payslip-${p.employee_id || p.id}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success("PDF được tạo");
    } catch (err: any) {
      toast.dismiss(id);
      toast.error("Lỗi khi tải PDF: " + (err?.message || err));
    }
  };

  const exportCSV = () => {
    const headers = [
      "Employee ID",
      "Name",
      "Role",
      "Sessions",
      "Hours",
      "Hourly Rate",
      "Total Pay",
      "Paid",
      "Status",
    ];
    const rows = filtered.map((p: any) => {
      const hours = Number(p.teaching_hours ?? 0);
      const hourly_rate = Number(p.hourly_rate ?? 0);
      const total_pay = Number(p.total_pay ?? 0);
      const paid_amount = Number(p.paid_amount ?? 0);
      return [
        p.employee_id || "",
        p.employee_name || "",
        p.employee_role || "",
        p.teaching_sessions ?? 0,
        hours.toFixed(1),
        hourly_rate,
        total_pay,
        paid_amount,
        p.status ?? "",
      ];
    });
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `payslips_${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Section title="Bảng lương" icon={FileText}>
      <Toaster position="top-right" />
      <div className="flex flex-wrap items-center gap-4 mb-6">
        <div className="flex items-center gap-3 bg-green-100 px-4 py-2 rounded-full text-green-800 shadow-sm">
          <Users size={16} />
          <span className="font-medium">Nhân viên {summary.totalPayslips}</span>
        </div>

        <div className="flex items-center gap-3 bg-red-100 px-4 py-2 rounded-full text-red-800 shadow-sm">
          <Clock size={16} />
          <span className="font-medium">
            Tổng lương {formatCurrency(summary.totalPayroll)}
          </span>
        </div>

        <div className="flex items-center gap-3 bg-blue-100 px-4 py-2 rounded-full text-blue-800 shadow-sm">
          <Calculator size={16} />
          <span className="font-medium">
            Lương trung bình {formatCurrency(summary.avgHourly)}
          </span>
        </div>

        <input
          type="month"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-full shadow-sm focus:outline-none focus:ring-2 focus:ring-green-500"
        />

        {hasPermissions(currentUser, ["RUN_PAYROLL"]) && (
          <button
            onClick={() => handleRunPayroll(false)}
            disabled={running}
            className="inline-flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-full shadow-md hover:bg-green-700 transition-colors"
          >
            {running ? <Loader2 className="animate-spin" size={16} /> : null}
            <span className="font-medium">
              Tính lương tháng {selectedDate.split("-")[1]}
            </span>
          </button>
        )}

        {hasPermissions(currentUser, ["RUN_PAYROLL"]) && (
          <button
            onClick={() => handleRunPayroll(true)}
            disabled={running}
            title="Force: xóa rồi tạo lại payslips cho tháng"
            className="inline-flex items-center gap-2 px-4 py-2 bg-white text-red-600 border border-red-300 rounded-full shadow-sm hover:bg-red-50 transition-colors"
          >
            <RefreshCw size={16} /> Force
          </button>
        )}

        <button
          onClick={exportCSV}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-full shadow-sm hover:bg-gray-50 transition-colors"
        >
          <DownloadCloud size={16} />
          Export CSV
        </button>
      </div>

      <div className="text-sm text-gray-500 mb-4 flex justify-between">
        <span>Danh sách payslips + {filtered.length} bản ghi</span>
        <span>
          Chú ý: dữ liệu hiển thị phụ thuộc vào nguồn payslips trên server
        </span>
      </div>

      <div className="bg-white rounded-2xl shadow-md overflow-hidden border border-gray-200">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Nhân sự
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Số buổi
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tổng giờ
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Lương/giờ
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tổng lương
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Trạng thái
              </th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500">
                  Đang tải...
                </td>
              </tr>
            ) : filtered.length > 0 ? (
              filtered.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">
                      {p.employee_name}
                    </div>
                    <div className="text-xs text-gray-500">
                      {p.employee_role} - {p.employee_id}
                    </div>
                    <div className="text-xs text-gray-400">
                      Tháng {String(p.month).padStart(2, "0")}/{p.year}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {p.teaching_sessions ?? 0}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {Number(p.teaching_hours ?? 0).toFixed(1)} giờ
                  </td>
                  <td className="px-6 py-4 text-right">
                    {formatCurrency(p.hourly_rate ?? 0)}
                  </td>
                  <td className="px-6 py-4 text-right font-medium">
                    {formatCurrency(p.total_pay ?? 0)}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <SmallBadge
                      type={String(p.status).includes("Đã") ? "ok" : "warn"}
                    >
                      {p.status}
                    </SmallBadge>
                  </td>
                  <td className="px-6 py-4 text-center space-x-3">
                    <button
                      onClick={() => openDetail(p.id)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      Chi tiết
                    </button>
                    <button
                      onClick={() => openPaymentModal(p)}
                      className="bg-green-100 text-green-800 px-3 py-1 rounded-md"
                    >
                      Thanh toán
                    </button>
                    <button
                      onClick={() => handleRecalc(p)}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      Tính Payslip
                    </button>
                    <button
                      onClick={() => handleDownloadPdf(p)}
                      className="text-gray-600 hover:text-gray-900"
                    >
                      PDF
                    </button>
                    <button
                      onClick={() => handleDelete(p)}
                      className="text-red-600 hover:text-red-900"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={7} className="text-center py-12 text-gray-500">
                  <div className="flex flex-col items-center gap-2">
                    <FileText size={36} className="text-gray-300" />
                    <div className="font-semibold text-lg">
                      Chưa có dữ liệu lương.
                    </div>
                    <div className="text-sm">
                      Chọn tháng và nhấn "Tính lương" để tạo payslips.
                    </div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaymentModal
        open={paymentModalOpen}
        payslip={activePayslip}
        onClose={() => {
          setPaymentModalOpen(false);
          setActivePayslip(null);
        }}
        onSubmit={handlePaymentSubmit}
      />

      <PayslipDetailModal
        open={detailOpen}
        payslip={detailPayslip}
        payments={detailPayments}
        currentUser={currentUser}
        onClose={closeDetail}
        onDownloadPdf={(p) => handleDownloadPdf(p)}
        onRecalc={(p) => handleRecalc(p)}
        onOpenPayment={(p) => {
          setActivePayslip(p);
          setPaymentModalOpen(true);
        }}
        onDelete={(p) => handleDelete(p)}
      />
    </Section>
  );
};

export default PayrollPage;
