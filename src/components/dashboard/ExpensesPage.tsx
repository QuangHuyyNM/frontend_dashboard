// src/components/dashboard/ExpensesPage.tsx
import React, { useMemo, useState, useEffect } from "react";
import {
  Landmark,
  PlusCircle,
  Loader2,
  Calculator,
  FileText,
  DownloadCloud,
  Users,
} from "lucide-react";
import { Section } from "../common/Section";
import { User } from "../../types";
import { hasPermissions } from "../../utils/rbac";
import expenseService from "../../services/expenseService";
import ExpenseModal from "../modals/ExpenseModal";
import toast, { Toaster } from "react-hot-toast";

interface ExpensesPageProps {
  currentUser: User | null;
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(
    amount || 0
  );

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString("vi-VN");

const SmallBadge: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="px-3 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
    {children}
  </span>
);

export const ExpensesPage: React.FC<ExpensesPageProps> = ({ currentUser }) => {
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().slice(0, 7)
  );
  const [isLoading, setIsLoading] = useState(false);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [activeExpense, setActiveExpense] = useState<any | null>(null);

  const load = async (month?: number, year?: number) => {
    setIsLoading(true);
    try {
      const params: any = {};
      if (month) params.month = month;
      if (year) params.year = year;
      const res = await expenseService.fetchExpenses(params);
      setExpenses(res);
    } catch (err: any) {
      console.error(err);
      toast.error("Lỗi khi tải chi phí: " + (err?.message || err));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const [y, m] = selectedDate.split("-").map(Number);
    load(m, y);
  }, [selectedDate]);

  const summary = useMemo(() => {
    const totalExpenses = expenses.length;
    const totalAmount = expenses.reduce((s, e) => s + Number(e.amount || 0), 0);
    const avgAmount = expenses.length ? totalAmount / expenses.length : 0;
    return { totalExpenses, totalAmount, avgAmount };
  }, [expenses]);

  const filtered = useMemo(() => {
    const q = (search || "").toLowerCase().trim();
    if (!q) return expenses;
    return expenses.filter((e: any) => {
      return (
        (e.category || "").toLowerCase().includes(q) ||
        (e.description || "").toLowerCase().includes(q)
      );
    });
  }, [expenses, search]);

  const openModal = (exp?: any) => {
    setActiveExpense(exp || null);
    setModalOpen(true);
  };

  const handleSubmit = async (payload: any) => {
    const id = toast.loading(activeExpense ? "Cập nhật..." : "Thêm...");
    try {
      let updated;
      if (activeExpense) {
        updated = await expenseService.updateExpense(activeExpense.id, payload);
      } else {
        updated = await expenseService.addExpense(payload);
      }
      toast.dismiss(id);
      toast.success(activeExpense ? "Đã cập nhật" : "Đã thêm chi phí");
      const [year, month] = selectedDate.split("-").map(Number);
      await load(month, year);
      setModalOpen(false);
      setActiveExpense(null);
      // NEW: Dispatch event to notify other components (e.g., RTEDashboard reload expenses for overview)
      window.dispatchEvent(new CustomEvent("expenses:updated"));
    } catch (err: any) {
      toast.dismiss(id);
      toast.error("Lỗi: " + (err?.message || err));
      throw err;
    }
  };

  const handleDelete = async (exp: any) => {
    if (!hasPermissions(currentUser, ["MANAGE_EXPENSES"])) {
      toast.error("Bạn không có quyền xóa");
      return;
    }
    if (!confirm(`Xóa chi phí "${exp.category}"?`)) return;
    const id = toast.loading("Đang xóa...");
    try {
      await expenseService.deleteExpense(exp.id);
      toast.dismiss(id);
      toast.success("Đã xóa");
      const [year, month] = selectedDate.split("-").map(Number);
      await load(month, year);
      // NEW: Dispatch event
      window.dispatchEvent(new CustomEvent("expenses:updated"));
    } catch (err: any) {
      toast.dismiss(id);
      toast.error("Lỗi khi xóa: " + (err?.message || err));
    }
  };

  const exportCSV = () => {
    const headers = [
      "ID",
      "Category",
      "Description",
      "Amount",
      "Occurred At",
      "Created By",
    ];
    const rows = filtered.map((e: any) => [
      e.id,
      e.category,
      e.description || "",
      e.amount,
      e.occurred_at,
      e.created_by || "",
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `expenses_${selectedDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Section title="Chi phí vận hành" icon={Landmark}>
      <Toaster position="top-right" />
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4 w-full lg:w-auto">
          <div className="flex items-center gap-3 bg-gradient-to-r from-white to-gray-50 p-4 rounded-2xl border border-gray-100 shadow-sm">
            <div className="p-3 rounded-lg bg-red-50 text-red-600">
              <FileText size={20} />
            </div>
            <div>
              <div className="text-xs text-gray-500">Tổng chi phí</div>
              <div className="text-lg font-bold text-gray-900">
                {formatCurrency(summary.totalAmount)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-gradient-to-r from-white to-gray-50 p-4 rounded-2xl border border-gray-100 shadow-sm">
            <div className="p-3 rounded-lg bg-blue-50 text-blue-600">
              <Calculator size={20} />
            </div>
            <div>
              <div className="text-xs text-gray-500">Chi phí trung bình</div>
              <div className="text-lg font-bold text-gray-900">
                {formatCurrency(summary.avgAmount)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-gradient-to-r from-white to-gray-50 p-4 rounded-2xl border border-gray-100 shadow-sm">
            <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
              <Users size={20} />
            </div>
            <div>
              <div className="text-xs text-gray-500">Số khoản chi</div>
              <div className="text-lg font-bold text-gray-900">
                {summary.totalExpenses}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full lg:w-auto">
          <input
            type="month"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="p-2 border border-gray-200 rounded-lg shadow-sm"
          />

          <div className="relative flex-1 hidden md:block">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm loại / mô tả"
              className="w-full pl-4 pr-3 py-2 border border-gray-200 rounded-lg shadow-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            {hasPermissions(currentUser, ["MANAGE_EXPENSES"]) && (
              <button
                onClick={() => openModal()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-xl shadow-md hover:scale-[1.02] transform transition"
              >
                <PlusCircle size={16} />
                <span className="font-semibold">Thêm chi phí</span>
              </button>
            )}

            <button
              onClick={exportCSV}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl shadow-sm hover:bg-gray-50"
            >
              <DownloadCloud size={16} />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b bg-white flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Danh sách chi phí • {filtered.length} bản ghi
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full table-auto text-sm text-left text-gray-700">
            <thead className="bg-gray-50 text-xs text-gray-600 uppercase">
              <tr>
                <th className="px-6 py-3">Loại</th>
                <th className="px-6 py-3">Mô tả</th>
                <th className="px-6 py-3 text-right">Số tiền</th>
                <th className="px-6 py-3 text-center">Ngày phát sinh</th>
                <th className="px-6 py-3 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-500">
                    Đang tải...
                  </td>
                </tr>
              ) : filtered.length > 0 ? (
                filtered.map((e) => (
                  <tr key={e.id} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-4 font-medium text-gray-900">
                      {e.category}
                    </td>
                    <td className="px-6 py-4">{e.description || "—"}</td>
                    <td className="px-6 py-4 text-right font-mono text-red-700">
                      {formatCurrency(e.amount)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {formatDate(e.occurred_at)}
                    </td>
                    <td className="px-6 py-4 text-center space-x-2">
                      {hasPermissions(currentUser, ["MANAGE_EXPENSES"]) && (
                        <>
                          <button
                            onClick={() => openModal(e)}
                            className="px-3 py-1 bg-white border rounded-md text-sm"
                          >
                            Sửa
                          </button>
                          <button
                            onClick={() => handleDelete(e)}
                            className="px-3 py-1 bg-white border rounded-md text-sm text-red-600"
                          >
                            Xóa
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-gray-500">
                    <div className="flex flex-col items-center gap-2">
                      <Landmark size={36} className="text-gray-300" />
                      <div className="font-semibold text-lg">
                        Chưa có chi phí.
                      </div>
                      <div className="text-sm">
                        Nhấn "Thêm chi phí" để tạo mới.
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ExpenseModal
        open={modalOpen}
        expense={activeExpense}
        onClose={() => {
          setModalOpen(false);
          setActiveExpense(null);
        }}
        onSubmit={handleSubmit}
      />
    </Section>
  );
};

export default ExpensesPage;
