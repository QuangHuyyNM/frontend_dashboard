import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  Users,
  CheckCircle2,
  UserPlus,
  XCircle,
  Calendar,
  DollarSign,
} from "lucide-react";
import { Section } from "../common/Section";
import { StatCard } from "../common/StatCard";
import api from "../../services/axiosClient";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as ReTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { User } from "../../types";

const COLORS = [
  "#10B981",
  "#3B82F6",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#6366F1",
];

const smallNumberFormat = (n: number) =>
  n >= 1000000
    ? `${(n / 1000000).toFixed(1)}M`
    : n >= 1000
    ? `${(n / 1000).toFixed(1)}k`
    : String(n);

// Helpers: robust parsing & normalization
const safeParseArray = (val: any): any[] => {
  if (val == null) return [];
  if (Array.isArray(val)) return val;
  if (typeof val === "string") {
    try {
      const p = JSON.parse(val);
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  }
  return [];
};

const normalizeGender = (g: any) => {
  if (!g && g !== "") return "Khác";
  const s = String(g).trim().toLowerCase();
  if (["male", "m", "nam"].includes(s)) return "Nam";
  if (["female", "f", "nữ", "nu"].includes(s)) return "Nữ";
  return "Khác";
};

const normalizeRole = (r: any) => {
  if (!r && r !== "") return "Unknown";
  return String(r).trim() || "Unknown";
};

export const CEOOverviewSection: React.FC = () => {
  const [employees, setEmployees] = useState<User[]>([]);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const [empRes, payslipRes] = await Promise.all([
          api.get("/employees").catch(() => ({ data: [] })),
          api.get("/payslips").catch(() => ({ data: [] })),
        ]);
        if (!mounted) return;

        // Normalize employees responses robustly
        const rawEmps = Array.isArray(empRes.data)
          ? empRes.data
          : empRes.data && Array.isArray((empRes.data as any).data)
          ? (empRes.data as any).data
          : [];

        const mappedEmps: User[] = (rawEmps || []).map((r: any) => ({
          id: String(r.id ?? r._id ?? Math.random()),
          name:
            r.name || `${r.firstName || ""} ${r.lastName || ""}`.trim() || "—",
          role: normalizeRole(r.role || (r.roles && r.roles[0]) || "TEACHER"),
          position: r.position || r.job_title || r.title || "",
          email: r.email || "",
          phone: r.phone || "",
          startDate: r.start_date
            ? String(r.start_date).slice(0, 10)
            : r.startDate
            ? String(r.startDate).slice(0, 10)
            : "",
          status: (r.status || "ACTIVE").toString().trim().toUpperCase(),
          dob: r.dob
            ? String(r.dob).slice(0, 10)
            : r.birthDate
            ? String(r.birthDate).slice(0, 10)
            : "",
          gender: normalizeGender(r.gender),
          bankAccountNumber: r.bank_account_number || "",
          bankName: r.bank_name || "",
          profilePictureUrl: r.profile_picture_url || r.avatar || "",
          profileFileUrl: r.profile_file_url || "",
          hourlyRate: r.hourly_rate ? Number(r.hourly_rate) : undefined,
          roles: safeParseArray(r.roles),
          permissions: safeParseArray(r.permissions),
        }));

        setEmployees(mappedEmps);

        // payslips could be an array; normalize common field names
        const rawPays = Array.isArray(payslipRes.data)
          ? payslipRes.data
          : payslipRes.data?.data ?? [];
        const normPays = (rawPays || []).map((p: any) => ({
          ...p,
          month: Number(p.month ?? p.m ?? 0),
          year: Number(p.year ?? p.y ?? 0),
          total_pay: Number(p.total_pay ?? p.totalPay ?? p.total ?? 0),
          total: Number(p.total ?? p.total_pay ?? p.totalPay ?? 0),
        }));
        setPayslips(normPays);
      } catch (err: any) {
        console.error("CEOOverviewSection load error", err);
        setError(err?.message || "Lỗi khi tải dữ liệu");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  // Derived stats
  const {
    totalCount,
    activeCount,
    inactiveCount,
    newHiresThisMonth,
    departmentData,
    genderData,
    monthlyPayrollSum,
    upcomingEvents,
  } = useMemo(() => {
    const today = new Date();
    const currentMonth = today.getMonth();

    const active = employees.filter((s) => (s.status || "ACTIVE") === "ACTIVE");
    const inactive = employees.length - active.length;

    const newHires = active.filter((s) => {
      if (!s.startDate) return false;
      const d = new Date(s.startDate);
      if (isNaN(d.getTime())) return false;
      return (
        d.getMonth() === currentMonth && d.getFullYear() === today.getFullYear()
      );
    }).length;

    // department/role distribution
    const deptCounts: Record<string, number> = {};
    active.forEach((u) => {
      const r =
        u.roles && u.roles.length > 0 ? u.roles[0] : u.role || "UNKNOWN";
      const key = normalizeRole(r);
      deptCounts[key] = (deptCounts[key] || 0) + 1;
    });
    const deptData = Object.entries(deptCounts).map(([name, value]) => ({
      name,
      value,
    }));

    // gender distribution
    const genCounts: Record<string, number> = {};
    active.forEach((u) => {
      const g = normalizeGender(u.gender);
      genCounts[g] = (genCounts[g] || 0) + 1;
    });
    const orderedKeys = ["Nam", "Nữ", "Khác"];
    const genderDataArr =
      Object.keys(genCounts).length === 0
        ? []
        : Object.keys(genCounts)
            .sort((a, b) => {
              const ai = orderedKeys.indexOf(a);
              const bi = orderedKeys.indexOf(b);
              if (ai === -1 && bi === -1) return a.localeCompare(b);
              if (ai === -1) return 1;
              if (bi === -1) return -1;
              return ai - bi;
            })
            .map((name) => ({ name, count: genCounts[name] }));

    // monthly payroll sum (try to sum payslips for current month/year)
    let payrollSum = 0;
    if (Array.isArray(payslips) && payslips.length > 0) {
      payslips.forEach((p: any) => {
        const m = Number(p.month);
        const y = Number(p.year);
        if (
          !Number.isNaN(m) &&
          !Number.isNaN(y) &&
          y === today.getFullYear() &&
          m === currentMonth + 1
        ) {
          payrollSum += Number(p.total_pay ?? p.total ?? 0);
        }
      });
    }

    // upcoming events within current month: birthdays + anniversaries
    const events: any[] = [];

    active.forEach((u) => {
      if (u.dob) {
        const d = new Date(u.dob);
        if (!isNaN(d.getTime()) && d.getMonth() === currentMonth) {
          const occ = new Date(today.getFullYear(), d.getMonth(), d.getDate());
          events.push({ type: "birthday", date: occ, user: u });
        }
      }
      if (u.startDate) {
        const s = new Date(u.startDate);
        if (
          !isNaN(s.getTime()) &&
          s.getMonth() === currentMonth &&
          s.getFullYear() <= today.getFullYear()
        ) {
          const years = today.getFullYear() - s.getFullYear();
          const occ = new Date(today.getFullYear(), s.getMonth(), s.getDate());
          events.push({ type: "anniversary", date: occ, user: u, years });
        }
      }
    });

    events.sort((a, b) => a.date.getDate() - b.date.getDate());

    return {
      totalCount: employees.length,
      activeCount: active.length,
      inactiveCount: inactive,
      newHiresThisMonth: newHires,
      departmentData: deptData,
      genderData: genderDataArr,
      monthlyPayrollSum: payrollSum,
      upcomingEvents: events,
    };
  }, [employees, payslips]);

  if (loading) {
    return (
      <Section title="Tổng quan CEO" icon={LayoutDashboard}>
        <div className="p-6 text-gray-600 font-medium text-lg">
          Đang tải số liệu...
        </div>
      </Section>
    );
  }

  if (error) {
    return (
      <Section title="Tổng quan CEO" icon={LayoutDashboard}>
        <div className="p-6 text-red-600 font-medium text-lg">{error}</div>
      </Section>
    );
  }

  return (
    <Section title="Tổng quan CEO" icon={LayoutDashboard}>
      <div className="space-y-8 p-6 bg-gradient-to-b from-gray-50 to-white rounded-3xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Tổng số nhân sự"
            value={totalCount}
            icon={Users}
            color="bg-indigo-600"
          />
          <StatCard
            title="Đang hoạt động"
            value={activeCount}
            icon={CheckCircle2}
            color="bg-emerald-600"
          />
          <StatCard
            title="Tuyển mới tháng này"
            value={newHiresThisMonth}
            icon={UserPlus}
            color="bg-yellow-600"
          />
          <StatCard
            title="Tạm ngưng"
            value={inactiveCount}
            icon={XCircle}
            color="bg-red-600"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-lg h-[420px]">
            <h3 className="font-bold text-xl text-gray-900 mb-5">
              Phân bổ nhân sự theo vai trò
            </h3>
            {departmentData.length > 0 ? (
              <ResponsiveContainer width="100%" height={"85%"}>
                <PieChart>
                  <Pie
                    data={departmentData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={120}
                    label
                  >
                    {departmentData.map((entry, idx) => (
                      <Cell
                        key={`cell-${idx}`}
                        fill={COLORS[idx % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <ReTooltip formatter={(value: any) => `${value} nhân sự`} />
                  <Legend verticalAlign="bottom" height={40} iconSize={12} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-500 py-12 font-medium">
                Không có dữ liệu để hiển thị.
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-lg h-[420px] flex flex-col">
            <h3 className="font-bold text-xl text-gray-900 mb-3">
              Phân bổ theo giới tính
            </h3>

            <div className="text-sm text-gray-500 mb-3">
              Số lượng nhân sự theo giới tính (chỉ số lượng — không phải lương)
            </div>

            <div className="flex-1">
              {genderData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart
                    data={genderData}
                    margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                    barCategoryGap="30%"
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                    <XAxis
                      dataKey="name"
                      type="category"
                      tick={{ fill: "#6b7280" }}
                    />
                    <YAxis tick={{ fill: "#6b7280" }} />
                    <ReTooltip formatter={(value: any) => `${value} nhân sự`} />
                    <Bar dataKey="count" barSize={40}>
                      {genderData.map((entry, index) => (
                        <Cell
                          key={`gcell-${index}`}
                          fill={COLORS[index % COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-sm text-gray-400 font-medium">
                  Không có dữ liệu giới tính.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="col-span-2 bg-white p-6 rounded-2xl border border-gray-100 shadow-lg">
            <h3 className="font-bold text-xl text-gray-900 mb-5">
              Sự kiện sắp tới (
              {new Date().toLocaleDateString("vi-VN", { month: "long" })})
            </h3>
            <div className="space-y-4 max-h-[240px] overflow-y-auto pr-3 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100">
              {upcomingEvents.length > 0 ? (
                upcomingEvents.map((ev, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200"
                  >
                    <div
                      className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                        ev.type === "birthday"
                          ? "bg-pink-100 text-pink-600"
                          : "bg-amber-100 text-amber-600"
                      } shadow-sm`}
                    >
                      <Calendar size={18} />
                    </div>
                    <div>
                      <p className="font-semibold text-base text-gray-900">
                        {ev.user.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {ev.type === "birthday"
                          ? `Sinh nhật — ${ev.date.toLocaleDateString("vi-VN", {
                              day: "2-digit",
                              month: "2-digit",
                            })}`
                          : `Kỷ niệm ${
                              ev.years
                            } năm — ${ev.date.toLocaleDateString("vi-VN", {
                              day: "2-digit",
                              month: "2-digit",
                            })}`}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Vai trò:{" "}
                        {(ev.user.roles && ev.user.roles.length > 0
                          ? ev.user.roles[0]
                          : ev.user.role) || "—"}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-500 font-medium">
                  Không có sự kiện nào trong tháng này.
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-lg">
            <h3 className="font-bold text-xl text-gray-900 mb-4">
              Hành động nhanh
            </h3>
            <div className="space-y-4">
              <button
                className="w-full text-left px-4 py-3 bg-emerald-50 rounded-xl border border-emerald-200 hover:bg-emerald-100 transition-colors duration-200 flex items-center gap-3"
                onClick={() => (window.location.hash = "#/settings/rbac")}
              >
                <Users size={20} className="text-emerald-600" />
                <div>
                  <div className="text-base font-semibold text-gray-900">
                    Quản lý phân quyền
                  </div>
                  <div className="text-xs text-gray-500">
                    Gán vai trò & quyền cho nhân viên
                  </div>
                </div>
              </button>

              <button
                className="w-full text-left px-4 py-3 bg-indigo-50 rounded-xl border border-indigo-200 hover:bg-indigo-100 transition-colors duration-200 flex items-center gap-3"
                onClick={() => (window.location.hash = "#/finance/payroll")}
              >
                <DollarSign size={20} className="text-indigo-600" />
                <div>
                  <div className="text-base font-semibold text-gray-900">
                    Xem Payroll
                  </div>
                  <div className="text-xs text-gray-500">
                    Chạy & kiểm tra bảng lương
                  </div>
                </div>
              </button>

              <button
                className="w-full text-left px-4 py-3 bg-gray-50 rounded-xl border border-gray-200 hover:bg-gray-100 transition-colors duration-200 flex items-center gap-3"
                onClick={() => (window.location.hash = "#/hr/employees")}
              >
                <Users size={20} className="text-gray-600" />
                <div>
                  <div className="text-base font-semibold text-gray-900">
                    Quản lý nhân sự
                  </div>
                  <div className="text-xs text-gray-500">
                    Mở trang HR Employees
                  </div>
                </div>
              </button>
            </div>

            <div className="mt-6">
              <h4 className="text-base font-semibold text-gray-700">
                Thông tin nhanh
              </h4>
              <div className="text-sm text-gray-600 mt-2">
                Tổng chi trả lương tháng hiện tại được tính từ payslips (nếu
                có).
              </div>
              <div className="text-2xl font-bold text-emerald-700 mt-2">
                {smallNumberFormat(monthlyPayrollSum)} VND
              </div>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
};

export default CEOOverviewSection;
