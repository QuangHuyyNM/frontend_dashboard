// src/components/modals/ExpenseModal.tsx
import React, { useState, useEffect } from "react";
import Modal from "../common/Modal";
import { Expense } from "../../services/expenseService";

interface ExpenseModalProps {
  open: boolean;
  expense?: Expense | null;
  onClose: () => void;
  onSubmit: (payload: any) => Promise<any>;
}

const categories = ["Rent", "Utilities", "Supplies", "Maintenance", "Other"]; // Sample categories

const ExpenseModal: React.FC<ExpenseModalProps> = ({
  open,
  expense,
  onClose,
  onSubmit,
}) => {
  const [category, setCategory] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [occurredAt, setOccurredAt] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (expense) {
      setCategory(expense.category || "");
      setDescription(expense.description || "");
      setAmount(expense.amount || 0);
      setOccurredAt(expense.occurred_at || "");
    } else {
      setCategory(categories[0]);
      setDescription("");
      setAmount(0);
      setOccurredAt(new Date().toISOString().slice(0, 10));
    }
    setSubmitting(false);
  }, [expense, open]);

  if (!open) return null;

  const handleSubmit = async () => {
    if (!category || amount <= 0 || !occurredAt) {
      alert("Vui lòng điền đầy đủ thông tin");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        category,
        description: description || null,
        amount,
        occurred_at: occurredAt,
      });
      onClose();
    } catch (err) {
      setSubmitting(false);
      throw err;
    }
  };

  return (
    <Modal
      title={expense ? `Sửa chi phí - ${expense.id}` : "Thêm chi phí mới"}
      onClose={onClose}
    >
      <div className="space-y-4">
        <div>
          <label className="text-xs text-gray-500">Phân loại</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full mt-1 p-2 border rounded-lg"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-gray-500">Mô tả</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full mt-1 p-2 border rounded-lg"
          />
        </div>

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
        </div>

        <div>
          <label className="text-xs text-gray-500">Ngày phát sinh</label>
          <input
            type="date"
            value={occurredAt}
            onChange={(e) => setOccurredAt(e.target.value)}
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
            {submitting ? "Đang xử lý..." : expense ? "Cập nhật" : "Thêm mới"}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ExpenseModal;