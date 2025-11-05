// src/components/modals/InvoiceDetailModal.tsx
import React, { useState, useEffect } from "react";
import { Modal } from "../common/Modal";
import financeService from "../../services/financeService"; // ✅ FIX: Import financeService
import { Invoice, Payment, User } from "../../types";
import {
  Loader2,
  FileText,
  UserCircle,
  Calendar,
  Banknote,
  Hash,
  Wallet,
  CircleDollarSign,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface InvoiceDetail extends Invoice {
  payments: Payment[];
}

interface Props {
  invoiceId: string;
  onClose: () => void;
  currentUser: User | null;
  onAddPayment?: () => void; // ✅ MỚI: Callback để mở payment modal
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    value
  );

const InfoRow = ({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
}) => (
  <div>
    <p className="text-xs font-semibold text-gray-500 flex items-center gap-2">
      <Icon size={14} /> {label}
    </p>
    <p className="text-md font-medium text-gray-800 ml-6">{value}</p>
  </div>
);

const InvoiceDetailModal: React.FC<Props> = ({
  invoiceId,
  onClose,
  currentUser,
  onAddPayment,
}) => {
  const [invoice, setInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchDetails = async () => {
      if (!invoiceId) return;
      try {
        setLoading(true);
        setError(null);
        const data = await financeService.getInvoiceDetails(invoiceId); // ✅ FIX: Dùng financeService
        setInvoice(data);
      } catch (err) {
        setError("Không thể tải dữ liệu hóa đơn.");
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [invoiceId]);

  const amountDue = invoice ? invoice.total_amount - invoice.paid_amount : 0;

  if (!invoice) return null;

  return (
    <Modal title="Chi tiết Hóa đơn" onClose={onClose} size="large">
      {loading ? (
        <div className="p-16 text-center">
          <Loader2 className="animate-spin mx-auto text-blue-600" size={32} />
        </div>
      ) : error ? (
        <div className="p-16 text-center text-red-600">{error}</div>
      ) : (
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-start pb-4 border-b">
            <div>
              <p className="text-sm text-gray-500">Hóa đơn</p>
              <h2 className="text-2xl font-bold text-gray-800">
                {invoice.invoice_number}
              </h2>
            </div>
            <div
              className={`text-sm font-bold py-1 px-3 rounded-full flex items-center gap-1 ${
                invoice.status === "PAID"
                  ? "bg-green-100 text-green-700"
                  : invoice.status === "OVERDUE"
                  ? "bg-red-100 text-red-700"
                  : "bg-yellow-100 text-yellow-700"
              }`}
            >
              {invoice.status === "PAID" ? (
                <CheckCircle2 size={14} />
              ) : (
                <AlertCircle size={14} />
              )}
              {invoice.status}
            </div>
          </div>

          {/* Details Grid */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-6 py-6">
            <InfoRow
              icon={UserCircle}
              label="Học viên"
              value={invoice.student_name || invoice.student_id || "N/A"}
            />
            <InfoRow
              icon={FileText}
              label="Lớp học"
              value={invoice.class_code || "N/A"}
            />
            <InfoRow icon={Hash} label="Mã Hóa đơn" value={invoice.id} />
            <InfoRow
              icon={Calendar}
              label="Ngày phát hành"
              value={new Date(invoice.issued_date).toLocaleDateString(
                "vi-VN"
              )}
            />
            <InfoRow
              icon={Calendar}
              label="Ngày hết hạn"
              value={
                invoice.due_date
                  ? new Date(invoice.due_date).toLocaleDateString("vi-VN")
                  : "N/A"
              }
            />
            {invoice.notes && (
              <InfoRow
                icon={FileText}
                label="Ghi chú"
                value={invoice.notes}
              />
            )}
          </div>

          {/* Financial Summary */}
          <div className="bg-gray-50 p-4 rounded-lg grid grid-cols-3 gap-4 mb-6">
            <div className="text-center">
              <p className="text-sm font-medium text-gray-500">Tổng cộng</p>
              <p className="text-xl font-bold text-gray-800">
                {formatCurrency(invoice.total_amount)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-500">
                Đã thanh toán
              </p>
              <p className="text-xl font-bold text-green-600">
                {formatCurrency(invoice.paid_amount)}
              </p>
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-gray-500">Còn lại</p>
              <p className="text-xl font-bold text-red-600">
                {formatCurrency(amountDue)}
              </p>
            </div>
          </div>

          {/* Payments History */}
          <div>
            <h4 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <Wallet size={16} /> Lịch sử Thanh toán
            </h4>
            <div className="border rounded-lg max-h-48 overflow-y-auto">
              {invoice.payments && invoice.payments.length > 0 ? (
                <ul className="divide-y">
                  {invoice.payments.map((p) => (
                    <li
                      key={p.id}
                      className="p-3 flex justify-between items-center"
                    >
                      <div>
                        <p className="font-medium text-gray-700">
                          Thanh toán {formatCurrency(p.amount)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(p.paid_at).toLocaleString("vi-VN")} -{" "}
                          {p.method} {p.reference ? `(${p.reference})` : ""}
                        </p>
                        {p.note && <p className="text-xs text-gray-400 mt-1">{p.note}</p>}
                      </div>
                      <CheckCircle2 size={18} className="text-green-500" />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="p-4 text-center text-sm text-gray-500">
                  Chưa có thanh toán nào được ghi nhận.
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-6 border-t mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
            >
              Đóng
            </button>
            {onAddPayment && amountDue > 0 && (
              <button
                type="button"
                onClick={onAddPayment}
                className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                <CircleDollarSign size={16} /> Ghi nhận Thanh toán
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
};

export default InvoiceDetailModal;