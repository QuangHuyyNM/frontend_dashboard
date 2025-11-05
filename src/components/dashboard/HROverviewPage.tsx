import React, { useMemo } from "react";
import {
  Users,
  CheckCircle2,
  UserPlus,
  XCircle,
  Cake,
  Sparkles,
} from "lucide-react";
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
  Legend,
  ResponsiveContainer,
} from "recharts";
import { User } from "../../types";
import { StatCard } from "../common/StatCard";

const COLORS = [
  "#10B981",
  "#3B82F6",
  "#F59E0B",
  "#EF4444",
  "#8B5CF6",
  "#EC4899",
  "#6366F1",
];

const normalizeGender = (g: any) => {
  if (!g && g !== "") return "Khác";
  const s = String(g).trim().toLowerCase();
  if (["male", "m", "nam"].includes(s)) return "Nam";
  if (["female", "f", "nữ", "nu"].includes(s)) return "Nữ";
  return "Khác";
};

const safeDate = (d?: string) => {
  if (!d) return null;
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? null : dt;
};

interface HROverviewPageProps {
  staff: User[];
}

export const HROverviewPage = ({ staff }: HROverviewPageProps) => {
  const {
    activeCount,
    inactiveCount,
    newHiresThisMonth,
    departmentData,
    genderData,
    upcomingEvents,
  } = useMemo(() => {
    const today = new Date();
    const currentMonth = today.getMonth();

    const active = staff.filter((s) => (s.status || "ACTIVE") === "ACTIVE");

    const newHires = active.filter((s) => {
      const sd = safeDate(s.startDate);
      if (!sd) return false;
      return (
        sd.getMonth() === currentMonth &&
        sd.getFullYear() === today.getFullYear()
      );
    }).length;

    const departments = active.reduce((acc: Record<string, number>, user) => {
      const role = user.role || (user.roles && user.roles[0]) || "Unknown";
      const r = String(role).trim() || "Unknown";
      acc[r] = (acc[r] || 0) + 1;
      return acc;
    }, {});
    const deptData = Object.entries(departments).map(([name, value]) => ({
      name,
      value,
    }));

    const genders = active.reduce((acc: Record<string, number>, user) => {
      const g = normalizeGender(user.gender);
      acc[g] = (acc[g] || 0) + 1;
      return acc;
    }, {});
    const genData = Object.entries(genders).map(([name, count]) => ({
      name,
      count,
    }));

    // Upcoming events
    const events: any[] = [];
    active.forEach((user) => {
      const dob = safeDate(user.dob);
      if (dob && dob.getMonth() === currentMonth) {
        const occ = new Date(
          today.getFullYear(),
          dob.getMonth(),
          dob.getDate()
        );
        events.push({ type: "birthday", date: occ, user });
      }
      const sd = safeDate(user.startDate);
      if (
        sd &&
        sd.getMonth() === currentMonth &&
        sd.getFullYear() <= today.getFullYear()
      ) {
        const years = today.getFullYear() - sd.getFullYear();
        const occ = new Date(today.getFullYear(), sd.getMonth(), sd.getDate());
        events.push({ type: "anniversary", date: occ, user, years });
      }
    });

    events.sort((a, b) => a.date.getDate() - b.date.getDate());

    return {
      activeCount: active.length,
      inactiveCount: staff.length - active.length,
      newHiresThisMonth: newHires,
      departmentData: deptData,
      genderData: genData,
      upcomingEvents: events,
    };
  }, [staff]);

  const ChartContainer = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-lg h-[360px] flex flex-col">
      <h3 className="font-bold text-xl text-gray-900 mb-5">{title}</h3>
      <div className="flex-grow">{children}</div>
    </div>
  );

  return (
    <div className="space-y-8 p-6 bg-gradient-to-b from-gray-50 to-white rounded-3xl">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Tổng số nhân sự"
          value={staff.length}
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

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-8">
          <ChartContainer title="Phân bổ nhân sự theo vai trò">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={departmentData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={90}
                  dataKey="value"
                  nameKey="name"
                >
                  {departmentData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => `${value} nhân sự`} />
                <Legend iconSize={12} verticalAlign="bottom" height={40} />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>

          <ChartContainer title="Phân bổ theo giới tính">
            {genderData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={genderData}
                  layout="vertical"
                  margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis type="number" stroke="#6b7280" />
                  <YAxis
                    dataKey="name"
                    type="category"
                    width={80}
                    stroke="#6b7280"
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(236, 253, 245, 0.5)" }}
                    formatter={(value) => `${value} nhân sự`}
                  />
                  <Bar dataKey="count" name="Số lượng" barSize={24}>
                    {genderData.map((entry, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center py-10 text-gray-500">
                Không có dữ liệu giới tính.
              </div>
            )}
          </ChartContainer>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-lg h-full">
            <h3 className="font-bold text-xl text-gray-900 mb-5">
              Sự kiện sắp tới (
              {new Date().toLocaleDateString("vi-VN", { month: "long" })})
            </h3>
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-3 scrollbar-thin scrollbar-thumb-gray-400 scrollbar-track-gray-100">
              {upcomingEvents.length > 0 ? (
                upcomingEvents.map((event, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors duration-200"
                  >
                    <div
                      className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${
                        event.type === "birthday"
                          ? "bg-pink-100 text-pink-600"
                          : "bg-amber-100 text-amber-600"
                      } shadow-sm`}
                    >
                      {event.type === "birthday" ? (
                        <Cake size={20} />
                      ) : (
                        <Sparkles size={20} />
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-base text-gray-900">
                        {event.user.name}
                      </p>
                      <p className="text-sm text-gray-600">
                        {event.type === "birthday"
                          ? `Sinh nhật, ${event.date.toLocaleDateString(
                              "vi-VN",
                              { day: "2-digit", month: "2-digit" }
                            )}`
                          : `Kỷ niệm ${
                              event.years
                            } năm, ${event.date.toLocaleDateString("vi-VN", {
                              day: "2-digit",
                              month: "2-digit",
                            })}`}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-gray-500 font-medium">
                  <p>Không có sự kiện nào trong tháng này.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HROverviewPage;
