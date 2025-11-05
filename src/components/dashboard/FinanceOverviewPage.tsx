// src/components/dashboard/FinanceOverviewPage.tsx
import React, { useState, useMemo } from "react";
import {
  Banknote,
  TrendingUp,
  TrendingDown,
  CircleDollarSign,
  AlertCircle,
  Landmark, // NEW: Icon cho operational expenses
} from "lucide-react";
import { User, Invoice, Payment, Expense, Payslip } from "../../types";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

// Props từ parent (RTEDashboard)
interface FinanceOverviewPageProps {
  currentUser: User | null;
  invoices: Invoice[];
  payments: Payment[];
  expenses: Expense[];
  payslips: Payslip[];
  onViewInvoice: (invoiceId: string) => void;
}

const COLORS = [
  "#10B981",
  "#3B82F6",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#6366F1",
  "#94A3B8",
];

// Thẻ KPI nhỏ (giữ đơn giản, dễ thay đổi)
const StatCard = ({ title, value, icon: Icon, color, description }: any) => (
  <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-105 hover:rotate-1">
    <div className="flex items-center gap-4">
      <div
        className={`w-14 h-14 rounded-xl flex items-center justify-center ${color} shadow-lg transform hover:scale-110 transition-transform duration-300`}
      >
        <Icon className="text-white" size={28} />
      </div>
      <div>
        <p className="text-sm font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
          {title}
        </p>
        <p className="text-3xl font-bold text-gray-900 dark:text-gray-100 mt-1">
          {value}
        </p>
      </div>
    </div>
    {description && (
      <p className="text-xs text-gray-500 dark:text-gray-500 mt-3 italic">
        {description}
      </p>
    )}
  </div>
);

export const FinanceOverviewPage: React.FC<FinanceOverviewPageProps> = ({
  currentUser,
  invoices,
  payments,
  expenses,
  payslips,
  onViewInvoice,
}) => {
  // --- LOGIC (GIỮ NGUYÊN, nhưng thêm phân biệt rõ operational) ---
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toISOString().slice(0, 7)
  ); // YYYY-MM

  const financeData = useMemo(() => {
    const startDate = new Date(`${selectedMonth}-01T00:00:00Z`);
    const endDate = new Date(
      startDate.getFullYear(),
      startDate.getMonth() + 1,
      1
    );

    // 1. Doanh thu từ payments trong tháng
    const monthlyPayments = payments.filter((p) => {
      const paidAt = new Date(p.paid_at);
      return paidAt >= startDate && paidAt < endDate;
    });
    const totalRevenue = monthlyPayments.reduce(
      (sum, p) => sum + Number(p.amount || 0),
      0
    );

    // 2. Chi phí vận hành (operational) trong tháng từ expenses
    const monthlyExpenses = expenses.filter((e) => {
      const occurredAt = new Date(e.occurred_at);
      return occurredAt >= startDate && occurredAt < endDate;
    });
    const totalOperationalExpenses = monthlyExpenses.reduce(
      (sum, e) => sum + Number(e.amount || 0),
      0
    );

    // 2b. Chi lương trong tháng (payslips)
    const [year, month] = selectedMonth.split("-").map(Number);
    const monthlyPayslips = payslips.filter(
      (p) => p.year === year && p.month === month
    );
    const totalSalaryExpenses = monthlyPayslips.reduce(
      (sum, p) => sum + Number(p.total_pay || 0),
      0
    );

    const totalExpenses = totalOperationalExpenses + totalSalaryExpenses;

    // 3. Lợi nhuận
    const profit = totalRevenue - totalExpenses;

    // 4. Công nợ phải thu (tổng nợ từ invoices chưa thanh toán)
    const totalReceivables = invoices
      .filter((inv) => inv.status !== "PAID")
      .reduce(
        (sum, inv) =>
          sum + Number(inv.total_amount || 0) - Number(inv.paid_amount || 0),
        0
      );

    return {
      totalRevenue,
      totalOperationalExpenses, // NEW: Tách biệt
      totalSalaryExpenses, // NEW: Tách biệt
      totalExpenses,
      profit,
      totalReceivables,
      monthlyPayments,
      monthlyExpenses,
      monthlyPayslips,
    };
  }, [selectedMonth, invoices, payments, expenses, payslips]);

  const formatCurrency = (value: number) => {
    const num = isNaN(value) ? 0 : value;
    const abs = Math.abs(num);
    if (abs >= 1e9) {
      return (num / 1e9).toFixed(1).replace(/\.0$/, "") + "B";
    } else if (abs >= 1e6) {
      return (num / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
    } else if (abs >= 1e3) {
      return (num / 1e3).toFixed(1).replace(/\.0$/, "") + "k";
    }
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(num);
  };

  const overdueInvoices = useMemo(() => {
    return invoices
      .filter(
        (inv) =>
          inv.status === "OVERDUE" ||
          inv.status === "PARTIAL" ||
          inv.status === "UNPAID"
      )
      .sort(
        (a, b) =>
          new Date(a.due_date || 0).getTime() -
          new Date(b.due_date || 0).getTime()
      )
      .slice(0, 5);
  }, [invoices]);

  // -----------------------------
  // CHART DATA: Dòng tiền (12 tháng) và Cơ cấu chi phí
  // -----------------------------
  const cashflowData = useMemo(() => {
    const months: {
      key: string;
      label: string;
      revenue: number;
      expense: number;
    }[] = [];
    const now = new Date(selectedMonth + "-01T00:00:00Z");

    // tạo 12 tháng (kết thúc ở selectedMonth)
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      months.push({
        key,
        label: `${d.toLocaleString("vi-VN", { month: "short" })} ${y}`,
        revenue: 0,
        expense: 0,
      });
    }

    // gom nhóm payments theo month
    payments.forEach((p) => {
      const paid = new Date(p.paid_at);
      const key = `${paid.getFullYear()}-${String(paid.getMonth() + 1).padStart(
        2,
        "0"
      )}`;
      const row = months.find((x) => x.key === key);
      if (row) row.revenue += Number(p.amount || 0);
    });

    // gom nhóm expenses theo month (operational)
    expenses.forEach((e) => {
      const occ = new Date(e.occurred_at);
      const key = `${occ.getFullYear()}-${String(occ.getMonth() + 1).padStart(
        2,
        "0"
      )}`;
      const row = months.find((x) => x.key === key);
      if (row) row.expense += Number(e.amount || 0);
    });

    // gom payroll từ payslips
    payslips.forEach((pay) => {
      const key = `${pay.year}-${String(pay.month).padStart(2, "0")}`;
      const row = months.find((x) => x.key === key);
      if (row) row.expense += Number(pay.total_pay || 0);
    });

    return months.map((m) => ({
      name: m.label,
      revenue: Math.round(m.revenue),
      expense: Math.round(m.expense),
    }));
  }, [selectedMonth, payments, expenses, payslips]);

  const expenseBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    // NEW: Ưu tiên category từ expenses (operational)
    expenses.forEach((e) => {
      const key = (e.category || e.description || "Other").toString();
      map.set(key, (map.get(key) || 0) + Number(e.amount || 0));
    });

    // Thêm payroll như bucket riêng
    const payrollTotal = payslips.reduce(
      (s, p) => s + Number(p.total_pay || 0),
      0
    );
    if (payrollTotal > 0) map.set("Payroll (Lương nhân viên)", payrollTotal); // NEW: Tên rõ ràng hơn

    const arr = Array.from(map.entries()).map(([name, value]) => ({
      name,
      value,
    }));
    arr.sort((a, b) => b.value - a.value);
    return arr.slice(0, 8);
  }, [expenses, payslips]);

  // --- RENDER UI (Thêm StatCard cho operational expenses) ---
  return (
    <div className="p-8 bg-gradient-to-br from-gray-50 via-white to-gray-100 min-h-screen shadow-inner">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-10">
        <div>
          <h1 className="text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600 flex items-center gap-4 animate-fadeIn">
            <Banknote size={40} className="text-blue-600 animate-bounce" />
            Tổng quan Tài chính
          </h1>
          <p className="text-gray-700 mt-3 text-xl font-medium">
            Báo cáo doanh thu, chi phí và công nợ theo thời gian thực với biểu
            đồ tương tác.
          </p>
        </div>

        <div className="mt-6 md:mt-0 flex items-center gap-4">
          <label htmlFor="month-filter" className="sr-only">
            Chọn tháng
          </label>
          <input
            id="month-filter"
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="p-4 border border-gray-300 rounded-2xl shadow-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white transition-all duration-300 hover:shadow-lg"
          />
        </div>
      </div>

      {/* KPI Cards (NEW: cols-5 để thêm card) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-10">
        {" "}
        {/* NEW: cols-5 để thêm card */}
        <StatCard
          title="Tổng Doanh thu"
          value={formatCurrency(financeData.totalRevenue)}
          icon={TrendingUp}
          color="bg-gradient-to-br from-emerald-500 to-green-600"
          description={`Trong tháng ${selectedMonth.split("-")[1]}`}
        />
        <StatCard
          title="Tổng Chi phí"
          value={formatCurrency(financeData.totalExpenses)}
          icon={TrendingDown}
          color="bg-gradient-to-br from-rose-500 to-red-600"
          description="Bao gồm vận hành và lương"
        />
        <StatCard
          title="Chi phí Vận hành" // NEW: Card riêng cho operational expenses
          value={formatCurrency(financeData.totalOperationalExpenses)}
          icon={Landmark}
          color="bg-gradient-to-br from-orange-500 to-amber-600"
          description="Chi phí hoạt động (không lương)"
        />
        <StatCard
          title="Lợi nhuận"
          value={formatCurrency(financeData.profit)}
          icon={Banknote}
          color={
            financeData.profit >= 0
              ? "bg-gradient-to-br from-blue-500 to-indigo-600"
              : "bg-gradient-to-br from-orange-400 to-rose-500"
          }
          description="Doanh thu - Tổng chi phí"
        />
        <StatCard
          title="Công nợ Phải thu"
          value={formatCurrency(financeData.totalReceivables)}
          icon={CircleDollarSign}
          color="bg-gradient-to-br from-yellow-400 to-amber-500"
          description="Tổng số tiền học phí còn nợ"
        />
      </div>

      {/* Charts & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
        {/* Main Chart */}
        <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-gray-200 shadow-2xl hover:shadow-3xl transition-all duration-500">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-extrabold text-2xl text-gray-900">
              Biểu đồ Dòng tiền (12 tháng)
            </h3>
            <div className="text-base text-gray-600 font-semibold">
              Doanh thu vs Chi phí
            </div>
          </div>

          <div className="relative" style={{ height: 400 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={cashflowData}
                margin={{ top: 20, right: 40, left: 20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 14, fill: "#6b7280" }}
                />
                <YAxis
                  tickFormatter={(v) =>
                    v >= 1e9
                      ? `${(v / 1e9).toFixed(1)}B`
                      : v >= 1e6
                      ? `${(v / 1e6).toFixed(1)}M`
                      : v >= 1e3
                      ? `${(v / 1e3).toFixed(1)}k`
                      : v
                  }
                  tick={{ fontSize: 14, fill: "#6b7280" }}
                />
                <Tooltip
                  formatter={(v: any) => formatCurrency(Number(v))}
                  contentStyle={{
                    backgroundColor: "#fff",
                    border: "1px solid #e5e7eb",
                    borderRadius: "16px",
                    padding: "16px",
                    boxShadow: "0 10px 20px rgba(0,0,0,0.1)",
                  }}
                />
                <Legend wrapperStyle={{ paddingTop: "20px" }} />
                <Line
                  type="monotone"
                  dataKey="revenue"
                  stroke="#10B981"
                  strokeWidth={4}
                  dot={false}
                  activeDot={{ r: 8 }}
                />
                <Line
                  type="monotone"
                  dataKey="expense"
                  stroke="#EF4444"
                  strokeWidth={4}
                  dot={false}
                  activeDot={{ r: 8 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Expense Breakdown */}
        <div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-2xl hover:shadow-3xl transition-all duration-500">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-extrabold text-2xl text-gray-900">
              Cơ cấu Chi phí
            </h3>
            <div className="text-base text-gray-600 font-semibold">
              Top khoản mục
            </div>
          </div>

          <div className="flex flex-col gap-8 items-center justify-center">
            <div className="w-full h-80 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={120}
                    innerRadius={60}
                    label={false}
                  >
                    {expenseBreakdown.map((entry, idx) => (
                      <Cell
                        key={entry.name}
                        fill={COLORS[idx % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: any) => formatCurrency(Number(v))}
                    contentStyle={{
                      backgroundColor: "#fff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "16px",
                      padding: "16px",
                      boxShadow: "0 10px 20px rgba(0,0,0,0.1)",
                    }}
                  />
                  <Legend wrapperStyle={{ paddingTop: "20px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="flex-1 w-full">
              <ul className="space-y-4">
                {expenseBreakdown.map((e, i) => (
                  <li
                    key={e.name}
                    className="flex items-center justify-between p-4 rounded-2xl hover:bg-gray-50 transition-all duration-300 shadow-sm hover:shadow-md"
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className="w-6 h-6 rounded-full shadow-md"
                        style={{ background: COLORS[i % COLORS.length] }}
                      />
                      <div className="text-base font-semibold text-gray-800">
                        {e.name}
                      </div>
                    </div>
                    <div className="text-base font-bold text-gray-900">
                      {formatCurrency(e.value)}
                    </div>
                  </li>
                ))}
                {expenseBreakdown.length === 0 && (
                  <li className="text-base text-gray-500 p-6 bg-gray-50 rounded-2xl text-center shadow-inner">
                    Không có dữ liệu chi phí.
                  </li>
                )}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Overdue Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-2xl overflow-hidden hover:shadow-3xl transition-all duration-500">
          <h3 className="font-extrabold text-2xl text-gray-900 p-8 border-b border-gray-200">
            Giao dịch Gần đây
          </h3>
          <div className="max-h-96 overflow-y-auto">
            <ul className="divide-y divide-gray-200">
              {financeData.monthlyPayments.slice(0, 8).map((p: any) => (
                <li
                  key={p.id || `${p.paid_at}-${p.amount}`}
                  className="p-6 flex justify-between items-center hover:bg-gray-50 transition-all duration-300"
                >
                  <div>
                    <p className="font-semibold text-green-700 text-lg">
                      Thanh toán - {p.reference || p.invoice_number || "—"}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                      {new Date(p.paid_at).toLocaleDateString("vi-VN")} -{" "}
                      {p.method || "—"}
                    </p>
                  </div>
                  <p className="font-bold text-green-700 text-lg">
                    + {formatCurrency(Number(p.amount))}
                  </p>
                </li>
              ))}

              {financeData.monthlyExpenses.slice(0, 8).map((e: any) => (
                <li
                  key={e.id || `${e.occurred_at}-${e.amount}`}
                  className="p-6 flex justify-between items-center hover:bg-gray-50 transition-all duration-300"
                >
                  <div>
                    <p className="font-semibold text-red-700 text-lg">
                      Chi phí - {e.description || e.category || "Chi phí"}
                    </p>
                    <p className="text-sm text-gray-600 mt-2">
                      {new Date(e.occurred_at).toLocaleDateString("vi-VN")} -{" "}
                      {e.method || "—"}
                    </p>
                  </div>
                  <p className="font-bold text-red-700 text-lg">
                    - {formatCurrency(Number(e.amount))}
                  </p>
                </li>
              ))}

              {financeData.monthlyPayments.length === 0 &&
                financeData.monthlyExpenses.length === 0 && (
                  <li className="p-8 text-center text-base text-gray-600 bg-gray-50">
                    Không có giao dịch trong tháng này.
                  </li>
                )}
            </ul>
          </div>
        </div>

        {/* Overdue Invoices */}
        <div className="bg-white rounded-3xl border border-gray-200 shadow-2xl overflow-hidden hover:shadow-3xl transition-all duration-500">
          <h3 className="font-extrabold text-2xl text-gray-900 p-8 border-b border-gray-200 flex items-center gap-3">
            <AlertCircle className="text-red-600" size={28} /> Hóa đơn Cần chú ý
          </h3>
          <div className="max-h-96 overflow-y-auto">
            <ul className="divide-y divide-gray-200">
              {overdueInvoices.length > 0 ? (
                overdueInvoices.map((inv) => (
                  <li
                    key={inv.id}
                    className="p-6 flex justify-between items-center hover:bg-red-50 transition-all duration-300"
                  >
                    <div>
                      <p className="font-semibold text-gray-900 text-lg">
                        {inv.invoice_number} (
                        {inv.student_name || inv.student_id})
                      </p>
                      <p
                        className={`text-sm font-medium mt-2 ${
                          inv.status === "OVERDUE"
                            ? "text-red-600"
                            : "text-yellow-600"
                        }`}
                      >
                        {inv.status} - Hết hạn:{" "}
                        {new Date(inv.due_date || "").toLocaleDateString(
                          "vi-VN"
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-red-700 text-lg">
                        {formatCurrency(
                          Number(inv.total_amount) - Number(inv.paid_amount)
                        )}
                      </p>
                      <button
                        onClick={() => onViewInvoice(inv.id)}
                        className="text-sm text-blue-600 hover:text-blue-800 hover:underline font-semibold mt-2 transition-colors duration-300"
                      >
                        Xem chi tiết
                      </button>
                    </div>
                  </li>
                ))
              ) : (
                <p className="p-8 text-center text-base text-gray-600 bg-gray-50">
                  Không có hóa đơn nào cần chú ý.
                </p>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FinanceOverviewPage;
