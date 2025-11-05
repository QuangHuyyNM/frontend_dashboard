// src/pages/RTEDashboard.tsx
import React, { useEffect, useMemo, useState } from "react";
import { Bell, Shield, Settings, Loader2 } from "lucide-react";
import {
  AttendanceStatus,
  AttendanceRecord,
  ClassForAttendance,
  ClassInfo,
  Course,
  Lead,
  LeaveRequest,
  Payslip,
  Role,
  sections,
  StaffAttendanceRecord,
  Student,
  User,
  WaitingListEntry,
  rolePermissions,
  Invoice,
  Payment,
  Expense,
} from "../types";
import {
  hasPermissions,
  inAllowedRoles,
  filterSectionsForUser,
} from "../utils/rbac";

import { getAuthToken } from "../services/axiosClient";
import Sidebar from "../components/dashboard/Sidebar";
import { PersonalDashboardPage } from "../components/dashboard/PersonalDashboardPage";
import { CEOOverviewSection } from "../components/dashboard/CEOOverviewSection";
import { DummyPage } from "../components/dashboard/DummyPage";
import { TeachingLogsPage } from "../components/dashboard/TeachingLogsPage";
import { LeaveRequestPage } from "../components/dashboard/LeaveRequestPage";
import { TeacherAttendancePage } from "../components/dashboard/TeacherAttendancePage";
import { AttendancePage } from "../components/dashboard/AttendancePage";
import { AttendanceReportPage } from "../components/dashboard/AttendanceReportPage";
import { HROverviewPage } from "../components/dashboard/HROverviewPage";
import { HREmployeesPage } from "../components/dashboard/HREmployeesPage";
import { CoursesPage } from "../components/dashboard/CoursesPage";
import { ClassesAndTimetablePage } from "../components/dashboard/ClassesAndTimetablePage";
import { CRMLeadsPage } from "../components/dashboard/CRMLeadsPage";

import { Modal } from "../components/common/Modal";
import { Section } from "../components/common/Section";
import AdminReportsPage from "../components/dashboard/AdminReportsPage";
import ResourcesPage from "../components/dashboard/ResourcesPage";

import { FinanceOverviewPage } from "../components/dashboard/FinanceOverviewPage";
import { InvoicesPage } from "../components/dashboard/InvoicesPage";
import { AccountsReceivablePage } from "../components/dashboard/AccountsReceivablePage";
import { ExpensesPage } from "../components/dashboard/ExpensesPage";
import { PayrollPage } from "../components/dashboard/PayrollPage";

import EmployeeDetailModal from "../components/modals/EmployeeDetailModal";
import EmployeeEditModal from "../components/modals/EmployeeEditModal";
import EmployeeDeleteModal from "../components/modals/EmployeeDeleteModal";
import EmployeeAddModal from "../components/modals/EmployeeAddModal";
import ClassEditModal from "../components/modals/ClassEditModal";
import ClassDetailModal from "../components/modals/ClassDetailModal";
import ClassTransferModal from "../components/modals/ClassTransferModal";
import LeadAddModal from "../components/modals/LeadAddModal";
import LeaveRequestFormModal from "../components/modals/LeaveRequestFormModal";
import LeaveRequestDetailModal from "../components/modals/LeaveRequestDetailModal";
import SettingsGeneralPage from "../components/settings/SettingsGeneralPage";
import RBACPage from "../components/settings/RBACPage";
import { RecruitmentPage } from "../components/dashboard/RecruitmentPage";
import FinanceInvoicesPage from "../components/dashboard/FinanceInvoicesPage";
import { QAPage } from "../components/dashboard/QAPage";
import { AdmissionsSchedulePage } from "../components/dashboard/AdmissionsSchedulePage";

// IMPORTANT: use shared axios client that reads accessToken from localStorage
import api from "../services/axiosClient";
import TeachingLogsContainer from "./TeachingLogsContainer";

// notifications service wrapper (assumes file exists)
import notificationService from "../services/notificationService";
import InvoiceDetailModal from "../components/modals/InvoiceDetailModal";
import { OffersPage } from "../components/dashboard/OffersPage";

interface RTEDashboardProps {
  loggedInUser: User;
  onLogout: () => void;
}

// helper: safe parse array (roles/permissions) returned from server (could be JSON string or array)
const safeParseArray = (v: any): any[] => {
  if (v == null) return [];
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    try {
      const p = JSON.parse(v);
      return Array.isArray(p) ? p : [];
    } catch (e) {
      return [];
    }
  }
  return [];
};

const mapEmployeeFromApi = (r: any): User => ({
  id: String(r.id),
  name: r.name,
  role: r.role as Role,
  position: r.position || "",
  email: r.email || "",
  phone: r.phone || "",
  startDate: r.start_date ? String(r.start_date).slice(0, 10) : "",
  status: r.status || "ACTIVE",
  dob: r.dob ? String(r.dob).slice(0, 10) : "",
  gender: r.gender || "Khác",
  bankAccountNumber: r.bank_account_number || "",
  bankName: r.bank_name || "",
  profilePictureUrl: r.profile_picture_url || "",
  profileFileUrl: r.profile_file_url || "",
  hourlyRate: r.hourly_rate ? Number(r.hourly_rate) : undefined,
  // map roles & permissions safely (server may return array or JSON string)
  roles: safeParseArray(r.roles),
  permissions: safeParseArray(r.permissions) as any,
});

const RTEDashboard: React.FC<RTEDashboardProps> = ({
  loggedInUser,
  onLogout,
}) => {
  const [isSidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [modalState, setModalState] = useState<{
    type: string | null;
    data: ClassInfo | null;
  }>({
    type: null,
    data: null,
  });

  // --- data states
  const [staffList, setStaffList] = useState<User[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [waitingList, setWaitingList] = useState<WaitingListEntry[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [attendanceClasses, setAttendanceClasses] = useState<
    ClassForAttendance[]
  >([]);
  const [attendanceHistory, setAttendanceHistory] = useState<
    AttendanceRecord[]
  >([]);
  const [staffAttendanceRecords, setStaffAttendanceRecords] = useState<
    StaffAttendanceRecord[]
  >([]);

  // Finance states
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payslips, setPayslips] = useState<Payslip[]>([]);

  // Leads: both full "leads" (used in lists) and "leadList" (used for selects / small lists)
  const [leads, setLeads] = useState<Lead[]>([]);
  const [leadList, setLeadList] = useState<Lead[]>([]);

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveLoading, setLeaveLoading] = useState<boolean>(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<User | null>(loggedInUser);
  const [activeSectionKey, setActiveSectionKey] = useState("admin");
  const [activeSubPageHref, setActiveSubPageHref] = useState("/overview");

  useEffect(() => {
    let mounted = true;

    const waitForToken = (timeoutMs = 3000, pollInterval = 100) =>
      new Promise<boolean>((resolve) => {
        try {
          const existing = getAuthToken();
          if (existing) return resolve(true);
        } catch (e) {
          // ignore
        }

        const start = Date.now();
        const timer = setInterval(() => {
          try {
            const t = getAuthToken();
            if (t) {
              clearInterval(timer);
              return resolve(true);
            }
          } catch (e) {
            // ignore
          }
          if (Date.now() - start > timeoutMs) {
            clearInterval(timer);
            return resolve(false);
          }
        }, pollInterval);
      });

    const loadAllInitialData = async () => {
      if (!mounted) return;
      setLoading(true);
      setError(null);
      try {
        // Request many endpoints in parallel. Adjust endpoints if your backend differs.
        const [
          empRes,
          stuRes,
          courseRes,
          classRes,
          classStudentsRes,
          attendanceRes,
          staffAttendanceRes,
          leadRes,
          leaveRes,
          payslipRes,
          invoiceRes,
          paymentRes,
          expenseRes,
        ] = await Promise.all([
          api.get("/employees"),
          api.get("/students"),
          api.get("/courses"),
          api.get("/classes"),
          api.get("/class-students"),
          api.get("/attendance"),
          api.get("/staff-attendance"),
          api.get("/leads", { params: { page: 1, limit: 1000 } }), // ensure full list for selects
          api.get("/leave-requests"),
          api.get("/payslips"),
          api.get("/finance/invoices", { params: { page: 1, limit: 1000 } }),
          api.get("/finance/payments", { params: { page: 1, limit: 1000 } }),
          api.get("/finance/expenses", { params: { page: 1, limit: 1000 } }),
        ]);

        if (!mounted) return;

        // Employees -> normalize to User[]
        const allEmployeesFromApi: User[] = (empRes.data || []).map(
          (e: any) => {
            try {
              return {
                id: String(e.id),
                name:
                  e.name || `${e.firstName || ""} ${e.lastName || ""}`.trim(),
                role: e.role || e.user_role || "STAFF",
                email: e.email || "",
                phone: e.phone || "",
                status: e.status || "ACTIVE",
              } as User;
            } catch {
              return {
                id: String(e.id || "unknown"),
                name: String(e.name || "Unknown"),
              } as User;
            }
          }
        );

        // Filter staff (exclude CEO from staffList if desired)
        const employees = allEmployeesFromApi.filter(
          (emp) => String(emp.role || "").toUpperCase() !== "CEO"
        );
        setStaffList(employees);

        // Students
        const studentsData: Student[] = (stuRes.data || []).map((s: any) => ({
          id: String(s.id),
          name: s.name || `${s.firstName || ""} ${s.lastName || ""}`.trim(),
          dob: s.dob ? String(s.dob).slice(0, 10) : "",
          phone: s.phone || "",
          profilePictureUrl: s.profile_picture_url || s.profilePictureUrl || "",
        }));
        setStudents(studentsData);

        // Courses
        const coursesData: Course[] = (courseRes.data || []).map((c: any) => ({
          id: String(c.id),
          name: c.name,
          description: c.description || "",
          target: (c as any).target || "",
          level: (c as any).level || undefined,
          category: (c as any).category || "",
          tuitionFee: Number(
            (c as any).tuitionFee || (c as any).tuition_fee || 0
          ),
          sessions: Number((c as any).sessions || 0),
        }));
        setCourses(coursesData);

        // class-students mapping
        const classStudentsRows: { class_code: string; student_id: string }[] =
          classStudentsRes.data || [];
        const classStudentsMap = new Map<string, string[]>();
        classStudentsRows.forEach((row) => {
          const arr = classStudentsMap.get(row.class_code) || [];
          arr.push(String(row.student_id));
          classStudentsMap.set(row.class_code, arr);
        });

        // build maps for quick lookup
        const employeesMap = new Map(employees.map((e) => [e.id, e]));
        const studentsMap = new Map(studentsData.map((s) => [s.id, s]));
        const coursesMap = new Map(coursesData.map((c) => [c.id, c]));

        // Classes
        const classesData: ClassInfo[] = (classRes.data || []).map((c: any) => {
          const studentIds = classStudentsMap.get(c.class_code) || [];
          const studentObjects = studentIds
            .map((id) => studentsMap.get(String(id)))
            .filter(Boolean) as Student[];
          return {
            classCode: c.class_code,
            courseName:
              coursesMap.get(String(c.course_id))?.name || String(c.course_id),
            teacher:
              employeesMap.get(String(c.teacher_id))?.name ||
              String(c.teacher_id) ||
              "",
            ta:
              employeesMap.get(String(c.ta_id))?.name || String(c.ta_id) || "",
            schedule: c.schedule || "",
            students: studentObjects,
            maxStudents: Number(c.max_students || c.maxStudents || 15),
            status: c.status || "Sắp khai giảng",
          } as ClassInfo;
        });
        setClasses(classesData);

        // Attendance records
        const attendanceRecords: AttendanceRecord[] = (
          attendanceRes.data || []
        ).map((r: any) => ({
          studentId: String(r.student_id),
          classCode: r.class_code,
          date: r.date ? String(r.date).slice(0, 10) : String(r.date || ""),
          status: r.status,
        }));
        setAttendanceHistory(attendanceRecords);

        // Attendance classes (for taking attendance)
        const attendanceClassesData: ClassForAttendance[] = (
          classRes.data || []
        ).map((c: any) => {
          const studentIds = classStudentsMap.get(c.class_code) || [];
          const studs = studentIds
            .map((id) => studentsMap.get(String(id)))
            .filter(Boolean) as Student[];
          const attStudents = studs.map((s) => ({
            id: s.id,
            name: s.name,
            profilePictureUrl: s.profilePictureUrl,
            attendanceStatus: "Not Set" as AttendanceStatus,
          }));
          return {
            id: `ATT_${c.class_code}_${new Date()
              .toISOString()
              .slice(0, 10)
              .replace(/-/g, "")}`,
            classCode: c.class_code,
            courseName:
              coursesMap.get(String(c.course_id))?.name || String(c.course_id),
            teacher:
              employeesMap.get(String(c.teacher_id))?.name ||
              String(c.teacher_id) ||
              "",
            date: new Date().toISOString().slice(0, 10),
            time: "",
            status: "Pending",
            students: attStudents,
          } as ClassForAttendance;
        });
        setAttendanceClasses(attendanceClassesData);

        const staffAttendanceData: StaffAttendanceRecord[] = (
          staffAttendanceRes.data || []
        ).map((r: any) => ({
          sessionId: r.session_id,
          status: r.status,
        }));
        setStaffAttendanceRecords(staffAttendanceData);

        // Leads: normalize and set both `leads` and `leadList` (so selects use leadList)
        const leadPayload = (leadRes && (leadRes.data ?? leadRes)) ?? [];
        const leadRows = Array.isArray(leadPayload)
          ? leadPayload
          : leadPayload.rows ?? [];
        const leadsData: Lead[] = (leadRows || []).map((r: any) => ({
          id: String(r.id),
          name:
            r.name || `${r.firstName || ""} ${r.lastName || ""}`.trim() || "",
          phone: r.phone || r.phone_number || "",
          source: r.source || "",
          assignedTo: r.assigned_to || r.assignedTo || "",
          status: r.status || "",
          lastContacted:
            r.last_contacted || r.lastContacted
              ? String(r.last_contacted || r.lastContacted).slice(0, 10)
              : "",
        }));
        setLeads(leadsData);
        // VERY IMPORTANT: populate leadList used by AdmissionsSchedulePage select
        setLeadList(leadsData);

        // Leave requests
        const leaveData: LeaveRequest[] = (leaveRes.data || []).map(
          (r: any) => ({
            id: String(r.id),
            employeeId: r.employee_id,
            employeeName:
              employeesMap.get(String(r.employee_id))?.name ||
              String(r.employee_id),
            employeeRole:
              (employeesMap.get(String(r.employee_id))?.role as Role) ||
              "TEACHER",
            leaveType: r.leave_type,
            startDate: r.start_date ? String(r.start_date).slice(0, 10) : "",
            endDate: r.end_date ? String(r.end_date).slice(0, 10) : "",
            reason: r.reason,
            status: r.status,
            requestedDate: r.requested_date
              ? String(r.requested_date).slice(0, 10)
              : "",
          })
        );
        setLeaveRequests(leaveData);

        // Payslips
        const payslipsData: Payslip[] = (
          payslipRes.data?.rows ||
          payslipRes.data ||
          []
        ).map((p: any) => ({
          payslipId: String(p.payslip_id || p.id),
          employeeId: p.employee_id,
          employeeName:
            employeesMap.get(String(p.employee_id))?.name ||
            String(p.employee_id),
          employeeRole:
            (employeesMap.get(String(p.employee_id))?.role as Role) ||
            "TEACHER",
          month: Number(p.month || 0),
          year: Number(p.year || 0),
          teachingSessions: Number(p.teaching_sessions || 0),
          teachingHours: Number(p.teaching_hours || 0),
          hourlyRate: Number(p.hourly_rate || 0),
          totalPay: Number(p.total_pay || 0),
          status: p.status,
        }));
        setPayslips(payslipsData);

        // Finance: invoices / payments / expenses
        const invoicesData: Invoice[] = (
          invoiceRes.data?.rows ||
          invoiceRes.data ||
          []
        ).map((i: any) => ({
          id: String(i.id),
          student_id: i.student_id || null,
          class_code: i.class_code || null,
          total_amount: Number(i.total_amount || 0),
          paid_amount: Number(i.paid_amount || 0),
          status: i.status || "UNPAID",
          issued_date: i.issued_date || null,
          due_date: i.due_date || null,
        }));
        setInvoices(invoicesData);

        const paymentsDataSource =
          paymentRes.data?.rows || paymentRes.data || [];
        const paymentsDataNormalized: Payment[] = paymentsDataSource.map(
          (p: any) => ({
            id: String(p.id),
            invoice_id: p.invoice_id,
            amount: Number(p.amount || 0),
            paid_at: p.paid_at,
            method: p.method,
          })
        );
        setPayments(paymentsDataNormalized);

        const expensesDataSource =
          expenseRes.data?.rows || expenseRes.data || [];
        const expensesDataNormalized: Expense[] = expensesDataSource.map(
          (e: any) => ({
            id: String(e.id),
            category: e.category,
            description: e.description,
            amount: Number(e.amount || 0),
            occurred_at: e.occurred_at,
          })
        );
        setExpenses(expensesDataNormalized);
      } catch (err: any) {
        console.error("Error loading initial data:", err);
        if (err?.response?.status === 401) {
          setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
        } else {
          setError(err?.message || "Lỗi khi tải dữ liệu từ server.");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    // entrypoint: chờ token trước khi gọi loadAllInitialData
    (async () => {
      const haveToken = await waitForToken(3000, 100); // đợi tối đa 3s (tùy chỉnh)
      if (!mounted) return;
      if (!haveToken) {
        // không có token: báo lỗi / không tự gọi API
        console.warn(
          "[RTEDashboard] accessToken không tồn tại sau 3s — skip initial load"
        );
        if (mounted) {
          setError("Bạn chưa đăng nhập. Vui lòng đăng nhập để tải dữ liệu.");
          setLoading(false);
        }
        return;
      }
      // có token: gọi fetch
      await loadAllInitialData();
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Listen for global staff updates (realtime/other components)
  useEffect(() => {
    const handler = (ev: any) => {
      try {
        const updated: User = ev?.detail;
        if (!updated || !updated.id) return;
        // normalize roles/permissions if server provided string
        updated.roles = safeParseArray(updated.roles);
        updated.permissions = safeParseArray(updated.permissions);
        setStaffList((prev) =>
          prev.map((s) => (s.id === updated.id ? { ...s, ...updated } : s))
        );
        if (currentUser && currentUser.id === updated.id) {
          setCurrentUser((cu) => ({ ...(cu || {}), ...updated }));
        }
      } catch (e) {
        console.warn("staff:updated handler error", e);
      }
    };
    window.addEventListener("staff:updated", handler as EventListener);
    return () =>
      window.removeEventListener("staff:updated", handler as EventListener);
  }, [currentUser]);

  // NEW: Function to reload expenses (for sync with ExpensesPage changes)
  const reloadExpenses = async () => {
    try {
      const res = await api.get("/finance/expenses", {
        params: { page: 1, limit: 1000 },
      });
      setExpenses(res.data?.rows || res.data || []);
    } catch (err) {
      console.error("Reload expenses failed:", err);
    }
  };

  // NEW: Listener for expenses:updated event
  useEffect(() => {
    window.addEventListener(
      "expenses:updated",
      reloadExpenses as EventListener
    );
    return () =>
      window.removeEventListener(
        "expenses:updated",
        reloadExpenses as EventListener
      );
  }, []);

  // if loggedInUser is not CEO, set default section
  useEffect(() => {
    if (loggedInUser.role !== "CEO") {
      setActiveSectionKey("general");
      setActiveSubPageHref("/my-dashboard");
    } else {
      const userSections = filterSectionsForUser(currentUser, sections);
      if (userSections.length > 0) {
        const firstSection = userSections[0];
        setActiveSectionKey(firstSection.key);
        if (firstSection.items.length > 0)
          setActiveSubPageHref(firstSection.items[0].href);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, loggedInUser.role]);

  const fetchLeaveRequests = async () => {
    try {
      setLeaveLoading(true);
      // <-- corrected endpoint: use "/leave-requests"
      const res = await api.get("/leave-requests"); // route có requireAuth; axiosClient nên có auth header
      setLeaveRequests(res.data || []);
    } catch (err) {
      console.error("Lỗi tải danh sách đơn nghỉ:", err);
    } finally {
      setLeaveLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaveRequests();

    // optional: listen to realtime events to refresh
    const onLeaveUpdated = (_e: Event) => {
      fetchLeaveRequests();
    };
    window.addEventListener("leave:updated", onLeaveUpdated as EventListener);

    return () => {
      window.removeEventListener(
        "leave:updated",
        onLeaveUpdated as EventListener
      );
    };
  }, []);

  // Unified handler for approving/denying leave requests (only one copy)
  const handleApproveOrDenyLeave = async (
    requestId: string,
    newStatus: "Đã duyệt" | "Bị từ chối"
  ) => {
    try {
      // optimistic UI update
      setLeaveRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: newStatus } : r))
      );

      // <-- corrected endpoint: use "/leave-requests"
      const res = await api.put(
        `/leave-requests/${encodeURIComponent(requestId)}`,
        { status: newStatus }
      );
      const updated = res.data;

      // replace with server value (joined employee fields) if provided
      if (updated) {
        setLeaveRequests((prev) =>
          prev.map((r) => (r.id === requestId ? updated : r))
        );
      }

      // dispatch event for other components
      window.dispatchEvent(
        new CustomEvent("leave:updated", {
          detail: { id: requestId, status: newStatus },
        })
      );

      // optional: show toast/alert
      alert(`✅ Đã cập nhật đơn: ${newStatus}`);
    } catch (err) {
      console.error("Lỗi khi cập nhật trạng thái đơn nghỉ:", err);
      // revert optimistic update: re-fetch to be safe
      try {
        await fetchLeaveRequests();
      } catch (e) {
        console.warn("Không thể reload danh sách đơn nghỉ sau khi lỗi:", e);
      }
      alert("❌ Cập nhật thất bại. Vui lòng thử lại.");
      // do not rethrow; UI already handled revert
    }
  };

  const classesForCurrentUser = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "TEACHER" || currentUser.role === "TA") {
      return classes.filter(
        (c) => c.teacher === currentUser.name || c.ta === currentUser.name
      );
    }
    return classes;
  }, [currentUser, classes]);

  const attendanceClassesForCurrentUser = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "TEACHER" || currentUser.role === "TA") {
      const userClassCodes = new Set(
        classesForCurrentUser.map((c) => c.classCode)
      );
      return attendanceClasses.filter((ac) => userClassCodes.has(ac.classCode));
    }
    return attendanceClasses;
  }, [currentUser, attendanceClasses, classesForCurrentUser]);

  const attendanceHistoryForCurrentUser = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === "TEACHER" || currentUser.role === "TA") {
      const userClassCodes = new Set(
        classesForCurrentUser.map((c) => c.classCode)
      );
      return attendanceHistory.filter((ah) => userClassCodes.has(ah.classCode));
    }
    return attendanceHistory;
  }, [currentUser, attendanceHistory, classesForCurrentUser]);

  // --- CRUD handlers ---

  const handleAddEmployee = async (newEmployee: User) => {
    try {
      const payload = {
        id: newEmployee.id,
        name: newEmployee.name,
        role: newEmployee.role,
        position: newEmployee.position,
        email: newEmployee.email,
        phone: newEmployee.phone,
        start_date: newEmployee.startDate,
        status: newEmployee.status,
        dob: newEmployee.dob,
        gender: newEmployee.gender,
        bank_account_number: newEmployee.bankAccountNumber,
        bank_name: newEmployee.bankName,
        profile_picture_url: newEmployee.profilePictureUrl,
        profile_file_url: newEmployee.profileFileUrl,
        hourly_rate: newEmployee.hourlyRate ?? 0,
        // allow optional roles/permissions on create (if provided by UI)
        roles: newEmployee.roles ?? undefined,
        permissions: newEmployee.permissions ?? undefined,
      };

      if (String(payload.role).toUpperCase() === "CEO") {
        throw new Error("Không thể tạo nhân sự với vai trò CEO từ giao diện.");
      }

      const res = await api.post("/employees", payload);
      const createdRaw = res.data || payload;
      const created = mapEmployeeFromApi(createdRaw);
      if ((created.role || "").toString().toUpperCase() === "CEO") {
      } else {
        setStaffList((prev) => [created, ...prev]);
      }
      setModalState({ type: null, data: null });
    } catch (err) {
      console.error("Lỗi thêm nhân viên:", err);
      throw err;
    }
  };

  const handleUpdateEmployee = async (updatedEmployee: User) => {
    try {
      if ((updatedEmployee.role || "").toString().toUpperCase() === "CEO") {
        throw new Error("Không thể gán vai trò CEO từ giao diện.");
      }

      const payload = {
        name: updatedEmployee.name,
        role: updatedEmployee.role,
        position: updatedEmployee.position,
        email: updatedEmployee.email,
        phone: updatedEmployee.phone,
        start_date: updatedEmployee.startDate,
        status: updatedEmployee.status,
        dob: updatedEmployee.dob,
        gender: updatedEmployee.gender,
        bank_account_number: updatedEmployee.bankAccountNumber,
        bank_name: updatedEmployee.bankName,
        profile_picture_url: updatedEmployee.profilePictureUrl,
        profile_file_url: updatedEmployee.profileFileUrl,
        hourly_rate: updatedEmployee.hourlyRate ?? 0,
      };
      await api.put(`/employees/${updatedEmployee.id}`, payload);
      setStaffList((prev) =>
        prev.map((emp) =>
          emp.id === updatedEmployee.id ? updatedEmployee : emp
        )
      );
      if (currentUser && updatedEmployee.id === currentUser.id)
        setCurrentUser(updatedEmployee);
      setModalState({ type: null, data: null });
    } catch (err) {
      console.error("Lỗi cập nhật nhân viên:", err);
      throw err;
    }
  };

  const handleConfirmDelete = async (password: string): Promise<boolean> => {
    const HR_DIRECTOR_PASSWORD = "password123";
    if (password !== HR_DIRECTOR_PASSWORD) return false;
    try {
      if (!modalState.data?.id) return false;
      const id = modalState.data.id;

      const target = staffList.find((s) => s.id === id);
      if (target && String(target.role || "").toUpperCase() === "CEO") {
        return false;
      }

      await api.delete(`/employees/${id}`);
      setStaffList((prev) => prev.filter((emp) => emp.id !== id));
      setModalState({ type: null, data: null });
      return true;
    } catch (err) {
      console.error("Lỗi xóa nhân viên:", err);
      return false;
    }
  };

  // cập nhật roles/permissions cho 1 nhân viên, callback được RBACPage gọi
  const handleUpdateEmployeeRoles = async (updatedUser: User) => {
    try {
      // call backend to persist — ensure backend accepts roles & permissions in payload
      const payload: any = {
        roles: updatedUser.roles ?? [updatedUser.role],
        permissions: updatedUser.permissions ?? [],
      };
      // try put; backend may accept /employees/:id and return the updated row
      const res = await api
        .put(`/employees/${encodeURIComponent(updatedUser.id)}`, payload)
        .catch((e) => {
          console.warn("PUT /employees returned error (caught):", e);
          return null;
        });

      // prefer server response if available (server returns full employee row with roles/permissions)
      const updatedFromServer = res?.data
        ? mapEmployeeFromApi(res.data)
        : {
            ...updatedUser,
            roles: updatedUser.roles ?? [updatedUser.role],
            permissions: updatedUser.permissions ?? [],
          };

      // ensure primary role is set (compatibility)
      if (
        updatedFromServer.roles &&
        updatedFromServer.roles.length > 0 &&
        (!updatedFromServer.role ||
          updatedFromServer.role !== updatedFromServer.roles[0])
      ) {
        updatedFromServer.role = updatedFromServer.roles[0];
      }

      // update local staffList
      setStaffList((prev) =>
        prev.map((s) =>
          s.id === updatedFromServer.id ? { ...s, ...updatedFromServer } : s
        )
      );

      // if currentUser changed, update currentUser too
      if (currentUser && currentUser.id === updatedFromServer.id) {
        setCurrentUser((cu) => ({ ...(cu || {}), ...updatedFromServer }));
      }

      // broadcast global event for other components if needed
      window.dispatchEvent(
        new CustomEvent("staff:updated", { detail: updatedFromServer })
      );
    } catch (err) {
      console.error("Lỗi khi cập nhật roles/permissions:", err);
      throw err;
    }
  };

  // ---------- Fix: handleAddClass (prevent double-post, support modal-created object) ----------
  const handleAddClass = async (
    newClassData: any,
    addedStudentIds: string[] = []
  ) => {
    /**
     * newClassData could be:
     * - an object already created by ClassAddModal (contains classCode/class_code etc) -> DO NOT POST AGAIN
     * - or a form-like object (no classCode) -> parent should POST to backend
     *
     * We handle both safely.
     */
    try {
      // If modal already created and returned server object (or we detect classCode), just integrate into local `classes`
      const isAlreadyCreated = Boolean(
        newClassData && (newClassData.classCode || newClassData.class_code)
      );
      if (isAlreadyCreated) {
        // Build ClassInfo shape defensively
        const createdRaw = newClassData;
        const classCode = createdRaw.classCode ?? createdRaw.class_code;
        const courseIdFromCreated =
          createdRaw.courseId ?? createdRaw.course_id ?? null;
        const courseNameFromCreated =
          createdRaw.courseName ?? createdRaw.course_name ?? null;
        const resolvedCourseName =
          courses.find((c) => c.id === courseIdFromCreated)?.name ??
          courseNameFromCreated ??
          String(courseIdFromCreated ?? "Unknown");

        const teacherName =
          createdRaw.teacher ??
          createdRaw.teacherName ??
          staffList.find(
            (s) => s.id === (createdRaw.teacherId ?? createdRaw.teacher_id)
          )?.name ??
          "";
        const taName =
          createdRaw.ta ??
          createdRaw.taName ??
          staffList.find((s) => s.id === (createdRaw.taId ?? createdRaw.ta_id))
            ?.name ??
          "";

        // resolve students: prefer addedStudentIds (from UI), fallback to studentIds returned
        const studentIdsList: string[] =
          Array.isArray(addedStudentIds) && addedStudentIds.length
            ? addedStudentIds
            : Array.isArray(createdRaw.studentIds) &&
              createdRaw.studentIds.length
            ? createdRaw.studentIds
            : [];

        const studentObjects: Student[] = studentIdsList.length
          ? (studentIdsList
              .map((id) => students.find((s) => s.id === id))
              .filter(Boolean) as Student[])
          : // fallback: if createdRaw has students array objects already
          Array.isArray(createdRaw.students)
          ? createdRaw.students.map((s: any) => ({
              id: String(s.id),
              name: s.name,
              dob: s.dob ?? "",
              phone: s.phone ?? "",
              profilePictureUrl: s.profilePictureUrl ?? "",
            }))
          : [];

        const classInfo: ClassInfo = {
          classCode: String(classCode),
          courseName: resolvedCourseName,
          teacher: teacherName || "",
          ta: taName || undefined,
          schedule: createdRaw.schedule ?? createdRaw.timetable ?? "",
          students: studentObjects,
          maxStudents: Number(
            createdRaw.maxStudents ?? createdRaw.max_students ?? 12
          ),
          status: createdRaw.status ?? "Sắp khai giảng",
          // notes not part of ClassInfo type in your types.ts — but if present, it's OK to keep in object elsewhere
        };

        // Prepend to classes if not exists
        setClasses((prev) => {
          if (prev.some((c) => c.classCode === classInfo.classCode))
            return prev;
          return [classInfo, ...prev];
        });

        // Remove these students from waiting list (if any)
        if (Array.isArray(studentIdsList) && studentIdsList.length) {
          setWaitingList((prev) =>
            prev.filter((entry) => !studentIdsList.includes(entry.studentId))
          );
        }

        // done (no server interaction because modal already did it)
        return;
      }

      // Otherwise, newClassData is likely only form values from parent -> post to backend
      // Normalize course id (support courseName if user passed name)
      const determineCourseId = () => {
        if (!newClassData) return null;
        if (newClassData.courseId) return newClassData.courseId;
        if (newClassData.course_id) return newClassData.course_id;
        if (newClassData.courseName) {
          const found = courses.find((c) => c.name === newClassData.courseName);
          if (found) return found.id;
          // if user accidentally sent courseName but backend expects id, try to send the name as-is
          return newClassData.courseName;
        }
        return null;
      };

      const payload = {
        course_id: determineCourseId(),
        teacher_id:
          staffList.find((s) => s.name === newClassData.teacher)?.id || null,
        ta_id:
          staffList.find((s) => s.name === (newClassData.ta || ""))?.id || null,
        schedule: newClassData.schedule,
        max_students: newClassData.maxStudents,
        status: "Sắp khai giảng",
      };

      // send to backend
      const res = await api.post("/classes", payload);

      // add student links if provided by caller
      const created = res.data;
      if (Array.isArray(addedStudentIds) && addedStudentIds.length) {
        await Promise.all(
          addedStudentIds.map((sid) =>
            api.post("/class-students", {
              class_code: created.class_code,
              student_id: sid,
            })
          )
        );
      }

      // refresh classes minimally (you already had code for that)
      const [classesRes, classStudentsRes] = await Promise.all([
        api.get("/classes"),
        api.get("/class-students"),
      ]);
      const classStudentsRows: { class_code: string; student_id: string }[] =
        classStudentsRes.data || [];
      const classStudentsMap = new Map<string, string[]>();
      classStudentsRows.forEach((row: any) => {
        const arr = classStudentsMap.get(row.class_code) || [];
        arr.push(row.student_id);
        classStudentsMap.set(row.class_code, arr);
      });
      const studentsMap = new Map(students.map((s) => [s.id, s]));
      const coursesMap = new Map(courses.map((c) => [c.id, c]));
      const employeesMap = new Map(staffList.map((e) => [e.id, e]));
      const classesData: ClassInfo[] = (classesRes.data || []).map((c: any) => {
        const studentIds = classStudentsMap.get(c.class_code) || [];
        const studentObjects = studentIds
          .map((id) => studentsMap.get(id))
          .filter(Boolean) as Student[];
        return {
          classCode: c.class_code,
          courseName: coursesMap.get(c.course_id)?.name || c.course_id,
          teacher: employeesMap.get(c.teacher_id)?.name || c.teacher_id || "",
          ta: employeesMap.get(c.ta_id)?.name || c.ta_id || "",
          schedule: c.schedule || "",
          students: studentObjects,
          maxStudents: Number(c.max_students || 15),
          status: c.status || "Sắp khai giảng",
        } as ClassInfo;
      });
      setClasses(classesData);
      setWaitingList((prev) =>
        prev.filter((entry) => !addedStudentIds.includes(entry.studentId))
      );
      setModalState({ type: null, data: null });
    } catch (err) {
      console.error("Lỗi thêm lớp:", err);
      // rethrow so callers (UI) can show the error if they awaited this
      throw err;
    }
  };

  // ✅ Code MỚI (đã sửa lỗi):
  const handleUpdateClass = async (updatedClass: ClassInfo) => {
    try {
      const res = await api.put(
        `/classes/${encodeURIComponent(updatedClass.classCode)}`,
        updatedClass
      );
      const savedClass = res.data;

      // Cập nhật danh sách lớp học
      setClasses((prev) =>
        prev.map((c) =>
          c.classCode === updatedClass.classCode
            ? { ...c, ...updatedClass, classCode: updatedClass.classCode }
            : c
        )
      );

      console.log("Đóng modal từ component cha sau khi lưu thành công");
      setModalState({ type: null, data: null });
    } catch (error) {
      console.error("Cập nhật lớp thất bại:", error);
      alert("Cập nhật lớp thất bại!");
    }
  };

  const handleAddStudentToClass = async (
    classCode: string,
    studentId: string
  ) => {
    try {
      await api.post("/class-students", {
        class_code: classCode,
        student_id: studentId,
      });
      setClasses((prev) =>
        prev.map((c) => {
          if (c.classCode === classCode && c.students.length < c.maxStudents) {
            if (c.students.some((s) => s.id === studentId)) return c;
            const studentToAdd = students.find((s) => s.id === studentId);
            if (!studentToAdd) return c;
            return { ...c, students: [...c.students, studentToAdd] };
          }
          return c;
        })
      );
    } catch (err) {
      console.error("Lỗi thêm học viên vào lớp:", err);
      throw err;
    }
  };

  const handleRemoveStudentFromClass = async (
    classCode: string,
    studentId: string
  ) => {
    try {
      await api.delete(`/class-students`, {
        data: { class_code: classCode, student_id: studentId },
      });
      setClasses((prev) =>
        prev.map((c) =>
          c.classCode === classCode
            ? { ...c, students: c.students.filter((s) => s.id !== studentId) }
            : c
        )
      );
    } catch (err) {
      console.error("Lỗi xóa học viên khỏi lớp:", err);
      throw err;
    }
  };

  const handleConfirmTransfer = async (
    studentId: string,
    fromClassCode: string,
    toClassCode: string
  ) => {
    try {
      await api.post("/class-students", {
        class_code: toClassCode,
        student_id: studentId,
      });
      await api.delete("/class-students", {
        data: { class_code: fromClassCode, student_id: studentId },
      });

      setClasses((prev) => {
        const prevMap = new Map(prev.map((c) => [c.classCode, { ...c }]));
        const from = prevMap.get(fromClassCode);
        const to = prevMap.get(toClassCode);
        const studentObj = students.find((s) => s.id === studentId);
        if (from) {
          from.students = from.students.filter((s) => s.id !== studentId);
          prevMap.set(fromClassCode, from);
        }
        if (to && studentObj) {
          if (
            !to.students.some((s) => s.id === studentId) &&
            to.students.length < to.maxStudents
          ) {
            to.students = [...to.students, studentObj];
            prevMap.set(toClassCode, to);
          }
        }
        return Array.from(prevMap.values());
      });
      setModalState({ type: null, data: null });
    } catch (err) {
      console.error("Lỗi chuyển lớp:", err);
      throw err;
    }
  };

  // ⚙️ Hàm cập nhật điểm danh — dùng axiosClient (api) + realtime update
  const handleUpdateAttendance = async (
    classData: any,
    records: Record<string, AttendanceStatus>
  ) => {
    try {
      // ✅ Kiểm tra dữ liệu hợp lệ
      if (!classData || !classData.classCode || !classData.date) {
        console.error("❌ Invalid class data:", classData);
        throw new Error("Invalid class data");
      }
      if (!records || Object.keys(records).length === 0) {
        console.warn("⚠️ Không có bản ghi điểm danh nào để lưu");
        return;
      }

      // 🔧 Chuẩn bị payload gửi lên server
      const payload = Object.entries(records).map(([student_id, status]) => ({
        student_id,
        class_code: classData.classCode,
        date: classData.date,
        status,
      }));

      console.log("📤 Gửi điểm danh lên server:", payload);

      // 🛰️ Gửi dữ liệu batch (một lần duy nhất)
      const response = await api.post("/attendance", payload);
      const savedRecords = response.data;
      console.log("✅ Server trả về:", savedRecords);

      // 🧠 Cập nhật dữ liệu điểm danh trong state (không cần reload)
      setAttendanceHistory((prev: any[]) => {
        const updated = [...prev];
        savedRecords.forEach((r: any) => {
          const idx = updated.findIndex(
            (x) =>
              x.student_id === r.student_id &&
              x.class_code === r.class_code &&
              x.date === r.date
          );
          if (idx !== -1) updated[idx] = r;
          else updated.push(r);
        });
        return updated;
      });

      // 🔁 Cập nhật trạng thái lớp trong danh sách (classForToday)
      setAttendanceClasses((prev: any[]) =>
        prev.map((cls) =>
          cls.classCode === classData.classCode
            ? {
                ...cls,
                status: "Completed",
                students: cls.students.map((stu: any) => ({
                  ...stu,
                  attendanceStatus: records[stu.id] ?? "Not Set",
                })),
              }
            : cls
        )
      );

      // 📡 Phát sự kiện realtime để các component khác nghe và tự refresh
      window.dispatchEvent(
        new CustomEvent("attendance:updated", {
          detail: { classCode: classData.classCode },
        })
      );

      // 🟢 Thông báo người dùng
      alert("✅ Điểm danh đã được lưu thành công!");
    } catch (err: any) {
      console.error("❌ Lỗi cập nhật điểm danh:", err);
      alert("❌ Lưu điểm danh thất bại. Vui lòng thử lại!");
    }
  };

  // replace existing handleUpdateStaffAttendance with this function in RTEDashboard.tsx (or equivalent)
  const handleUpdateStaffAttendance = async (
    sessionId: string,
    status: "PRESENT" | "ABSENT"
  ) => {
    try {
      if (!sessionId || !status) {
        console.warn("Thiếu sessionId hoặc status khi cập nhật chấm công:", {
          sessionId,
          status,
        });
        return;
      }

      // Try PUT first
      let response;
      try {
        response = await api.put(
          `/staff-attendance/${encodeURIComponent(sessionId)}`,
          { status }
        );
      } catch (putErr: any) {
        // If backend responds 400 (no row + cannot deduce), attempt to POST full payload
        if (putErr.response?.status === 400) {
          console.warn(
            "⚠️ PUT thất bại — thử tạo record mới qua POST /staff-attendance"
          );

          // parse sessionId typical format: YYYY-MM-DD-<class_code>-<employee_id...>
          const parts = sessionId.split("-");
          if (parts.length >= 4) {
            const date = parts.slice(0, 3).join("-");
            const class_code = parts[3];
            const employee_id = parts.slice(4).join("-"); // remainder
            const payload: any = {
              session_id: sessionId,
              status,
              date,
              class_code,
            };
            if (employee_id) payload.employee_id = employee_id;

            try {
              response = await api.post("/staff-attendance", payload);
              console.log(
                "✅ Đã tạo record staff_attendance mới:",
                response.data
              );
            } catch (postErr: any) {
              console.error(
                "❌ POST /staff-attendance cũng thất bại:",
                postErr
              );
              throw postErr;
            }
          } else {
            console.error(
              "❌ session_id không hợp lệ, không thể parse:",
              sessionId
            );
            throw putErr;
          }
        } else {
          // rethrow other errors (500, network)
          throw putErr;
        }
      }

      const updatedRecord = response?.data;
      console.log("✅ Cập nhật staff attendance thành công:", updatedRecord);

      // Update local state (assumes you have setStaffAttendanceRecords in scope)
      setStaffAttendanceRecords((prev) => {
        const exists = prev.some((r) => r.sessionId === sessionId);
        if (exists) {
          return prev.map((r) =>
            r.sessionId === sessionId ? { ...r, status } : r
          );
        } else {
          return [
            ...prev,
            {
              sessionId,
              status,
              employeeId: updatedRecord?.employee_id || "",
              date:
                updatedRecord?.date || new Date().toISOString().split("T")[0],
              classCode: updatedRecord?.class_code || "",
            },
          ];
        }
      });

      // Dispatch events for realtime updates
      try {
        window.dispatchEvent(
          new CustomEvent("staff-attendance:updated", {
            detail: { sessionId, status },
          })
        );
        window.dispatchEvent(
          new CustomEvent("attendance:updated", {
            detail: { sessionId, status },
          })
        );
      } catch (e) {
        console.warn("Không thể dispatch sự kiện realtime:", e);
      }

      console.info("✅ Cập nhật chấm công hoàn tất:", { sessionId, status });
    } catch (err) {
      console.error("❌ Lỗi cập nhật chấm công nhân viên:", err);
      // keep UI stable; parent caller (TeacherAttendancePage) shows alert if needed
    }
  };

  const handleRunPayroll = async (month: number, year: number) => {
    try {
      const res = await api
        .post("/payslips/run", { month, year })
        .catch(() => null);
      if (res && res.data) {
        setPayslips(res.data);
        return;
      }
      const SESSION_DURATION_HOURS = 1.5;
      const teachingStaff = staffList.filter(
        (s) => s.role === "TEACHER" || s.role === "TA"
      );
      const monthlyPayslips = teachingStaff.map((staff) => {
        const relevantRecords = staffAttendanceRecords.filter((r) => {
          const parts = r.sessionId.split("-");
          const sessionDate = parts[0];
          const sessionEmployeeId = parts[parts.length - 1];
          const recYear = Number(sessionDate.split("-")[0]);
          const recMonth = Number(sessionDate.split("-")[1]);
          return (
            recYear === year &&
            recMonth === month &&
            sessionEmployeeId === staff.id &&
            r.status === "PRESENT"
          );
        });
        const teachingSessions = relevantRecords.length;
        const teachingHours = teachingSessions * SESSION_DURATION_HOURS;
        const totalPay = teachingHours * (staff.hourlyRate || 0);
        return {
          payslipId: `PAY-${year}${month}-${staff.id}`,
          employeeId: staff.id,
          employeeName: staff.name,
          employeeRole: staff.role,
          month,
          year,
          teachingSessions,
          teachingHours,
          hourlyRate: staff.hourlyRate || 0,
          totalPay,
          status: "Chưa thanh toán" as "Chưa thanh toán" | "Đã thanh toán",
        } as Payslip;
      });
      setPayslips(monthlyPayslips);
    } catch (err) {
      console.error("Lỗi chạy payroll:", err);
      throw err;
    }
  };

  const handleAddLead = async (newLead: Lead) => {
    try {
      const payload = {
        id: newLead.id,
        name: newLead.name,
        phone: newLead.phone,
        source: newLead.source,
        assigned_to: newLead.assignedTo,
        status: newLead.status,
        last_contacted: newLead.lastContacted,
      };
      const res = await api.post("/leads", payload);
      setLeads((prev) => [res.data || newLead, ...prev]);
      setModalState({ type: null, data: null });
    } catch (err) {
      console.error("Lỗi thêm lead:", err);
      throw err;
    }
  };

  const handleAddLeaveRequest = async (
    requestData: Omit<
      LeaveRequest,
      | "id"
      | "employeeId"
      | "employeeName"
      | "employeeRole"
      | "status"
      | "requestedDate"
    >
  ) => {
    if (!currentUser) return;
    try {
      const newIdNumber = (
        leaveRequests.reduce(
          (max, req) => Math.max(max, Number(req.id.replace("LR", "")) || 0),
          0
        ) + 1
      )
        .toString()
        .padStart(3, "0");
      const newId = `LR${newIdNumber}`;
      const payload = {
        id: newId,
        employee_id: currentUser.id,
        leave_type: requestData.leaveType,
        start_date: requestData.startDate,
        end_date: requestData.endDate,
        reason: requestData.reason,
        status: "Chờ duyệt",
        requested_date: new Date().toISOString().slice(0, 10),
      };
      // <-- corrected endpoint: use "/leave-requests"
      await api.post("/leave-requests", payload);
      setLeaveRequests((prev) => [
        {
          id: newId,
          employeeId: currentUser.id,
          employeeName: currentUser.name,
          employeeRole: currentUser.role,
          leaveType: requestData.leaveType,
          startDate: requestData.startDate,
          endDate: requestData.endDate,
          reason: requestData.reason,
          status: "Chờ duyệt",
          requestedDate: payload.requested_date,
        },
        ...prev,
      ]);
      setModalState({ type: null, data: null });
    } catch (err) {
      console.error("Lỗi tạo đơn nghỉ:", err);
      throw err;
    }
  };

  // helpers
  const getNextEmployeeId = () => {
    const maxId = staffList.reduce((max, user) => {
      const num = parseInt(String(user.id).replace(/[^0-9]/g, ""), 10);
      return Number.isFinite(num) && num > max ? num : max;
    }, 0);
    return `RTE${(maxId + 1).toString().padStart(3, "0")}`;
  };

  const handleViewAsRole = (role: Role) => {
    if (role === loggedInUser.role) {
      setCurrentUser(loggedInUser);
    } else {
      const representativeUser = staffList.find(
        (staff) => staff.role === role
      ) || {
        id: "temp",
        name: `Xem với vai trò ${role}`,
        role: role,
        position: "",
        email: "",
        phone: "",
        startDate: "",
        status: "ACTIVE",
        dob: "",
        gender: "Khác",
        bankAccountNumber: "",
        bankName: "",
        profilePictureUrl: "",
        profileFileUrl: "",
      };
      setCurrentUser({
        ...representativeUser,
        permissions: [...(rolePermissions[role] || []), "dashboard.view"],
      });
    }
  };

  const handleViewInvoice = (invoiceId: string) => {
    setModalState({ type: "viewInvoice", data: { invoiceId } });
  };

  const handleSelectSection = (sectionKey: string) => {
    setActiveSectionKey(sectionKey);
    const section = sections.find((s) => s.key === sectionKey);
    if (section) {
      const firstVisibleItem = section.items.find(
        (item) =>
          inAllowedRoles(currentUser, item.roles) &&
          hasPermissions(currentUser, item.permissions)
      );
      if (firstVisibleItem) {
        setActiveSubPageHref(firstVisibleItem.href);
      }
    }
  };

  useEffect(() => {
    const handleClassUpdated = (ev: CustomEvent) => {
      const updated: ClassInfo = ev.detail;
      if (!updated) return;
      setClasses((prev) =>
        prev.map((c) =>
          c.classCode === updated.classCode ? { ...c, ...updated } : c
        )
      );
    };
    window.addEventListener(
      "class:updated",
      handleClassUpdated as EventListener
    );
    return () =>
      window.removeEventListener(
        "class:updated",
        handleClassUpdated as EventListener
      );
  }, []);

  // Additional global event listeners for quick actions & notifications
  useEffect(() => {
    const onNavGoto = (ev: any) => {
      try {
        const href = ev?.detail?.href;
        if (href) setActiveSubPageHref(href);
      } catch (e) {
        console.warn("nav:goto event error", e);
      }
    };

    const onClassOpen = (ev: any) => {
      try {
        const classCode = ev?.detail?.classCode;
        if (!classCode) return;
        const cls = classes.find((c) => c.classCode === classCode);
        if (cls) {
          setModalState({ type: "viewClass", data: cls });
        } else {
          setActiveSubPageHref("/academic/classes");
          setTimeout(() => {
            window.dispatchEvent(
              new CustomEvent("classes:focus", { detail: { classCode } })
            );
          }, 250);
        }
      } catch (e) {
        console.warn("class:open handler error", e);
      }
    };

    const onAttendanceOpen = (ev: any) => {
      try {
        const detail = ev?.detail || {};
        setActiveSubPageHref("/academic/attendance");
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent("attendance:focus", { detail }));
        }, 200);
      } catch (e) {
        console.warn("attendance:open handler error", e);
      }
    };

    const onNotificationsOpen = async (ev: any) => {
      try {
        const uid = ev?.detail?.userId ?? currentUser?.id;
        const notifs = await notificationService.getNotificationsForUser(uid);
        setModalState({
          type: "viewNotifications",
          data: { notifications: notifs || [], userId: uid },
        });
      } catch (e) {
        console.warn("notifications:open handler error", e);
        setModalState({
          type: "viewNotifications",
          data: { notifications: [], userId: currentUser?.id },
        });
      }
    };

    window.addEventListener("nav:goto", onNavGoto as EventListener);
    window.addEventListener("class:open", onClassOpen as EventListener);
    window.addEventListener(
      "attendance:open",
      onAttendanceOpen as EventListener
    );
    window.addEventListener(
      "notifications:open",
      onNotificationsOpen as EventListener
    );

    return () => {
      window.removeEventListener("nav:goto", onNavGoto as EventListener);
      window.removeEventListener("class:open", onClassOpen as EventListener);
      window.removeEventListener(
        "attendance:open",
        onAttendanceOpen as EventListener
      );
      window.removeEventListener(
        "notifications:open",
        onNotificationsOpen as EventListener
      );
    };
  }, [classes, currentUser]);

  // render page
  const renderPage = () => {
    const currentPageConfig = sections
      .flatMap((s) => s.items)
      .find((item) => item.href === activeSubPageHref);
    if (!hasPermissions(currentUser, currentPageConfig?.permissions)) {
      return (
        <Section title="Truy cập bị từ chối" icon={Shield}>
          <div className="text-center p-8 text-gray-800">
            <p>Bạn không có quyền truy cập vào chức năng này.</p>
            <p className="text-sm text-gray-500">
              Vui lòng liên hệ quản trị viên để biết thêm chi tiết.
            </p>
          </div>
        </Section>
      );
    }

    if (loading) {
      return (
        <Section title="Đang tải..." icon={Settings}>
          <div className="p-8 text-center text-gray-800">
            Đang tải dữ liệu từ server...
          </div>
        </Section>
      );
    }

    switch (activeSubPageHref) {
      case "/my-dashboard":
        return (
          <PersonalDashboardPage
            currentUser={currentUser}
            classes={classes}
            attendanceHistory={attendanceHistory}
            onViewProfile={() =>
              setModalState({ type: "viewEmployee", data: currentUser })
            }
            onOpenLeaveForm={() =>
              setModalState({ type: "addLeaveRequest", data: currentUser })
            }
          />
        );
      case "/overview":
        return <CEOOverviewSection staff={staffList} payslips={payslips} />;

      case "/admin/reports":
        return (
          <AdminReportsPage
            staff={staffList}
            payslips={payslips}
            students={students}
            classes={classes}
            leads={leads}
          />
        );

      case "/hr/overview":
        return <HROverviewPage staff={staffList} />;
      case "/hr/employees":
        return (
          <HREmployeesPage
            staff={staffList}
            currentUser={currentUser}
            onView={(emp) => setModalState({ type: "viewEmployee", data: emp })}
            onAdd={() => setModalState({ type: "addEmployee", data: null })}
          />
        );
      case "/hr/attendance":
        return (
          <TeacherAttendancePage
            classes={classesForCurrentUser}
            staff={staffList}
            attendanceRecords={staffAttendanceRecords}
            onUpdateAttendance={handleUpdateStaffAttendance}
            currentUser={currentUser}
          />
        );
      case "/hr/leaves":
        return (
          <LeaveRequestPage
            requests={leaveRequests}
            currentUser={currentUser}
            onViewDetails={(req) =>
              setModalState({ type: "viewLeaveRequest", data: req })
            }
            onApprove={(id) => handleApproveOrDenyLeave(id, "Đã duyệt")}
            onDeny={(id) => handleApproveOrDenyLeave(id, "Bị từ chối")}
          />
        );
      case "/hr/recruitment":
        return <RecruitmentPage currentUser={currentUser} />;

      case "/academic/teaching-logs":
        return <TeachingLogsPage />;
      case "/academic/attendance":
        return (
          <AttendancePage
            classesForToday={attendanceClassesForCurrentUser}
            onUpdateAttendance={handleUpdateAttendance}
            currentUser={currentUser}
          />
        );
      case "/academic/attendance-report":
        return (
          <AttendanceReportPage
            classes={classesForCurrentUser}
            attendanceHistory={attendanceHistoryForCurrentUser}
            currentUser={currentUser}
          />
        );
      case "/academic/qa":
        return <QAPage currentUser={currentUser} classes={classes} />;

      case "/settings/rbac":
        return (
          <RBACPage
            staff={staffList}
            currentUser={currentUser}
            // RBACPage was previously expecting onUpdateUser; we implement onSaveRoles callback in RTEDashboard
            onSaveRoles={handleUpdateEmployeeRoles}
            // keep backward-compatible prop name if RBACPage uses it
            onUpdateUser={handleUpdateEmployeeRoles}
          />
        );

      case "/settings/general":
        return <SettingsGeneralPage />;

      case "/academic/classes":
        return (
          <ClassesAndTimetablePage
            classes={classesForCurrentUser}
            courses={courses}
            staff={staffList}
            onAddClass={handleAddClass}
            students={students}
            waitingList={waitingList}
            onManageClass={(cls) =>
              setModalState({ type: "viewClass", data: cls })
            }
            onOpenEditModal={(
              cls // Đổi tên prop
            ) => setModalState({ type: "editClass", data: cls })}
            allClasses={classes}
          />
        );
      case "/academic/courses":
        return (
          <CoursesPage
            courses={courses}
            onSaveCourse={(c) => setCourses((prev) => [c, ...prev])}
          />
        );
      case "/academic/resources":
        return (
          <ResourcesPage
            currentUser={currentUser}
            courses={courses}
            classes={classes}
          />
        );

      case "/finance/payroll":
        return (
          <PayrollPage
            payslips={payslips}
            onRunPayroll={handleRunPayroll}
            currentUser={currentUser}
          />
        );

      case "/finance/invoices":
        return (
          <FinanceInvoicesPage
            currentUser={currentUser}
            students={students}
            courses={courses}
            classes={classes}
          />
        );

      case "/finance/overview":
        return (
          <FinanceOverviewPage
            currentUser={currentUser}
            invoices={invoices}
            payments={payments}
            expenses={expenses}
            payslips={payslips}
            onViewInvoice={handleViewInvoice}
          />
        );
      case "/finance/ar":
        return <AccountsReceivablePage invoices={invoices} />;

      case "/finance/expenses":
        return <ExpensesPage currentUser={currentUser} />;

      case "/admissions/schedule":
        return <AdmissionsSchedulePage staff={staffList} leads={leadList} />;

      case "/admissions/offers":
        return (
          <OffersPage
            staff={staffList.filter(
              (s) => s.role === "ADMISSIONS" || s.role === "CEO"
            )}
          />
        );
      case "/admissions/leads":
        return (
          <CRMLeadsPage
            staff={staffList.filter(
              (s) => s.role === "ADMISSIONS" || s.role === "CEO"
            )}
            onAddLead={() => setModalState({ type: "addLead", data: null })}
            leads={leads}
            onViewLead={(lead) =>
              setModalState({ type: "viewLead", data: lead })
            }
          />
        );
      default:
        const Icon = currentPageConfig?.icon || Settings;
        return (
          <DummyPage
            title={currentPageConfig?.label || "Không tìm thấy trang"}
            icon={Icon}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-white font-sans text-gray-800 flex transition-colors duration-300">
      <Sidebar
        user={currentUser}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed(!isSidebarCollapsed)}
        activeSectionKey={activeSectionKey}
        onSelectSection={handleSelectSection}
        activeSubPageHref={activeSubPageHref}
        onSelectSubPage={setActiveSubPageHref}
        onLogout={onLogout}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="sticky top-0 z-20 backdrop-blur-md bg-white/80 border-b border-green-200 shadow-sm transition-all duration-300">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setSidebarCollapsed(!isSidebarCollapsed)}
                className="lg:hidden p-2 rounded-md hover:bg-green-100 transition-colors"
              >
                <Loader2 className="h-5 w-5 text-gray-600" />
              </button>
              <h2 className="text-xl font-semibold text-gray-800 truncate">
                {sections
                  .flatMap((s) => s.items)
                  .find((i) => i.href === activeSubPageHref)?.label ||
                  "Dashboard"}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              {loggedInUser.role === "CEO" && (
                <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-lg border border-green-200">
                  <label className="text-sm font-medium text-gray-600 hidden sm:block">
                    Vai trò:
                  </label>
                  <select
                    value={currentUser.role}
                    onChange={(e) => handleViewAsRole(e.target.value as Role)}
                    className="bg-transparent text-green-800 text-sm font-medium focus:outline-none cursor-pointer"
                  >
                    {(Object.keys(rolePermissions) as Role[]).map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex items-center gap-2 bg-green-50 px-3 py-2 rounded-lg border border-green-200">
                <span className="font-semibold text-gray-800 text-sm truncate max-w-[150px]">
                  {currentUser.name}
                </span>
                <span className="text-xs bg-green-200 text-green-800 px-2 py-0.5 rounded-full">
                  {currentUser.role}
                </span>
              </div>
              <button
                className="relative p-2 rounded-full hover:bg-green-100 transition-colors"
                onClick={() =>
                  window.dispatchEvent(
                    new CustomEvent("notifications:open", {
                      detail: { userId: currentUser.id },
                    })
                  )
                }
              >
                <Bell className="h-5 w-5 text-gray-600" />
                <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-red-500 ring-2 ring-white animate-pulse"></span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-white transition-colors duration-300">
          <div className="max-w-7xl mx-auto">
            {error ? (
              <Section title="Lỗi" icon={Shield}>
                <div className="p-4 text-red-600 bg-red-50 rounded-lg">
                  {error}
                </div>
              </Section>
            ) : (
              renderPage()
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      {modalState.type === "viewEmployee" && modalState.data && (
        <EmployeeDetailModal
          employee={modalState.data}
          currentUser={currentUser}
          onClose={() => setModalState({ type: null, data: null })}
          onEdit={() =>
            setModalState({ type: "editEmployee", data: modalState.data })
          }
          onDelete={() =>
            setModalState({ type: "deleteEmployee", data: modalState.data })
          }
          onPictureUpdate={(id, url) => {
            handleUpdateEmployee({
              ...modalState.data,
              profilePictureUrl: url,
            });
          }}
        />
      )}

      {modalState.type === "viewInvoice" && modalState.data?.invoiceId && (
        <InvoiceDetailModal
          invoiceId={modalState.data.invoiceId}
          currentUser={currentUser}
          onClose={() => setModalState({ type: null, data: null })}
        />
      )}

      {modalState.type === "editEmployee" && modalState.data && (
        <EmployeeEditModal
          employee={modalState.data}
          onClose={() => setModalState({ type: null, data: null })}
          onSave={(u) => handleUpdateEmployee(u)}
        />
      )}

      {modalState.type === "deleteEmployee" && modalState.data && (
        <EmployeeDeleteModal
          employee={modalState.data}
          onClose={() => setModalState({ type: null, data: null })}
          onConfirm={handleConfirmDelete}
        />
      )}

      {modalState.type === "addEmployee" && (
        <EmployeeAddModal
          onClose={() => setModalState({ type: null, data: null })}
          onSave={(u) => handleAddEmployee(u)}
          nextId={getNextEmployeeId()}
        />
      )}

      {modalState.type === "viewClass" && modalState.data && (
        <ClassDetailModal
          classInfo={modalState.data}
          allStudents={students}
          onClose={() => setModalState({ type: null, data: null })}
          onAddStudent={(classCode, sid) =>
            handleAddStudentToClass(classCode, sid)
          }
          onRemoveStudent={(classCode, sid) =>
            handleRemoveStudentFromClass(classCode, sid)
          }
          onStartTransfer={(student, fromClass) =>
            setModalState({
              type: "transferStudent",
              data: { student, fromClass },
            })
          }
        />
      )}

      {modalState.type === "editClass" && modalState.data && (
        <ClassEditModal
          classInfo={modalState.data}
          onClose={() => {
            console.log("Đóng modal từ onClose");
            setModalState({ type: null, data: null });
          }}
          onSaved={handleUpdateClass}
          staff={staffList}
          students={students}
          courses={courses}
        />
      )}

      {modalState.type === "transferStudent" && modalState.data && (
        <ClassTransferModal
          student={modalState.data.student}
          fromClass={modalState.data.fromClass}
          allClasses={classes}
          onClose={() => setModalState({ type: null, data: null })}
          onConfirmTransfer={(sid, from, to) =>
            handleConfirmTransfer(sid, from, to)
          }
        />
      )}

      {modalState.type === "addLead" && (
        <LeadAddModal
          onClose={() => setModalState({ type: null, data: null })}
          onSave={(lead) => handleAddLead(lead)}
          salesStaff={staffList.filter(
            (s) => s.role === "ADMISSIONS" || s.role === "CEO"
          )}
        />
      )}

      {modalState.type === "viewLeaveRequest" && modalState.data && (
        <LeaveRequestDetailModal
          request={modalState.data}
          currentUser={currentUser}
          onClose={() => setModalState({ type: null, data: null })}
          onApprove={(id) => handleApproveOrDenyLeave(id, "Đã duyệt")}
          onDeny={(id) => handleApproveOrDenyLeave(id, "Bị từ chối")}
        />
      )}

      {modalState.type === "addLeaveRequest" && modalState.data && (
        <LeaveRequestFormModal
          currentUser={modalState.data}
          onClose={() => setModalState({ type: null, data: null })}
          onSubmit={(data) => handleAddLeaveRequest(data)}
        />
      )}

      {modalState.type === "viewLead" && modalState.data && (
        <Modal
          title={`Chi tiết Lead: ${modalState.data.name}`}
          onClose={() => setModalState({ type: null, data: null })}
        >
          <pre className="bg-gray-100 p-4 rounded-md text-sm text-gray-800">
            {JSON.stringify(modalState.data, null, 2)}
          </pre>
        </Modal>
      )}

      {/* NEW: Notifications History modal */}
      {modalState.type === "viewNotifications" && modalState.data && (
        <Modal
          title="Lịch sử thông báo"
          onClose={() => setModalState({ type: null, data: null })}
        >
          <div className="space-y-3 max-h-[60vh] overflow-y-auto">
            {Array.isArray(modalState.data.notifications) &&
            modalState.data.notifications.length > 0 ? (
              modalState.data.notifications.map((n: any) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-md border ${
                    n.read
                      ? "bg-white border-gray-100"
                      : "bg-gray-50 border-green-100"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <div className="font-medium text-gray-800">
                          {n.title}
                        </div>
                        <div className="text-xs text-gray-400">
                          {n.created_at
                            ? new Date(n.created_at).toLocaleString("vi-VN")
                            : ""}
                        </div>
                      </div>
                      <div className="text-sm text-gray-600 mt-1">{n.body}</div>
                      <div className="mt-2 flex gap-2">
                        {!n.read && (
                          <button
                            className="px-2 py-1 text-xs bg-green-600 text-white rounded"
                            onClick={async () => {
                              try {
                                await notificationService.markRead(
                                  String(n.id)
                                );
                                n.read = true;
                                setModalState((s) => ({
                                  ...(s || {}),
                                  data: {
                                    ...(s.data || {}),
                                    notifications: (
                                      s.data.notifications || []
                                    ).map((x: any) =>
                                      x.id === n.id ? { ...x, read: true } : x
                                    ),
                                  },
                                }));
                              } catch (e) {
                                console.warn(e);
                              }
                            }}
                          >
                            Đánh dấu đã đọc
                          </button>
                        )}
                        <button
                          className="px-2 py-1 text-xs bg-red-50 text-red-700 rounded"
                          onClick={async () => {
                            try {
                              await notificationService.dismiss(String(n.id));
                              setModalState((s) => ({
                                ...(s || {}),
                                data: {
                                  ...(s.data || {}),
                                  notifications: (
                                    s.data.notifications || []
                                  ).filter((x: any) => x.id !== n.id),
                                },
                              }));
                            } catch (e) {
                              console.warn(e);
                            }
                          }}
                        >
                          Xóa
                        </button>
                        <button
                          className="px-2 py-1 text-xs bg-gray-100 rounded"
                          onClick={() => {
                            navigator.clipboard?.writeText(
                              n.body || n.title || ""
                            );
                            alert("Sao chép nội dung");
                          }}
                        >
                          Sao chép
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-gray-500">
                <div>Không có thông báo lịch sử.</div>
                <div className="mt-3">
                  <button
                    className="px-3 py-1 bg-green-600 text-white rounded"
                    onClick={async () => {
                      try {
                        const created = await notificationService.createTask(
                          currentUser?.id ?? null,
                          "Nhiệm vụ thử nghiệm",
                          "Created from History modal"
                        );
                        setModalState((s) => ({
                          ...(s || {}),
                          data: {
                            ...(s.data || {}),
                            notifications: [
                              created,
                              ...(s.data.notifications || []),
                            ],
                          },
                        }));
                      } catch (e) {
                        console.warn(e);
                        alert("Tạo nhiệm vụ thất bại (server)");
                      }
                    }}
                  >
                    Tạo nhiệm vụ ví dụ
                  </button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
};

export default RTEDashboard;
