import React, { useMemo, useEffect, useState } from "react";
import {
  GraduationCap,
  Clock,
  BarChart3,
  Bell,
  CheckSquare,
  FileText,
  ClipboardCheck,
  BookOpen,
  Mail,
  Phone,
  School,
  Loader2,
  CheckCircle2,
  Users,
  Megaphone,
  Calendar,
  X,
  Trash2,
  Check,
  ChevronRight,
} from "lucide-react";
import { User, ClassInfo, AttendanceRecord, ScheduleParser } from "../../types";
import notificationService from "../../services/notificationService";
import ProfileViewModal from "./ProfileViewModal.tsx";

interface NotificationRaw {
  id?: number | string;
  title?: string;
  body?: string;
  created_at?: string | null;
  createdAt?: string | null;
  timeAgo?: string | null;
  icon?: string | null;
  color?: string | null;
  read?: boolean;
  type?: string;
  meta?: any;
  [k: string]: any;
}

interface PersonalDashboardPageProps {
  currentUser: User | null;
  classes: ClassInfo[];
  attendanceHistory: AttendanceRecord[];
  onViewProfile: () => void;
  onOpenLeaveForm: () => void;
}

const getInitials = (name: string): string => {
  if (!name) return "NN";
  return name
    .split(" ")
    .filter(word => word.length > 0)
    .map(word => word[0])
    .join("")
    .slice(0, 3)
    .toUpperCase();
};

const getDefaultAvatar = (name: string) => {
  const initials = getInitials(name);
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(initials)}&background=e2e8f0&color=4a5568&size=128`;
};

export const PersonalDashboardPage = ({
  currentUser,
  classes = [],
  attendanceHistory = [],
  onViewProfile,
  onOpenLeaveForm,
}: PersonalDashboardPageProps) => {
  if (!currentUser) {
    return (
      <div className="flex flex-col items-center justify-center h-64 bg-gradient-to-br from-white to-gray-50 rounded-3xl border border-gray-100 shadow-lg">
        <Loader2 className="animate-spin text-emerald-500" size={36} />
        <p className="mt-4 text-gray-600 font-medium text-lg">Đang tải dữ liệu người dùng...</p>
      </div>
    );
  }

  const [notifications, setNotifications] = useState<NotificationRaw[] | null>(null);
  const [notifLoading, setNotifLoading] = useState(false);
  const [notifFilter, setNotifFilter] = useState<"all" | "unread" | "tasks">("all");

  useEffect(() => {
    const load = async () => {
      if (!currentUser?.id) return setNotifications([]);
      setNotifLoading(true);
      try {
        const data = await notificationService.getNotificationsForUser(currentUser.id);
        const arr = Array.isArray(data) ? data : (data?.rows || []);
        setNotifications(
          (arr || []).map((n: any) => ({
            id: n.id ?? n._id ?? `${n.title ?? "notif"}-${Math.random()}`,
            title: n.title ?? n.name ?? "Thông báo",
            body: n.body ?? n.message ?? n.description ?? "",
            created_at: n.created_at ?? n.createdAt ?? n.date ?? null,
            timeAgo: n.timeAgo ?? null,
            icon: n.icon ?? null,
            color: n.color ?? (n.type === "warning" ? "bg-yellow-300" : "bg-gray-200"),
            read: typeof n.read === "boolean" ? n.read : false,
            type: n.type ?? "info",
            meta: n.meta ?? null,
            raw: n,
          }))
        );
      } catch (err) {
        console.error("Lỗi khi tải notifications:", err);
        setNotifications([]);
      } finally {
        setNotifLoading(false);
      }
    };
    load();
  }, [currentUser]);

  const markAsRead = (id: string | number) => {
    setNotifications((prev) =>
      prev?.map((n) => (n.id === id ? { ...n, read: true } : n)) ?? []
    );
    try {
      notificationService.markRead(String(id)).catch((e) => console.warn("markRead failed:", e));
    } catch {}
  };

  const dismissNotification = (id: string | number) => {
    setNotifications((prev) => (prev ? prev.filter((n) => n.id !== id) : []));
    try {
      notificationService.dismiss(String(id)).catch((e) => console.warn("dismiss failed:", e));
    } catch {}
  };

  const markAllRead = () => {
    setNotifications((prev) => prev?.map((n) => ({ ...n, read: true })) ?? []);
    try {
      notificationService.markAllRead(currentUser?.id).catch((e) => console.warn("markAllRead failed:", e));
    } catch {}
  };

  const addQuickTask = (title: string) => {
    const newNotif: NotificationRaw = {
      id: `local-${Date.now()}`,
      title,
      body: "",
      created_at: new Date().toISOString(),
      read: false,
      type: "task",
      color: "bg-blue-100",
    };
    setNotifications((prev) => [newNotif, ...(prev || [])]);
  };

  const formatTimeFromMinutes = (maybeVal?: number | null | undefined) => {
    if (maybeVal == null) return "";
    const num = Number(maybeVal);
    if (Number.isNaN(num)) return "";
    if (num >= 0 && num < 24 * 60) {
      const hours = Math.floor(num / 60).toString().padStart(2, "0");
      const minutes = (num % 60).toString().padStart(2, "0");
      return `${hours}:${minutes}`;
    }
    const asDate = num > 1e12 ? new Date(num) : new Date(num * 1000);
    if (isNaN(asDate.getTime())) return "";
    return asDate.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  };

  const today = new Date();
  const todayDayIndex = today.getDay();

  const todaysClasses = useMemo(() => {
    return classes
      .map((cls) => {
        let parsed: any = null;
        try {
          parsed = ScheduleParser.parse(cls.schedule);
        } catch (e) {
          parsed = null;
        }
        return { cls, parsed };
      })
      .filter(({ cls, parsed }) => {
        const isParticipant = cls.teacher === currentUser.name || cls.ta === currentUser.name;
        if (!isParticipant) return false;
        if (!parsed || !Array.isArray(parsed.days)) return false;
        return parsed.days.includes(todayDayIndex);
      })
      .map(({ cls, parsed }) => {
        const timeRange = parsed?.timeRange ?? null;
        const startLabel = timeRange ? formatTimeFromMinutes(timeRange.start) : "";
        const endLabel = timeRange ? formatTimeFromMinutes(timeRange.end) : "";
        return {
          ...cls,
          timeRange,
          startLabel,
          endLabel,
          parsed,
        };
      })
      .filter((cls) => !!cls.timeRange)
      .sort((a, b) => {
        const aStart = typeof a.timeRange?.start === "number" ? a.timeRange.start : Date.parse(String(a.timeRange?.start) || "0");
        const bStart = typeof b.timeRange?.start === "number" ? b.timeRange.start : Date.parse(String(b.timeRange?.start) || "0");
        return aStart - bStart;
      });
  }, [classes, currentUser, todayDayIndex]);

  const todaysSummary = useMemo(() => {
    const count = todaysClasses.length;
    const totalStudents = todaysClasses.reduce((sum, c) => sum + (c.students?.length || 0), 0);
    return { count, totalStudents };
  }, [todaysClasses]);

  const userStats = useMemo(() => {
    if (!currentUser) return null;

    const userClasses = classes.filter((c) => c.teacher === currentUser.name || c.ta === currentUser.name);
    const activeClasses = userClasses.filter((c) => c.status === "Đang diễn ra");
    const activeClassCodes = new Set(activeClasses.map((c) => c.classCode));

    const teachingHoursThisMonth = activeClasses.length * 1.5 * 8;

    const currentMonthStr = new Date().toISOString().slice(0, 7);
    const relevantHistory = attendanceHistory.filter(
      (rec) => activeClassCodes.has(rec.classCode) && String(rec.date).startsWith(currentMonthStr)
    );

    const totalPresent = relevantHistory.filter((r) => String(r.status).toLowerCase().startsWith("p") || String(r.status).toLowerCase().includes("late")).length;
    const totalSessions = relevantHistory.length;
    const avgAttendance = totalSessions > 0 ? `${Math.round((totalPresent / totalSessions) * 100)}%` : "N/A";

    return {
      activeClassCount: activeClasses.length,
      teachingHours: String(Math.round(teachingHoursThisMonth)),
      avgAttendanceRate: avgAttendance,
    };
  }, [currentUser, classes, attendanceHistory]);

  const StatCard = ({
    icon: Icon,
    label,
    value,
    color,
  }: {
    icon: React.ElementType;
    label: string;
    value: string | number;
    color: string;
  }) => (
    <div className="flex items-center p-5 bg-white rounded-2xl border border-gray-100 shadow-md hover:shadow-lg transition-shadow duration-300">
      <div className={`p-4 rounded-xl ${color} shadow-sm`}>
        <Icon size={24} className="text-white" />
      </div>
      <div className="ml-5">
        <p className="text-sm text-gray-500 font-semibold uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      </div>
    </div>
  );

  const formattedStartDate =
    currentUser.startDate && !Number.isNaN(new Date(currentUser.startDate).getTime())
      ? new Date(currentUser.startDate).toLocaleDateString("vi-VN")
      : "—";

  const computeTimeAgo = (isoOrDate?: string | null) => {
    if (!isoOrDate) return "";
    try {
      const d = new Date(isoOrDate);
      const diff = Date.now() - d.getTime();
      const mins = Math.floor(diff / 60000);
      if (mins < 1) return "vừa xong";
      if (mins < 60) return `${mins} phút trước`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours} giờ trước`;
      const days = Math.floor(hours / 24);
      return `${days} ngày trước`;
    } catch {
      return "";
    }
  };

  const filteredNotifications = useMemo(() => {
    if (!notifications) return [];
    if (notifFilter === "all") return notifications;
    if (notifFilter === "unread") return notifications.filter((n) => !n.read);
    if (notifFilter === "tasks") return notifications.filter((n) => n.type === "task");
    return notifications;
  }, [notifications, notifFilter]);

  return (
    <div className="space-y-8 p-6 bg-gradient-to-b from-gray-50 to-white min-h-screen">
      <div>
        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">
          Chào mừng trở lại, {currentUser.name.split(" ").slice(-1).join(" ")}!
        </h1>
        <p className="text-gray-500 mt-2 text-lg font-medium">
          Đây là không gian làm việc của bạn, chúc bạn một ngày làm việc hiệu quả.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {userStats &&
            (currentUser.role === "TEACHER" ||
              currentUser.role === "TA" ||
              currentUser.role === "ACADEMIC") && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatCard icon={GraduationCap} label="Lớp đang dạy" value={userStats.activeClassCount} color="bg-indigo-600" />
                <StatCard icon={Clock} label="Giờ dạy (tháng)" value={userStats.teachingHours} color="bg-purple-600" />
                <StatCard icon={BarChart3} label="Chuyên cần TB" value={userStats.avgAttendanceRate} color="bg-emerald-600" />
              </div>
            )}

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-xl text-gray-900 flex items-center gap-3">
                <Calendar size={20} className="text-emerald-600" /> Lịch làm việc hôm nay
              </h3>
              <div className="text-sm text-gray-400 font-medium">{today.toLocaleDateString("vi-VN")}</div>
            </div>

            {todaysClasses.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                  <div className="px-4 py-2 bg-emerald-50 rounded-xl border border-emerald-100 font-semibold text-emerald-700">
                    Buổi hôm nay: <span className="ml-2 font-bold">{todaysSummary.count}</span>
                  </div>
                  <div className="px-4 py-2 bg-gray-50 rounded-xl border border-gray-100 font-semibold">
                    Tổng học viên: <span className="ml-2 font-bold">{todaysSummary.totalStudents}</span>
                  </div>
                  <div className="ml-auto text-xs text-gray-400">Bạn có thể thao tác nhanh trên từng buổi</div>
                </div>

                {todaysClasses.map((cls) => (
                  <div key={cls.classCode} className="flex items-center gap-5 p-4 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-300">
                    <div className="flex flex-col items-center justify-center bg-emerald-50 px-4 py-2 rounded-xl">
                      <span className="font-bold text-lg text-emerald-700">{cls.startLabel}</span>
                      <span className="text-xs text-gray-500">đến {cls.endLabel}</span>
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-lg text-gray-900 truncate">{cls.courseName} <span className="text-sm text-gray-500">· <span className="font-mono">{cls.classCode}</span></span></p>
                      <p className="text-sm text-gray-600 truncate">Vai trò: {cls.teacher === currentUser.name ? "Giáo viên" : "Trợ giảng"} • Sĩ số: {cls.students?.length ?? 0}/{cls.maxStudents}</p>
                      {cls.parsed?.location && <p className="text-xs text-gray-500 mt-1">Địa điểm: {cls.parsed.location}</p>}
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent("attendance:open", { detail: { classCode: cls.classCode, date: new Date().toISOString().slice(0,10) } }));
                        }}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm flex items-center gap-2 hover:bg-emerald-700 transition-colors duration-200"
                      >
                        <CheckSquare size={16} /> Điểm danh
                      </button>

                      <button
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent("class:open", { detail: { classCode: cls.classCode } }));
                        }}
                        className="px-4 py-2 bg-gray-100 text-gray-800 rounded-xl text-sm flex items-center gap-2 hover:bg-gray-200 transition-colors duration-200"
                      >
                        <FileText size={16} /> Ghi chú
                      </button>

                      <button
                        title="Xem lớp"
                        onClick={() => {
                          window.dispatchEvent(new CustomEvent("class:detail", { detail: { classCode: cls.classCode } }));
                        }}
                        className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200"
                      >
                        <ChevronRight size={20} className="text-gray-600" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-2xl">
                <div className="text-2xl font-semibold text-gray-700 mb-3">Bạn không có lịch làm việc nào hôm nay.</div>
                <p className="text-sm mb-6">Hãy tận hưởng một ngày tuyệt vời nhé!</p>
                <div className="flex items-center justify-center gap-4">
                  <button
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent("nav:goto", { detail: { href: "/academic/classes" } }));
                    }}
                    className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors duration-200 font-semibold"
                  >
                    Xem lịch lớp
                  </button>
                  <button
                    onClick={() => {
                      onOpenLeaveForm();
                    }}
                    className="px-5 py-2.5 bg-gray-100 text-gray-800 rounded-xl hover:bg-gray-200 transition-colors duration-200 font-semibold"
                  >
                    Xin nghỉ / Thông báo vắng
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-lg">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-xl text-gray-900 flex items-center gap-3">
                <Bell size={20} className="text-emerald-600" /> Thông báo & Nhiệm vụ
              </h3>

              <div className="flex items-center gap-3">
                <div className="text-sm text-gray-400 font-medium">
                  {notifications ? `${notifications.filter(n => !n.read).length} chưa đọc` : ""}
                </div>
                <button
                  title="Đánh dấu tất cả đã đọc"
                  onClick={markAllRead}
                  className="text-sm px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors duration-200"
                >
                  Đánh dấu đã đọc
                </button>
                <div className="ml-3 border-l pl-3">
                  <select
                    value={notifFilter}
                    onChange={(e) => setNotifFilter(e.target.value as any)}
                    className="text-sm bg-white border border-gray-100 rounded-xl px-3 py-1.5 outline-none focus:ring-2 focus:ring-emerald-500 transition-colors duration-200"
                  >
                    <option value="all">Tất cả</option>
                    <option value="unread">Chưa đọc</option>
                    <option value="tasks">Nhiệm vụ</option>
                  </select>
                </div>
              </div>
            </div>

            {notifLoading ? (
              <div className="text-center py-10">
                <Loader2 className="animate-spin mx-auto text-emerald-600" size={36} />
                <p className="text-sm text-gray-500 mt-3 font-medium">Đang tải thông báo...</p>
              </div>
            ) : (
              <div className="space-y-4">
                {(!notifications || notifications.length === 0) && (
                  <div className="text-center py-10 text-gray-500 bg-gray-50 rounded-2xl">
                    <p className="font-semibold text-lg text-gray-700">Không có thông báo mới.</p>
                    <p className="text-sm mt-2">Bạn đã cập nhật tất cả thông báo gần đây.</p>
                    <div className="mt-5 flex justify-center gap-3">
                      <button
                        onClick={() => {
                          const title = prompt("Tiêu đề nhiệm vụ nhanh:");
                          if (title) addQuickTask(title);
                        }}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors duration-200 text-sm font-semibold"
                      >
                        Thêm nhiệm vụ nhanh
                      </button>
                      <button
                        onClick={() => window.dispatchEvent(new CustomEvent("nav:goto", { detail: { href: "/notifications" } }))}
                        className="px-4 py-2 bg-gray-100 text-gray-800 rounded-xl hover:bg-gray-200 transition-colors duration-200 text-sm font-semibold"
                      >
                        Xem lịch sử thông báo
                      </button>
                    </div>
                  </div>
                )}

                {filteredNotifications.map((notif) => (
                  <div key={String(notif.id)} className={`flex items-start gap-4 p-4 rounded-2xl border ${notif.read ? "bg-white border-gray-100" : "bg-emerald-50 border-emerald-100"} shadow-sm hover:shadow-md transition-shadow duration-300`}>
                    <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${notif.color || "bg-gray-200"} shadow-sm`}>
                      <Bell size={18} className="text-gray-700" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start gap-3">
                        <div className="text-base font-semibold text-gray-900 truncate">{notif.title}</div>
                        <div className="ml-auto text-xs text-gray-400">{notif.timeAgo || computeTimeAgo(notif.created_at)}</div>
                      </div>
                      <div className="text-sm text-gray-600 mt-1 line-clamp-2">
                        {notif.body || <span className="text-gray-400 italic">Không có nội dung</span>}
                      </div>

                      {notif.type === "task" && (
                        <div className="mt-3 flex items-center gap-3">
                          <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                            <input
                              type="checkbox"
                              checked={!!notif.read}
                              onChange={() => {
                                if (!notif.read) markAsRead(notif.id!);
                              }}
                              className="h-5 w-5 text-emerald-600 focus:ring-emerald-500"
                            />
                            <span>Hoàn thành</span>
                          </label>
                          <button
                            onClick={() => dismissNotification(notif.id!)}
                            className="text-sm px-3 py-1.5 rounded-xl bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 transition-colors duration-200"
                          >
                            <Trash2 size={14} /> Xóa
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-2 ml-3">
                      {!notif.read && (
                        <button
                          onClick={() => markAsRead(notif.id!)}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-sm hover:bg-emerald-700 transition-colors duration-200"
                        >
                          Đọc
                        </button>
                      )}
                      <button
                        onClick={() => dismissNotification(notif.id!)}
                        className="p-2 rounded-full hover:bg-gray-100 transition-colors duration-200"
                        title="Bỏ qua"
                      >
                        <X size={16} className="text-gray-500" />
                      </button>
                    </div>
                  </div>
                ))}

                {notifications && notifications.length > 0 && (
                  <div className="pt-3 border-t mt-3 flex items-center justify-between">
                    <div className="text-sm text-gray-500">{notifications.length} thông báo</div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          setNotifications((prev) => (prev ? prev.sort((a,b) => (a.read === b.read ? 0 : a.read ? 1 : -1)) : prev));
                        }}
                        className="text-sm px-3 py-1.5 rounded-xl bg-gray-50 border border-gray-100 hover:bg-gray-100 transition-colors duration-200"
                      >
                        Sắp xếp: chưa đọc lên đầu
                      </button>
                      <button
                        onClick={() => window.dispatchEvent(new CustomEvent("nav:goto", { detail: { href: "/notifications" } }))}
                        className="text-sm px-3 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors duration-200"
                      >
                        Xem tất cả
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8 self-start">
          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-lg">
            <div className="flex flex-col items-center">
              <img
                src={currentUser.profilePictureUrl || getDefaultAvatar(currentUser.name)}
                alt={currentUser.name}
                onError={(e) => ((e.target as HTMLImageElement).src = getDefaultAvatar(currentUser.name))}
                className="w-28 h-28 rounded-full object-cover border-4 border-emerald-100 shadow-md"
              />
              <h3 className="mt-4 text-2xl font-bold text-gray-900">{currentUser.name}</h3>
              <p className="text-sm text-gray-500 font-medium">{currentUser.position || "—"}</p>
              <span className="mt-3 px-4 py-1.5 text-sm font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">{currentUser.role}</span>
            </div>
            <div className="mt-6 border-t pt-5 space-y-4 text-sm">
              <div className="flex items-center gap-3 text-gray-700">
                <Mail size={18} className="text-gray-400" />
                <span>{currentUser.email}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700">
                <Phone size={18} className="text-gray-400" />
                <span>{currentUser.phone || "—"}</span>
              </div>
              <div className="flex items-center gap-3 text-gray-700">
                <School size={18} className="text-gray-400" />
                <span>Ngày vào làm: {formattedStartDate}</span>
              </div>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button onClick={onViewProfile} className="w-full bg-emerald-600 text-white py-2.5 font-semibold rounded-xl hover:bg-emerald-700 transition-colors duration-200">Xem hồ sơ đầy đủ</button>
              <button onClick={() => window.dispatchEvent(new CustomEvent("nav:goto", { detail: { href: "/hr/attendance" } }))} className="w-full bg-gray-100 text-gray-800 py-2.5 font-semibold rounded-xl hover:bg-gray-200 transition-colors duration-200">Chấm công</button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-lg">
            <h3 className="font-bold text-xl text-gray-900 mb-5">Truy cập nhanh</h3>
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => window.dispatchEvent(new CustomEvent("attendance:open", { detail: {} }))} className="flex flex-col items-center justify-center p-4 bg-gray-50 hover:bg-emerald-100 rounded-xl transition-colors duration-200">
                <CheckSquare className="text-emerald-600 mb-2" size={24} />
                <span className="text-sm font-semibold text-gray-700 text-center">Điểm danh</span>
              </button>
              <button onClick={() => window.dispatchEvent(new CustomEvent("nav:goto", { detail: { href: "/finance/payroll" } }))} className="flex flex-col items-center justify-center p-4 bg-gray-50 hover:bg-indigo-100 rounded-xl transition-colors duration-200">
                <FileText className="text-indigo-600 mb-2" size={24} />
                <span className="text-sm font-semibold text-gray-700 text-center">Bảng lương</span>
              </button>
              <button onClick={onOpenLeaveForm} className="flex flex-col items-center justify-center p-4 bg-gray-50 hover:bg-yellow-100 rounded-xl transition-colors duration-200">
                <ClipboardCheck className="text-yellow-600 mb-2" size={24} />
                <span className="text-sm font-semibold text-gray-700 text-center">Xin nghỉ</span>
              </button>
              <button onClick={() => window.dispatchEvent(new CustomEvent("resources:open", { detail: {} }))} className="flex flex-col items-center justify-center p-4 bg-gray-50 hover:bg-purple-100 rounded-xl transition-colors duration-200">
                <BookOpen className="text-purple-600 mb-2" size={24} />
                <span className="text-sm font-semibold text-gray-700 text-center">Tài nguyên</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonalDashboardPage;