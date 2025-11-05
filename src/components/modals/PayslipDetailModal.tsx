// src/components/modals/PayslipDetailModal.tsx
import React from "react";
import { format } from "date-fns";
import { format as formatDateFn } from "date-fns";

type Payment = {
  id: string | number;
  amount?: number | string;
  method?: string;
  reference?: string | null;
  note?: string | null;
  created_at?: string | Date;
  paid_at?: string | Date;
  created_by?: string | null;
  paid_by?: string | null;
};

type Payslip = {
  id: string;
  employee_id?: string;
  employee_name?: string;
  employee_role?: string;
  month?: number;
  year?: number;
  teaching_sessions?: number;
  teaching_hours?: number;
  hourly_rate?: number;
  total_pay?: number;
  paid_amount?: number;
  status?: string;
  created_at?: string | Date;
};

interface Props {
  open: boolean;
  payslip: Payslip | null;
  payments?: Payment[];
  currentUser?: any | null;
  onClose: () => void;
  onDownloadPdf?: (p: Payslip) => void;
  onRecalc?: (p: Payslip) => void;
  onOpenPayment?: (p: Payslip) => void;
  onDelete?: (p: Payslip) => void;
}

const formatCurrency = (amount?: number | string) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    Number(amount || 0)
  );

const safeToFixed = (v: any, digits = 1) => {
  const n = Number(v || 0);
  return n.toFixed(digits);
};

const PayslipDetailModal: React.FC<Props> = ({
  open,
  payslip,
  payments,
  currentUser,
  onClose,
  onDownloadPdf,
  onRecalc,
  onOpenPayment,
  onDelete,
}) => {
  if (!open || !payslip) return null;

  const month = payslip.month ? String(payslip.month).padStart(2, "0") : "--";
  const year = payslip.year || "--";

  const canRunPayroll = Boolean(
    currentUser &&
      currentUser.permissions &&
      currentUser.permissions.indexOf("RUN_PAYROLL") >= 0
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-xl p-6 z-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold">
              {payslip.employee_name} • {payslip.employee_id}
            </h3>
            <div className="text-sm text-gray-500">
              {payslip.employee_role} — Tháng {month}/{year}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-500">Trạng thái</div>
            <div className="text-lg font-semibold">{payslip.status}</div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-xs text-gray-500">Số buổi</div>
            <div className="text-lg font-bold">
              {Number(payslip.teaching_sessions || 0)}
            </div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-xs text-gray-500">Tổng giờ</div>
            <div className="text-lg font-bold">
              {safeToFixed(payslip.teaching_hours, 1)} giờ
            </div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-xs text-gray-500">Lương/giờ</div>
            <div className="text-lg font-bold">
              {formatCurrency(payslip.hourly_rate)}
            </div>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-xs text-gray-500">Tổng phải trả</div>
            <div className="text-lg font-bold text-emerald-700">
              {formatCurrency(payslip.total_pay)}
            </div>
            <div className="text-sm text-gray-500 mt-1">
              Đã thanh toán: {formatCurrency(payslip.paid_amount)}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <h4 className="font-semibold">Lịch sử thanh toán</h4>
          <div className="mt-3 space-y-3">
            {payments && payments.length > 0 ? (
              payments.map((pay) => {
                const when = pay.created_at || pay.paid_at || "";
                let niceWhen = "";
                try {
                  niceWhen = when ? formatDateFn(new Date(when), "Pp") : "";
                } catch (e) {
                  niceWhen = String(when || "");
                }
                return (
                  <div
                    key={String(pay.id)}
                    className="flex items-center justify-between bg-white border rounded-lg p-3"
                  >
                    <div>
                      <div className="text-sm font-medium">
                        {pay.method || "—"} — {formatCurrency(pay.amount)}
                      </div>
                      <div className="text-xs text-gray-500">
                        Ref: {pay.reference || "—"} — {niceWhen}
                      </div>
                      {pay.note && (
                        <div className="text-xs text-gray-600 mt-1">
                          {pay.note}
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-gray-400">
                      By {pay.created_by || pay.paid_by || "SYSTEM"}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-sm text-gray-500">Chưa có thanh toán.</div>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white border rounded-md"
          >
            Đóng
          </button>
          {canRunPayroll && (
            <>
              <button
                onClick={() => onRecalc && onRecalc(payslip)}
                className="px-4 py-2 bg-white border rounded-md"
              >
                Tính lại
              </button>
              <button
                onClick={() => onOpenPayment && onOpenPayment(payslip)}
                className="px-4 py-2 bg-emerald-600 text-white rounded-md"
              >
                Thanh toán
              </button>
            </>
          )}
          <button
            onClick={() => onDownloadPdf && onDownloadPdf(payslip)}
            className="px-4 py-2 bg-white border rounded-md"
          >
            Tải PDF
          </button>
          {canRunPayroll && (
            <button
              onClick={() => onDelete && onDelete(payslip)}
              className="px-4 py-2 bg-white border rounded-md text-red-600"
            >
              Xóa
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default PayslipDetailModal;
