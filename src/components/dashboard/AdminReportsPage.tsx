import React, { useEffect, useMemo, useState } from "react";
import { Section } from "../common/Section";
import { StatCard } from "../common/StatCard";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import api from "../../services/axiosClient";
import { User, Payslip, Student, ClassInfo, Lead } from "../../types";

interface ReportsSummary {
  totals: {
    totalStaff: number;
    activeStaff: number;
    inactiveStaff: number;
    totalStudents: number;
    totalClasses: number;
    payrollThisMonthTotal: number;
  };
  headcountByRole: { role: string; count: number }[];
  newHiresByMonth: { year: number; month: number; count: number }[];
  classUtilization: {
    classCode: string;
    courseName: string;
    enrolled: number;
    capacity: number;
    utilization: number;
  }[];
  attendanceSummary: {
    students: Record<string, number>;
    staff: Record<string, number>;
  };
  leadsBySource: { source: string; count: number }[];
  leadsByStatus: { status: string; count: number }[];
  payrollByMonth: { year: number; month: number; total: number }[];
}

interface Props {
  staff?: User[];
  payslips?: Payslip[];
  students?: Student[];
  classes?: ClassInfo[];
  leads?: Lead[];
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

const monthLabel = (y: number, m: number) => {
  const mm = m.toString().padStart(2, "0");
  return `${mm}/${y}`;
};

const safeNum = (v: any) => Number(v ?? 0) || 0;

const AdminReportsPage: React.FC<Props> = ({
  staff,
  payslips,
  students,
  classes,
  leads,
}) => {
  const [summary, setSummary] = useState<ReportsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const buildClientSummary = () => {
    if (!(staff && students && classes && payslips && leads)) return null;
    const totals = {
      totalStaff: staff.length,
      activeStaff: staff.filter((s) => s.status === "ACTIVE").length,
      inactiveStaff: staff.filter((s) => s.status !== "ACTIVE").length,
      totalStudents: students.length,
      totalClasses: classes.length,
      payrollThisMonthTotal: (() => {
        const now = new Date();
        const y = now.getFullYear(),
          m = now.getMonth() + 1;
        const p = payslips.find(
          (pp) => Number(pp.year) === y && Number(pp.month) === m
        );
        return safeNum(p?.totalPay ?? p?.total_pay ?? p?.total);
      })(),
    };

    const headcountByRole = Object.entries(
      staff.reduce((acc: any, s) => {
        acc[s.role || "Unknown"] = (acc[s.role || "Unknown"] || 0) + 1;
        return acc;
      }, {})
    ).map(([role, count]) => ({ role, count }));

    const hiresMap = new Map<string, number>();
    staff.forEach((s) => {
      if (!s.startDate) return;
      const d = new Date(s.startDate);
      if (isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      hiresMap.set(key, (hiresMap.get(key) || 0) + 1);
    });
    const newHiresByMonth = Array.from(hiresMap.entries()).map(([k, count]) => {
      const [y, mn] = k.split("-");
      return { year: Number(y), month: Number(mn), count };
    });

    const classMap = classes.map((c) => ({
      classCode: c.classCode,
      courseName: c.courseName,
      enrolled: c.students.length,
      capacity: c.maxStudents,
      utilization: c.maxStudents
        ? Math.round((c.students.length / c.maxStudents) * 100)
        : 0,
    }));

    const attendanceSummary = { students: {}, staff: {} };

    const leadsBySource = leads
      ? Object.entries(
          leads.reduce((acc: any, l) => {
            acc[l.source || "Unknown"] = (acc[l.source || "Unknown"] || 0) + 1;
            return acc;
          }, {})
        ).map(([source, count]) => ({ source, count }))
      : [];
    const leadsByStatus = leads
      ? Object.entries(
          leads.reduce((acc: any, l) => {
            acc[l.status || "Unknown"] = (acc[l.status || "Unknown"] || 0) + 1;
            return acc;
          }, {})
        ).map(([status, count]) => ({ status, count }))
      : [];

    const payrollByMonth = payslips.map((p) => ({
      year: safeNum(p.year),
      month: safeNum(p.month),
      total: safeNum(p.totalPay ?? p.total_pay ?? p.total),
    }));

    return {
      totals,
      headcountByRole,
      newHiresByMonth,
      classUtilization: classMap,
      attendanceSummary,
      leadsBySource,
      leadsByStatus,
      payrollByMonth,
    } as ReportsSummary;
  };

  const fetchSummary = async () => {
    setLoading(true);
    setErr(null);
    try {
      const clientSummary = buildClientSummary();
      if (clientSummary) {
        setSummary(clientSummary);
        setLoading(false);
        return;
      }

      const res = await api.get("/reports/summary");
      const d = res.data?.data ?? res.data ?? {};

      const mapped: ReportsSummary = {
        totals: d.totals || {
          totalStaff: safeNum(d.totalStaff),
          activeStaff: safeNum(d.activeStaff),
          inactiveStaff: safeNum(d.inactiveStaff),
          totalStudents: safeNum(d.totalStudents),
          totalClasses: safeNum(d.totalClasses),
          payrollThisMonthTotal: safeNum(
            d.payrollThisMonthTotal ?? (d.payrollThisMonth || d.payrollTotal)
          ),
        },
        headcountByRole:
          d.headcountByRole ||
          (d.headcount && Array.isArray(d.headcount) ? d.headcount : []),
        newHiresByMonth: d.newHiresByMonth || d.hiresByMonth || [],
        classUtilization: d.classUtilization || d.classes || [],
        attendanceSummary: d.attendanceSummary || { students: {}, staff: {} },
        leadsBySource: d.leadsBySource || d.leadsBySource || [],
        leadsByStatus: d.leadsByStatus || [],
        payrollByMonth: d.payrollByMonth || d.payrollByMonth || [],
      };

      setSummary(mapped);
    } catch (e: any) {
      console.error("Fetch reports error", e);
      setErr(e?.message || "Lỗi khi tải báo cáo");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();

    const onStaffUpdated = () => fetchSummary();
    const onAttendanceUpdated = () => fetchSummary();
    const onPayslipUpdated = () => fetchSummary();
    const onLeadsUpdated = () => fetchSummary();

    window.addEventListener("staff:updated", onStaffUpdated as EventListener);
    window.addEventListener(
      "attendance:updated",
      onAttendanceUpdated as EventListener
    );
    window.addEventListener(
      "payslips:updated",
      onPayslipUpdated as EventListener
    );
    window.addEventListener("leads:updated", onLeadsUpdated as EventListener);

    return () => {
      window.removeEventListener(
        "staff:updated",
        onStaffUpdated as EventListener
      );
      window.removeEventListener(
        "attendance:updated",
        onAttendanceUpdated as EventListener
      );
      window.removeEventListener(
        "payslips:updated",
        onPayslipUpdated as EventListener
      );
      window.removeEventListener(
        "leads:updated",
        onLeadsUpdated as EventListener
      );
    };
  }, []);

  const hiresChartData = useMemo(() => {
    if (!summary) return [];
    const sorted = [...summary.newHiresByMonth].sort(
      (a, b) => a.year * 100 + a.month - (b.year * 100 + b.month)
    );
    return sorted.map((s) => ({
      name: monthLabel(s.year, s.month),
      hires: s.count,
    }));
  }, [summary]);

  const headcountPieData = useMemo(() => {
    if (!summary) return [];
    return summary.headcountByRole.map((h) => ({
      name: h.role || "Other",
      value: h.count,
    }));
  }, [summary]);

  const payrollChartData = useMemo(() => {
    if (!summary) return [];
    const sorted = [...summary.payrollByMonth].sort(
      (a, b) => a.year * 100 + a.month - (b.year * 100 + b.month)
    );
    return sorted.map((s) => ({
      name: monthLabel(s.year, s.month),
      total: s.total,
    }));
  }, [summary]);

  return (
    <Section title="Báo cáo hợp nhất" icon={() => null}>
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-slate-50 to-white p-4 rounded-lg shadow-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-indigo-500 to-pink-500 flex items-center justify-center text-white shadow-lg">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="w-6 h-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7M16 3v4M8 3v4m-6 4h20"
                />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-semibold">Báo cáo hợp nhất</h2>
              <div className="text-sm text-gray-500">
                Tổng quan nhanh các chỉ số vận hành
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchSummary}
              disabled={loading}
              className="px-3 py-1 rounded-md bg-white border hover:shadow-sm text-sm font-medium"
            >
              {loading ? "Đang làm mới..." : "Làm mới"}
            </button>
            <div className="text-xs text-gray-400">
              Cập nhật khi có sự kiện hệ thống
            </div>
          </div>
        </div>

        {loading && (
          <div className="p-4 text-sm text-gray-500">Đang tải báo cáo...</div>
        )}
        {err && <div className="p-4 text-sm text-red-600">Lỗi: {err}</div>}

        {summary && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 col-span-2">
                <StatCard
                  title="Tổng nhân sự"
                  value={summary.totals.totalStaff}
                  icon={() => null}
                  color="bg-gradient-to-br from-sky-500 to-indigo-600 text-white"
                />
                <StatCard
                  title="Đang hoạt động"
                  value={summary.totals.activeStaff}
                  icon={() => null}
                  color="bg-gradient-to-br from-emerald-500 to-teal-600 text-white"
                />
                <StatCard
                  title="Tạm ngưng"
                  value={summary.totals.inactiveStaff}
                  icon={() => null}
                  color="bg-gradient-to-br from-rose-500 to-red-600 text-white"
                />
                <StatCard
                  title="Học viên"
                  value={summary.totals.totalStudents}
                  icon={() => null}
                  color="bg-gradient-to-br from-violet-500 to-indigo-500 text-white"
                />
                <StatCard
                  title="Lớp đang có"
                  value={summary.totals.totalClasses}
                  icon={() => null}
                  color="bg-gradient-to-br from-yellow-400 to-orange-500 text-white"
                />
                <StatCard
                  title="Chi lương (tháng này)"
                  value={summary.totals.payrollThisMonthTotal}
                  icon={() => null}
                  color="bg-gradient-to-br from-pink-500 to-rose-500 text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="bg-white p-4 rounded-xl border shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">
                    Phân bố nhân sự theo vai trò
                  </h3>
                  <div className="text-xs text-gray-400">Top roles</div>
                </div>
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={headcountPieData}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label
                      >
                        {headcountPieData.map((entry, idx) => (
                          <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend
                        layout="vertical"
                        verticalAlign="middle"
                        align="right"
                        wrapperStyle={{ paddingLeft: 8 }}
                      />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-sm text-gray-600">
                    {headcountPieData.slice(0, 6).map((h, i) => (
                      <div key={h.name} className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-sm"
                          style={{ background: COLORS[i % COLORS.length] }}
                        ></span>
                        <div className="truncate">{h.name}</div>
                        <div className="ml-auto font-medium">{h.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">
                    Tuyển dụng (12 tháng gần nhất)
                  </h3>
                  <div className="text-xs text-gray-400">Số nhân sự mới</div>
                </div>
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={hiresChartData} margin={{ left: -12 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="hires" barSize={18} fill="#3B82F6" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">Xu hướng chi lương (tháng)</h3>
                  <div className="text-xs text-gray-400">
                    Tổng chi theo tháng
                  </div>
                </div>
                <div style={{ height: 300 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={payrollChartData} margin={{ left: -12 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="total" barSize={16} fill="#10B981" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </Section>
  );
};

export default AdminReportsPage;
