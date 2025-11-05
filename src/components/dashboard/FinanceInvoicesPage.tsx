// src/components/dashboard/FinanceInvoicesPage.tsx
import React, { useEffect, useState, useMemo } from "react";
import {
  Receipt,
  PlusCircle,
  Search,
  DollarSign,
  Eye,
  Trash,
  Edit,
  Loader2,
} from "lucide-react";
import financeService, {
  InvoiceCreatePayload,
  PaymentCreatePayload,
} from "../../services/financeService";
import { Modal } from "../common/Modal";
import {
  User,
  Course,
  ClassInfo,
  Student,
  Invoice,
  InvoiceStatus,
  Payment,
} from "../../types";
import { getAuthToken } from "../../services/axiosClient";

// --- Props ---
interface Props {
  currentUser: User | null;
  students: Student[];
  courses: Course[];
  classes: ClassInfo[];
}

const DEFAULT_LIMIT = 9;

// --- Helpers ---
const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    value
  );
const InvoiceStatusBadge = ({ status }: { status: InvoiceStatus }) => {
  const styles: Record<string, string> = {
    PAID: "bg-green-100 text-green-800",
    PARTIAL: "bg-yellow-100 text-yellow-800",
    UNPAID: "bg-gray-100 text-gray-800",
    OVERDUE: "bg-red-100 text-red-800",
    CANCELLED: "bg-gray-100 text-gray-500 line-through",
  };
  return (
    <span
      className={`px-2.5 py-1 text-xs font-bold rounded-full ${
        styles[status] || "bg-gray-100 text-gray-800"
      }`}
    >
      {status}
    </span>
  );
};

// ---------------- Helper subcomponents ----------------
function CreateInvoiceForm({
  onCreate,
  onCancel,
  courses = [],
  classes = [],
  currentUser,
  students = [],
}: any) {
  const [studentId, setStudentId] = useState<string>("");
  const [studentName, setStudentName] = useState("");
  const [classCode, setClassCode] = useState("");
  const [courseId, setCourseId] = useState("");
  const [totalAmount, setTotalAmount] = useState<number>(0);
  const [issuedDate, setIssuedDate] = useState<string>(
    new Date().toISOString().slice(0, 10)
  );
  const [dueDate, setDueDate] = useState<string>("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  // voucher states
  const [voucherCode, setVoucherCode] = useState<string>("");
  const [voucherChecking, setVoucherChecking] = useState(false);
  const [voucherValid, setVoucherValid] = useState<boolean | null>(null);
  const [voucherMessage, setVoucherMessage] = useState<string>("");
  const [voucherPreview, setVoucherPreview] = useState<{
    discount_amount: number;
    new_total: number;
  } | null>(null);

  useEffect(() => {
    if (studentId) {
      const s = students.find((st: any) => String(st.id) === String(studentId));
      setStudentName(
        s ? `${s.firstName || s.name || ""} ${s.lastName || ""}`.trim() : ""
      );
    } else {
      setStudentName("");
    }
  }, [studentId, students]);

  // watch totalAmount / courseId / voucherCode changes: reset preview when needed
  useEffect(() => {
    setVoucherValid(null);
    setVoucherMessage("");
    setVoucherPreview(null);
  }, [totalAmount, courseId, voucherCode]);

  const submit = async (e: any) => {
    e?.preventDefault();
    setSaving(true);
    try {
      const payload: InvoiceCreatePayload & { voucher_code?: string } = {
        student_id: studentId || null,
        student_name: studentName || null,
        class_code: classCode || null,
        course_id: courseId || null,
        total_amount: totalAmount,
        issued_date: issuedDate,
        due_date: dueDate || null,
        notes: notes || null,
        created_by: currentUser?.id || null,
      } as any;

      if (voucherValid && voucherCode) {
        // if voucher has been validated successfully, include voucher_code
        payload.voucher_code = voucherCode.trim();
      }

      await onCreate(payload as any);
    } catch (err) {
      console.error(err);
      alert("Tạo thất bại");
    } finally {
      setSaving(false);
    }
  };

  const checkVoucher = async () => {
    const code = String(voucherCode || "").trim();
    if (!code) {
      setVoucherValid(false);
      setVoucherMessage("Vui lòng nhập mã voucher.");
      setVoucherPreview(null);
      return;
    }
    setVoucherChecking(true);
    setVoucherValid(null);
    setVoucherMessage("");
    setVoucherPreview(null);

    try {
      const token = getAuthToken();
      const resp = await fetch("/api/vouchers/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          code,
          total_amount: totalAmount || 0,
          course_id: courseId || undefined,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        setVoucherValid(false);
        setVoucherMessage(data?.message || "Voucher không hợp lệ");
        setVoucherPreview(null);
      } else {
        // response expected: { valid: true, discount_amount, new_total, voucher: {...} }
        if (data?.valid) {
          setVoucherValid(true);
          setVoucherMessage("Voucher hợp lệ");
          setVoucherPreview({
            discount_amount: Number(data.discount_amount || 0),
            new_total: Number(data.new_total || totalAmount),
          });
        } else {
          setVoucherValid(false);
          setVoucherMessage(data?.message || "Voucher không hợp lệ");
          setVoucherPreview(null);
        }
      }
    } catch (err: any) {
      console.error("checkVoucher", err);
      setVoucherValid(false);
      setVoucherMessage("Lỗi kiểm tra voucher");
      setVoucherPreview(null);
    } finally {
      setVoucherChecking(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Chọn học viên (tùy chọn)
          </label>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          >
            <option value="">-- Chọn học viên --</option>
            {students.map((s: any) => (
              <option key={s.id} value={s.id}>
                {s.firstName || s.name || s.fullName || s.student_name}{" "}
                {s.lastName ? " " + s.lastName : ""}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Tên học viên (nếu mới)
          </label>
          <input
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm placeholder-gray-400"
            placeholder="Tên sẽ được lưu nếu không chọn học viên có sẵn"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Lớp (tùy chọn)
          </label>
          <select
            value={classCode}
            onChange={(e) => setClassCode(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          >
            <option value="">-- Chọn lớp --</option>
            {classes.map((c: any) => (
              <option key={c.classCode || c.code} value={c.classCode || c.code}>
                {c.classCode || c.code} — {c.courseName || c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Khóa học (tùy chọn)
          </label>
          <select
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          >
            <option value="">-- Chọn khóa --</option>
            {courses.map((c: any) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Tổng tiền (VND)
        </label>
        <input
          type="number"
          value={totalAmount}
          onChange={(e) => setTotalAmount(Number(e.target.value))}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm text-lg font-semibold"
        />
      </div>

      {/* Voucher input */}
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Mã voucher (nếu có)
        </label>
        <div className="flex gap-2">
          <input
            value={voucherCode}
            onChange={(e) => setVoucherCode(e.target.value)}
            placeholder="Nhập mã voucher để kiểm tra"
            className="flex-1 border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          />
          <button
            type="button"
            onClick={checkVoucher}
            disabled={voucherChecking}
            className="px-4 py-2 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
          >
            {voucherChecking ? "Đang kiểm tra..." : "Kiểm tra"}
          </button>
        </div>
        <div className="mt-2 text-sm">
          {voucherValid === true && voucherPreview && (
            <div className="text-emerald-700">
              ✓ Voucher hợp lệ — Giảm{" "}
              {formatCurrency(voucherPreview.discount_amount)} — Tổng sau giảm:{" "}
              {formatCurrency(voucherPreview.new_total)}
            </div>
          )}
          {voucherValid === false && (
            <div className="text-red-600">
              {voucherMessage || "Voucher không hợp lệ"}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Ngày phát hành
          </label>
          <input
            type="date"
            value={issuedDate}
            onChange={(e) => setIssuedDate(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Ngày đáo hạn
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Ghi chú
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-6 py-2.5 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-colors duration-200 disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? "Đang tạo..." : "Tạo hóa đơn"}
        </button>
      </div>
    </form>
  );
}

function InvoiceDetailView({ data, onAddPayment, onApplyVoucher }: any) {
  // data may be { invoice, payments } or invoice itself
  const [inv, setInv] = useState<any>(data?.invoice ? data.invoice : data);
  const [payments, setPayments] = useState<any[]>(data?.payments || []);

  useEffect(() => {
    // update local state if parent passes new data
    setInv(data?.invoice ? data.invoice : data);
    setPayments(data?.payments || []);
  }, [data]);

  const [applying, setApplying] = useState(false);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const apply = async () => {
    const c = String(code || "").trim();
    if (!c) {
      setMessage("Nhập mã voucher để áp.");
      return;
    }
    setApplying(true);
    setMessage(null);
    try {
      // call parent handler if provided
      if (onApplyVoucher) {
        await onApplyVoucher(inv.id, c);
        // reload invoice details from backend to reflect discount
        try {
          const det = await financeService.getInvoiceDetails(inv.id);
          // det may be invoice object or { invoice, payments }
          if ((det as any).invoice) {
            setInv((det as any).invoice);
            setPayments((det as any).payments || []);
          } else {
            setInv(det as any);
          }
        } catch (e) {
          console.warn("reload invoice after apply voucher failed", e);
        }
        setMessage("Áp voucher thành công.");
      } else {
        // fallback: do direct fetch (use getAuthToken)
        const token = getAuthToken();
        const resp = await fetch(
          `/api/finance/invoices/${inv.id}/apply-voucher`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ code: c }),
          }
        );
        const data = await resp.json();
        if (!resp.ok) {
          setMessage(data?.message || "Áp voucher thất bại");
        } else {
          // try reload details
          try {
            const det = await financeService.getInvoiceDetails(inv.id);
            if ((det as any).invoice) {
              setInv((det as any).invoice);
              setPayments((det as any).payments || []);
            } else {
              setInv(det as any);
            }
          } catch (e) {
            console.warn("reload invoice after apply voucher failed", e);
          }
          setMessage("Áp voucher thành công.");
        }
      }
    } catch (err: any) {
      console.error("apply voucher", err);
      setMessage(err?.message || "Lỗi khi áp voucher");
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-50 rounded-xl p-6">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-bold text-2xl text-gray-900">
              {inv.invoice_number || inv.id}
            </h3>
            <p className="text-sm text-gray-500 mt-1">
              {inv.student_name || "—"}
            </p>
            <p className="text-xs text-gray-400 mt-2">
              Ngày phát hành:{" "}
              {inv.issued_date?.slice?.(0, 10) || inv.issued_date} • Đáo hạn:{" "}
              {inv.due_date?.slice?.(0, 10) || "—"}
            </p>
            {inv.voucher_code && (
              <div className="mt-2 text-sm text-emerald-700">
                Voucher: <strong>{inv.voucher_code}</strong> — Giảm:{" "}
                {inv.discount_amount
                  ? formatCurrency(Number(inv.discount_amount))
                  : "—"}
              </div>
            )}
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold text-emerald-600">
              {Number(inv.total_amount || 0).toLocaleString()} ₫
            </p>
            <p className="text-sm text-gray-500">Tổng tiền</p>
          </div>
        </div>
      </div>

      {/* voucher apply area */}
      {!inv.voucher_code && (
        <div className="bg-white border rounded-xl p-4">
          <div className="flex items-center gap-2">
            <input
              placeholder="Mã voucher"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="flex-1 border rounded-xl p-2"
            />
            <button
              onClick={apply}
              disabled={applying}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl"
            >
              {applying ? "Đang áp..." : "Áp voucher"}
            </button>
          </div>
          {message && (
            <div className="mt-2 text-sm text-gray-600">{message}</div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-emerald-50 rounded-xl">
          <div className="text-sm text-gray-600 font-medium">Đã thu</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {Number(inv.paid_amount || 0).toLocaleString()} ₫
          </div>
        </div>
        <div className="p-6 bg-gray-50 rounded-xl">
          <div className="text-sm text-gray-600 font-medium">Còn lại</div>
          <div className="text-2xl font-bold text-gray-900 mt-1">
            {(
              Number(inv.total_amount || 0) - Number(inv.paid_amount || 0)
            ).toLocaleString()}{" "}
            ₫
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xl font-bold text-gray-900">
            Lịch sử thanh toán
          </h4>
          <button
            onClick={onAddPayment}
            className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-semibold flex items-center gap-2 hover:bg-emerald-700 transition-colors duration-200"
          >
            Thêm thanh toán
          </button>
        </div>
        {payments.length === 0 ? (
          <div className="p-8 bg-gray-50 rounded-xl text-center text-gray-500 font-medium">
            Chưa có thanh toán nào được ghi nhận.
          </div>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {payments.map((p: any) => (
              <div
                key={p.id}
                className="p-4 bg-gray-50 rounded-xl flex items-center justify-between hover:bg-gray-100 transition-colors duration-200"
              >
                <div className="flex-1">
                  <div className="font-semibold text-gray-900">
                    {Number(p.amount).toLocaleString()} ₫
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    {new Date(p.paid_at).toLocaleString("vi-VN")} •{" "}
                    {p.method || "—"}
                  </div>
                </div>
                <div className="text-sm text-gray-500 min-w-0 text-right truncate">
                  {p.reference || "—"}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PaymentForm({ invoice, onSubmit, onCancel, currentUser }: any) {
  const dueAmount =
    Number(invoice.total_amount || 0) - Number(invoice.paid_amount || 0);
  const [amount, setAmount] = useState<number>(dueAmount);
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // If invoice prop changes, update default amount
    setAmount(
      Number(invoice.total_amount || 0) - Number(invoice.paid_amount || 0)
    );
  }, [invoice]);

  const submit = async (e: any) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit({
        invoice_id: invoice.id,
        amount,
        method,
        reference,
        note,
        created_by: currentUser?.id || null,
      });
    } catch (err) {
      console.error(err);
      alert("Ghi nhận thất bại");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Số tiền thanh toán (VND)
        </label>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm text-lg font-semibold"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Phương thức thanh toán
        </label>
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
        >
          <option value="CASH">Tiền mặt</option>
          <option value="BANK">Chuyển khoản</option>
          <option value="OTHER">Khác</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Mã giao dịch / Số tham chiếu
        </label>
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm placeholder-gray-400"
          placeholder="Ví dụ: TXN123456"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Ghi chú nội bộ
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          rows={3}
          placeholder="Ghi chú về giao dịch..."
        />
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-6 py-2.5 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-colors duration-200 disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? "Đang ghi nhận..." : "Ghi nhận thanh toán"}
        </button>
      </div>
    </form>
  );
}

function EditInvoiceForm({ invoice, onSaved, onCancel }: any) {
  const [studentId, setStudentId] = useState(invoice.student_id || "");
  const [classCode, setClassCode] = useState(invoice.class_code || "");
  const [courseId, setCourseId] = useState(invoice.course_id || "");
  const [totalAmount, setTotalAmount] = useState(
    Number(invoice.total_amount || 0)
  );
  const [dueDate, setDueDate] = useState(invoice.due_date || "");
  const [notes, setNotes] = useState(invoice.notes || "");
  const [saving, setSaving] = useState(false);

  const save = async (e: any) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Partial<InvoiceCreatePayload> = {
        student_id: studentId || null,
        class_code: classCode || null,
        course_id: courseId || null,
        total_amount: totalAmount,
        due_date: dueDate || null,
        notes: notes || null,
      };
      await onSaved(payload);
    } catch (err) {
      console.error(err);
      alert("Lưu thất bại");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Student ID
        </label>
        <input
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Mã lớp
        </label>
        <input
          value={classCode}
          onChange={(e) => setClassCode(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          ID khóa học
        </label>
        <input
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Tổng tiền (VND)
        </label>
        <input
          type="number"
          value={totalAmount}
          onChange={(e) => setTotalAmount(Number(e.target.value))}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm text-lg font-semibold"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Ngày đáo hạn
        </label>
        <input
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
        />
      </div>
      <div>
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Ghi chú
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full border border-gray-200 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
          rows={3}
        />
      </div>
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-6 py-2.5 border border-gray-200 rounded-xl font-semibold hover:bg-gray-50 transition-colors duration-200 disabled:opacity-50"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-semibold hover:shadow-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? "Đang lưu..." : "Lưu thay đổi"}
        </button>
      </div>
    </form>
  );
}

// Use a function declaration (hoisted) to avoid 'not defined' issues at runtime
function InvoiceCard({
  invoice,
  onView,
  onPay,
  onDelete,
  onEdit,
}: {
  invoice: Invoice;
  onView: () => void;
  onPay: () => void;
  onDelete: (id: string) => void;
  onEdit: () => void;
}) {
  const dueAmount =
    Number(invoice.total_amount || 0) - Number(invoice.paid_amount || 0);
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col hover:shadow-lg hover:border-blue-300 transition-all duration-300">
      <div className="p-5 flex-grow">
        <div className="flex justify-between items-start">
          <div>
            <p className="font-bold text-lg text-gray-800">
              {invoice.invoice_number}
            </p>
            <p className="text-sm text-gray-600">
              {invoice.student_name || invoice.student_id}
            </p>
          </div>
          <InvoiceStatusBadge status={invoice.status} />
        </div>
        <div className="mt-4 border-t pt-4 flex justify-between items-end">
          <div>
            <p className="text-xs text-gray-500">Còn lại</p>
            <p className="text-2xl font-bold text-red-600">
              {formatCurrency(dueAmount)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500">Tổng cộng</p>
            <p className="text-md font-semibold">
              {formatCurrency(Number(invoice.total_amount || 0))}
            </p>
          </div>
        </div>
      </div>
      <div className="bg-gray-50/70 p-3 flex items-center justify-between border-t">
        <p className="text-xs text-gray-500">
          Hết hạn:{" "}
          {invoice.due_date
            ? new Date(invoice.due_date).toLocaleDateString("vi-VN")
            : "N/A"}
        </p>
        <div className="flex items-center gap-1">
          <button
            onClick={onView}
            title="Xem chi tiết"
            className="p-2 rounded-md hover:bg-blue-100 text-blue-600"
          >
            <Eye size={16} />
          </button>
          <button
            onClick={onPay}
            title="Ghi nhận thanh toán"
            disabled={invoice.status === "PAID"}
            className="p-2 rounded-md hover:bg-green-100 text-green-600 disabled:opacity-40"
          >
            <DollarSign size={16} />
          </button>
          <button
            onClick={onEdit}
            title="Chỉnh sửa"
            className="p-2 rounded-md hover:bg-yellow-100 text-yellow-600"
          >
            <Edit size={16} />
          </button>
          <button
            onClick={() => onDelete(invoice.id)}
            title="Xóa"
            className="p-2 rounded-md hover:bg-red-100 text-red-600"
          >
            <Trash size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------- Main Component ----------------
const FinanceInvoicesPage: React.FC<Props> = ({
  currentUser,
  students,
  courses,
  classes,
}) => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<InvoiceStatus | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modal, setModal] = useState<string | null>(null);
  const [selectedInvoice, setSelectedInvoice] = useState<any | null>(null); // may hold full details
  const [actionLoading, setActionLoading] = useState(false);
  const [backendOk, setBackendOk] = useState<boolean | null>(null);

  // Fetch function that always uses current state
  const fetchInvoices = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: any = { page, limit };
      if (q) params.q = q;
      if (status) params.status = status;
      const res = await financeService.fetchInvoices(params);
      setInvoices(res.rows || []);
      setTotal(res.total || 0);
    } catch (err: any) {
      console.error("loadInvoices", err);
      setError(
        err?.message || err?.response?.data?.message || "Lỗi khi tải hóa đơn"
      );
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  // initial health-check + load
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const health = await financeService.healthCheck?.();
        if (!mounted) return;
        if (health && health.ok === false) {
          setBackendOk(false);
          setError("Không thể kết nối backend: " + (health.message || ""));
          setLoading(false);
          return;
        }
      } catch (e) {
        // ignore and proceed; fetchInvoices will surface error
      }
      if (mounted) fetchInvoices();
    })();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // load when page or limit changes immediately
  useEffect(() => {
    fetchInvoices();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, limit]);

  // debounce when q or status changes: reset to page 1 then fetch
  useEffect(() => {
    const timer = setTimeout(() => {
      // if already on first page, fetch; otherwise set page to 1 which triggers fetch via other effect
      if (page === 1) {
        fetchInvoices();
      } else {
        setPage(1);
      }
    }, 450);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, status]);

  // when user opens "view" modal, load invoice details (payments) from backend
  useEffect(() => {
    let cancelled = false;
    if (modal === "view" && selectedInvoice && selectedInvoice.id) {
      (async () => {
        try {
          const details = await financeService.getInvoiceDetails(
            selectedInvoice.id
          );
          // details may be { invoice, payments } or an invoice with nested payments - normalize:
          if ((details as any).invoice) {
            if (!cancelled) setSelectedInvoice((details as any).invoice);
          } else {
            if (!cancelled) setSelectedInvoice(details as any);
          }
        } catch (err) {
          console.warn("Failed to load invoice details", err);
        }
      })();
    }
    return () => {
      cancelled = true;
    };
  }, [modal, selectedInvoice]);

  const refreshAndClose = (alertMsg: string) => {
    setModal(null);
    setSelectedInvoice(null);
    fetchInvoices();
    alert(alertMsg);
  };

  const handleCreate = async (
    payload: InvoiceCreatePayload & { voucher_code?: string }
  ) => {
    setActionLoading(true);
    try {
      // financeService.createInvoice may have strict typing; cast to any
      await financeService.createInvoice(payload as any);
      refreshAndClose("Tạo hóa đơn thành công!");
    } catch (err: any) {
      alert(err?.message || err?.response?.data?.message || "Tạo thất bại");
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (
      window.confirm(
        "Bạn có chắc muốn xóa vĩnh viễn hóa đơn này? Thao tác này không thể hoàn tác."
      )
    ) {
      setActionLoading(true);
      try {
        await financeService.deleteInvoice(id);
        fetchInvoices();
        alert("Đã xóa hóa đơn.");
      } catch (err: any) {
        alert(err?.message || err?.response?.data?.message || "Xóa thất bại");
        console.error(err);
      } finally {
        setActionLoading(false);
      }
    }
  };

  const handleCreatePayment = async (payload: PaymentCreatePayload) => {
    setActionLoading(true);
    try {
      await financeService.createPayment(payload);
      refreshAndClose("Ghi nhận thanh toán thành công!");
    } catch (err: any) {
      alert(
        err?.message ||
          err?.response?.data?.message ||
          "Ghi nhận thanh toán thất bại"
      );
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdate = async (
    id: string,
    payload: Partial<InvoiceCreatePayload>
  ) => {
    setActionLoading(true);
    try {
      await financeService.updateInvoice(id, payload);
      setModal(null);
      fetchInvoices();
      alert("Cập nhật thành công");
    } catch (err) {
      console.error(err);
      alert("Cập nhật thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  // apply voucher to existing invoice (called from InvoiceDetailView)
  const handleApplyVoucherToInvoice = async (
    invoiceId: string,
    code: string
  ) => {
    setActionLoading(true);
    try {
      if ((financeService as any).applyVoucherToInvoice) {
        await (financeService as any).applyVoucherToInvoice(invoiceId, code);
      } else {
        // fallback direct fetch
        const token = getAuthToken();
        const resp = await fetch(
          `/api/finance/invoices/${invoiceId}/apply-voucher`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({ code }),
          }
        );
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data?.message || "Áp voucher thất bại");
        }
      }
      // refresh invoice detail view and list
      try {
        const det = await financeService.getInvoiceDetails(invoiceId);
        if ((det as any).invoice) {
          setSelectedInvoice((det as any).invoice);
        } else {
          setSelectedInvoice(det as any);
        }
      } catch (e) {
        // ignore
      }
      fetchInvoices();
      alert("Áp voucher thành công");
    } catch (err: any) {
      console.error("applyVoucher", err);
      alert(err?.message || "Áp voucher thất bại");
    } finally {
      setActionLoading(false);
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const pageButtons = useMemo(() => {
    const pages: number[] = [];
    const maxButtons = 7;
    let start = Math.max(1, page - 3);
    let end = Math.min(totalPages, start + maxButtons - 1);
    if (end - start < maxButtons - 1) {
      start = Math.max(1, end - maxButtons + 1);
    }
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  }, [page, totalPages]);

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      setPage(1);
      fetchInvoices();
    }
  };

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen space-y-6">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-3">
            <Receipt size={28} className="text-blue-600" /> Hóa đơn & Thu phí
          </h1>
          <p className="text-gray-500 mt-1">
            Quản lý hóa đơn, ghi nhận thanh toán và theo dõi công nợ.
          </p>
        </div>
        <button
          onClick={() => setModal("create")}
          className="mt-4 md:mt-0 flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 shadow hover:shadow-lg transition-all"
        >
          <PlusCircle size={18} /> Tạo Hóa đơn mới
        </button>
      </div>

      <div className="bg-white p-4 rounded-xl shadow-sm border flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-grow w-full">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            size={20}
          />
          <input
            value={q}
            onKeyDown={onSearchKey}
            onChange={(e) => {
              setQ(e.target.value);
            }}
            placeholder="Tìm theo mã HĐ, tên hoặc mã HV..."
            className="w-full text-base py-2.5 pl-12 pr-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as any);
          }}
          className="text-base w-full md:w-56 py-2.5 px-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="UNPAID">Chưa thanh toán</option>
          <option value="PARTIAL">Thanh toán một phần</option>
          <option value="PAID">Đã thanh toán</option>
          <option value="OVERDUE">Quá hạn</option>
        </select>

        <div className="hidden md:flex items-center gap-2 ml-2">
          <label className="text-sm text-gray-500">Hiển thị</label>
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="border rounded px-2 py-1"
          >
            <option value={9}>9 / trang</option>
            <option value={12}>12 / trang</option>
            <option value={18}>18 / trang</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="text-center p-16">
          <Loader2 className="animate-spin mx-auto text-blue-600" size={32} />
        </div>
      ) : error ? (
        <div className="text-center p-16 bg-red-50 text-red-600 rounded-lg border border-red-200">
          {error}
        </div>
      ) : invoices.length === 0 ? (
        <div className="text-center p-16 bg-white rounded-lg border">
          <Receipt className="mx-auto text-gray-300" size={48} />
          <p className="mt-4 font-semibold text-gray-700">
            Không tìm thấy hóa đơn nào
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Hãy thử tạo một hóa đơn mới hoặc thay đổi bộ lọc.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {invoices.map((inv) => (
              <InvoiceCard
                key={inv.id}
                invoice={inv}
                onView={() => {
                  setSelectedInvoice(inv);
                  setModal("view");
                }}
                onPay={() => {
                  setSelectedInvoice(inv);
                  setModal("pay");
                }}
                onDelete={handleDelete}
                onEdit={() => {
                  setSelectedInvoice(inv);
                  setModal("edit");
                }}
              />
            ))}
          </div>

          {/* Pagination */}
          <div className="mt-6 bg-white px-4 py-3 rounded-lg border shadow-sm flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="text-sm text-gray-600">
              Hiển thị {invoices.length} trên tổng số {total} hóa đơn
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (page > 1) setPage(1);
                }}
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

              {pageButtons[0] > 1 && <span className="px-2">...</span>}

              {pageButtons.map((pn) => (
                <button
                  key={pn}
                  onClick={() => setPage(pn)}
                  className={`px-3 py-1 border rounded ${
                    pn === page ? "bg-blue-600 text-white" : ""
                  }`}
                >
                  {pn}
                </button>
              ))}

              {pageButtons[pageButtons.length - 1] < totalPages && (
                <span className="px-2">...</span>
              )}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1 border rounded disabled:opacity-50"
              >
                Sau
              </button>
              <button
                onClick={() => {
                  if (page < totalPages) setPage(totalPages);
                }}
                disabled={page >= totalPages}
                className="px-2 py-1 border rounded disabled:opacity-50"
              >
                »
              </button>
            </div>
          </div>
        </>
      )}

      {modal === "create" && (
        <Modal title="Tạo hóa đơn mới" onClose={() => setModal(null)}>
          <CreateInvoiceForm
            students={students}
            classes={classes}
            courses={courses}
            onCreate={handleCreate}
            onCancel={() => setModal(null)}
            currentUser={currentUser}
          />
        </Modal>
      )}
      {modal === "view" && selectedInvoice && (
        <Modal
          title={`Chi tiết Hóa đơn ${selectedInvoice.invoice_number}`}
          onClose={() => setModal(null)}
          size="large"
        >
          <InvoiceDetailView
            data={selectedInvoice}
            onAddPayment={() => setModal("pay")}
            onApplyVoucher={handleApplyVoucherToInvoice}
          />
        </Modal>
      )}
      {modal === "pay" && selectedInvoice && (
        <Modal
          title={`Ghi nhận thanh toán cho ${selectedInvoice.invoice_number}`}
          onClose={() => setModal(null)}
        >
          <PaymentForm
            invoice={selectedInvoice}
            onSubmit={handleCreatePayment}
            onCancel={() => setModal(null)}
            currentUser={currentUser}
          />
        </Modal>
      )}
      {modal === "edit" && selectedInvoice && (
        <Modal
          title={`Sửa hóa đơn ${
            selectedInvoice.invoice_number || selectedInvoice.id
          }`}
          onClose={() => setModal(null)}
        >
          <EditInvoiceForm
            invoice={selectedInvoice}
            onCancel={() => setModal(null)}
            onSaved={async (payload: any) => {
              try {
                setActionLoading(true);
                await financeService.updateInvoice(selectedInvoice.id, payload);
                setModal(null);
                fetchInvoices();
                alert("Cập nhật thành công");
              } catch (e) {
                console.error(e);
                alert("Cập nhật thất bại");
              } finally {
                setActionLoading(false);
              }
            }}
          />
        </Modal>
      )}
    </div>
  );
};

export default FinanceInvoicesPage;
