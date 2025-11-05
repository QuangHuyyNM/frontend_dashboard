// src/components/modals/PaymentModal.tsx
import React, { useState, useEffect } from "react";
import Modal from "../common/Modal"; // adjust path if your Modal is in different folder
import { XCircle } from "lucide-react";

type PaymentPayload = {
  amount: number;
  method: string;
  reference?: string | null;
  note?: string | null;
};

interface PaymentModalProps {
  open: boolean;
  payslip?: any | null;
  onClose: () => void;
  onSubmit: (payload: PaymentPayload) => Promise<any>;
}

const methods = ["BANK", "CASH", "OTHER"];

const PaymentModal: React.FC<PaymentModalProps> = ({
  open,
  payslip,
  onClose,
  onSubmit,
}) => {
  const [amount, setAmount] = useState<number>(0);
  const [method, setMethod] = useState<string>(methods[0]);
  const [reference, setReference] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (payslip) {
      // default amount = remaining amount if exists
      const rem =
        Number(payslip.total_pay || 0) - Number(payslip.paid_amount || 0);
      setAmount(rem > 0 ? +rem.toFixed(2) : 0);
    } else {
      setAmount(0);
    }
    setMethod(methods[0]);
    setReference("");
    setNote("");
    setSubmitting(false);
  }, [payslip, open]);

  if (!open) return null;

  const handleSubmit = async () => {
    if (!payslip) return;
    if (!amount || amount <= 0) {
      alert("Số tiền phải lớn hơn 0");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        amount,
        method,
        reference: reference || null,
        note: note || null,
      });
      onClose();
    } catch (err) {
      // let caller handle toast; we just stop spinner
      setSubmitting(false);
      throw err;
    }
  };

  return (
    <Modal
      title={`Thanh toán — ${payslip?.employee_name || ""}`}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="text-sm text-gray-500">Nhân viên</div>
        <div className="font-semibold text-lg">
          {payslip?.employee_name} • {payslip?.employee_id}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500">Số tiền</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value || 0))}
              className="w-full mt-1 p-2 border rounded-lg"
            />
            <div className="text-xs text-gray-400 mt-1">
              Tổng: {(payslip?.total_pay ?? 0).toLocaleString("vi-VN")} — Đã
              trả: {(payslip?.paid_amount ?? 0).toLocaleString("vi-VN")}
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-500">Phương thức</label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="w-full mt-1 p-2 border rounded-lg"
            >
              {methods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs text-gray-500">Tham chiếu</label>
          <input
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="w-full mt-1 p-2 border rounded-lg"
          />
        </div>

        <div>
          <label className="text-xs text-gray-500">Ghi chú</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            className="w-full mt-1 p-2 border rounded-lg"
          />
        </div>

        <div className="flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white border rounded-md"
          >
            Hủy
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-2 bg-emerald-600 text-white rounded-md"
          >
            {submitting ? "Đang xử lý..." : "Ghi nhận thanh toán"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default PaymentModal;
