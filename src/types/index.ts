// src/types/index.ts
import React from "react";
import {
  BarChart3,
  BookOpen,
  ChartBar,
  CheckSquare,
  ClipboardCheck,
  ClipboardList,
  Clock,
  DollarSign,
  FileText,
  GraduationCap,
  Landmark,
  Layers,
  LayoutDashboard,
  Megaphone,
  PhoneCall,
  Presentation,
  Receipt,
  Settings,
  Shield,
  Ticket,
  UserPlus,
  Users,
  UserSquare,
  Wallet,
} from "lucide-react";

// ======================= ROLES & PERMISSIONS =======================

export type Role =
  | "CEO"
  | "HR"
  | "ACADEMIC"
  | "ADMISSIONS"
  | "FINANCE"
  | "TEACHER"
  | "TA"
  | "RECEPTIONIST";

export type Permission =
  | "VIEW_DASHBOARD"
  | "CONFIG_SYSTEM"
  | "MANAGE_RBAC"
  | "VIEW_REPORTS_ALL"
  | "VIEW_HR"
  | "EDIT_HR"
  | "DELETE_EMPLOYEE"
  | "APPROVE_LEAVE"
  | "VIEW_ATTENDANCE"
  | "EDIT_ATTENDANCE"
  | "VIEW_PAYROLL"
  | "RUN_PAYROLL"
  | "VIEW_ACADEMICS"
  | "VIEW_ALL_COURSES"
  | "EDIT_CLASS"
  | "TAKE_ATTENDANCE"
  | "VIEW_TEACHING_LOGS"
  | "VIEW_QA"
  | "VIEW_CRM"
  | "EDIT_CRM"
  | "ISSUE_INVOICES"
  | "MANAGE_EXPENSES"
  | "VIEW_FIN_REPORTS"
  | "VIEW_SELF_PAYSLIP"
  | "MANAGE_FRONT_DESK"
  | "dashboard.view"
  | "VIEW_FINANCE";

export const rolePermissions: Record<Role, Permission[]> = {
  CEO: [
    "VIEW_DASHBOARD",
    "CONFIG_SYSTEM",
    "MANAGE_RBAC",
    "VIEW_REPORTS_ALL",
    "VIEW_HR",
    "EDIT_HR",
    "DELETE_EMPLOYEE",
    "APPROVE_LEAVE",
    "VIEW_ATTENDANCE",
    "EDIT_ATTENDANCE",
    "VIEW_PAYROLL",
    "RUN_PAYROLL",
    "VIEW_ACADEMICS",
    "VIEW_ALL_COURSES",
    "EDIT_CLASS",
    "TAKE_ATTENDANCE",
    "VIEW_TEACHING_LOGS",
    "VIEW_QA",
    "VIEW_CRM",
    "EDIT_CRM",
    "ISSUE_INVOICES",
    "MANAGE_EXPENSES",
    "VIEW_FIN_REPORTS",
    "VIEW_SELF_PAYSLIP",
    "MANAGE_FRONT_DESK",
    "dashboard.view",
  ],
  HR: [
    "VIEW_DASHBOARD",
    "VIEW_HR",
    "EDIT_HR",
    "DELETE_EMPLOYEE",
    "APPROVE_LEAVE",
    "VIEW_ATTENDANCE",
    "EDIT_ATTENDANCE",
    "VIEW_PAYROLL",
    "dashboard.view",
  ],
  ACADEMIC: [
    "VIEW_DASHBOARD",
    "VIEW_ACADEMICS",
    "VIEW_ALL_COURSES",
    "EDIT_CLASS",
    "TAKE_ATTENDANCE",
    "VIEW_TEACHING_LOGS",
    "VIEW_QA",
    "dashboard.view",
  ],
  ADMISSIONS: ["VIEW_DASHBOARD", "VIEW_CRM", "EDIT_CRM", "dashboard.view"],
  FINANCE: [
    "VIEW_DASHBOARD",
    "ISSUE_INVOICES",
    "MANAGE_EXPENSES",
    "VIEW_PAYROLL",
    "RUN_PAYROLL",
    "VIEW_FIN_REPORTS",
    "VIEW_FINANCE",
    "dashboard.view",
  ],
  TEACHER: [
    "VIEW_DASHBOARD",
    "TAKE_ATTENDANCE",
    "VIEW_TEACHING_LOGS",
    "VIEW_ACADEMICS",
    "VIEW_SELF_PAYSLIP",
    "dashboard.view",
  ],
  TA: [
    "VIEW_DASHBOARD",
    "TAKE_ATTENDANCE",
    "VIEW_TEACHING_LOGS",
    "VIEW_ACADEMICS",
    "dashboard.view",
  ],
  RECEPTIONIST: ["VIEW_DASHBOARD", "MANAGE_FRONT_DESK", "dashboard.view"],
};

// ======================= USER TYPES =======================

export type User = {
  id: string;
  name: string;
  // legacy single primary role (kept for backward compatibility)
  role: Role;
  // new: allow multiple roles (used by RBAC page) - optional
  roles?: Role[]; // e.g. ['TEACHER', 'TA']
  position: string;
  email: string;
  phone: string;
  startDate: string; // YYYY-MM-DD
  status: 'ACTIVE' | 'INACTIVE';
  dob: string; // YYYY-MM-DD
  gender: 'Nam' | 'Nữ' | 'Khác';
  bankAccountNumber: string;
  bankName: string;
  profilePictureUrl: string;
  profileFileUrl: string; // Link file hồ sơ scan
  hourlyRate?: number; // Mức lương theo giờ
  permissions?: Permission[]; // Quyền hạn bổ sung ngoài vai trò
};


// ======================= PAYROLL =======================



// ======================= LEAVE =======================

export type LeaveRequest = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeRole: Role;
  leaveType: "Nghỉ phép năm" | "Nghỉ ốm" | "Nghỉ không lương" | "Chế độ";
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  status: "Chờ duyệt" | "Đã duyệt" | "Bị từ chối";
  requestedDate: string; // YYYY-MM-DD
};

// ======================= NAVIGATION =======================

export type NavItem = {
  label: string;
  href: string;
  icon?: React.ElementType;
  roles?: Role[];
  permissions?: Permission[];
  children?: NavItem[];
};

export type NavSection = {
  title: string;
  key: string;
  roles?: Role[];
  items: NavItem[];
};

// sections: giữ nguyên (dùng ở Sidebar)
export const sections: NavSection[] = [
  // Chung
  {
    title: "Trang của tôi",
    key: "general",
    roles: ["CEO", "HR", "ACADEMIC", "ADMISSIONS", "FINANCE", "TEACHER", "TA", "RECEPTIONIST"],
    items: [
      { label: "Trang của tôi", href: "/my-dashboard", icon: UserSquare, permissions: ["dashboard.view"] },
    ],
  },

  // Quản Trị (CEO)
  {
    title: "Quản Trị",
    key: "admin",
    roles: ["CEO"],
    items: [
      { label: "Tổng quan", href: "/overview", icon: LayoutDashboard, permissions: ["dashboard.view"] },
      { label: "Báo cáo hợp nhất", href: "/admin/reports", icon: ChartBar, permissions: ["VIEW_REPORTS_ALL"] },
    ],
  },

  // Nhân sự (HR)
  {
    title: "Nhân sự",
    key: "hr",
    roles: ["CEO", "HR"],
    items: [
      { label: "Tổng quan HR", href: "/hr/overview", icon: BarChart3, permissions: ["VIEW_HR"] },
      { label: "Hồ sơ nhân sự", href: "/hr/employees", icon: Users, permissions: ["VIEW_HR"] },
      { label: "Chấm công cơ hữu", href: "/hr/attendance", icon: Clock, permissions: ["VIEW_ATTENDANCE"] },
      { label: "Đơn nghỉ & duyệt", href: "/hr/leaves", icon: ClipboardCheck, permissions: ["APPROVE_LEAVE"] },
      { label: "Tuyển dụng", href: "/hr/recruitment", icon: UserPlus, permissions: ["EDIT_HR"] },
    ],
  },

  // Học vụ (Academic)
  {
    title: "Học vụ",
    key: "academic",
    roles: ["CEO", "ACADEMIC", "TEACHER", "TA"],
    items: [
      { label: "Khóa Học", href: "/academic/courses", icon: Layers, permissions: ["VIEW_ALL_COURSES"] },
      { label: "Lớp & TKB", href: "/academic/classes", icon: GraduationCap, permissions: ["VIEW_ACADEMICS"] },
      { label: "Điểm danh", href: "/academic/attendance", icon: CheckSquare, permissions: ["TAKE_ATTENDANCE"] },
      { label: "Báo cáo chuyên cần", href: "/academic/attendance-report", icon: ChartBar, permissions: ["VIEW_ACADEMICS"] },
      { label: "Nhật ký giảng dạy", href: "/academic/teaching-logs", icon: ClipboardList, permissions: ["VIEW_TEACHING_LOGS"] },
      { label: "Giáo án & Tài nguyên", href: "/academic/resources", icon: BookOpen, permissions: ["VIEW_ACADEMICS"] },
      { label: "QA lớp học", href: "/academic/qa", icon: Presentation, permissions: ["VIEW_QA"] },
    ],
  },

  // Tuyển sinh (Admissions/CSKH)
  {
    title: "Tuyển sinh",
    key: "admissions",
    roles: ["CEO", "ADMISSIONS"],
    items: [
      { label: "CRM Leads", href: "/admissions/leads", icon: Megaphone, permissions: ["VIEW_CRM"] },
      { label: "Lịch hẹn & gọi", href: "/admissions/schedule", icon: PhoneCall, permissions: ["EDIT_CRM"] },
      { label: "Ưu đãi & Voucher", href: "/admissions/offers", icon: Ticket, permissions: ["EDIT_CRM"] },
    ],
  },

  // Tài chính (Finance)
  {
    title: "Tài chính",
    key: "finance",
    roles: ["CEO", "FINANCE", "HR"],
    items: [
      { label: "Tổng quan tài chính", href: "/finance/overview", icon: DollarSign, permissions: ["VIEW_FIN_REPORTS"] },
      { label: "Hóa đơn & Thu phí", href: "/finance/invoices", icon: Receipt, permissions: ["ISSUE_INVOICES"] },
      { label: "Công nợ & Nhắc phí", href: "/finance/ar", icon: Wallet, permissions: ["ISSUE_INVOICES"] },
      { label: "Bảng lương", href: "/finance/payroll", icon: FileText, permissions: ["VIEW_PAYROLL"] },
      { label: "Chi phí vận hành", href: "/finance/expenses", icon: Landmark, permissions: ["MANAGE_EXPENSES"] },
    ],
  },

  // Thiết Lập
  {
    title: "Thiết Lập",
    key: "settings",
    roles: ["CEO"],
    items: [
      { label: "Cấu hình chung", href: "/settings/general", icon: Settings, permissions: ["CONFIG_SYSTEM"] },
      { label: "Tài khoản & Phân quyền", href: "/settings/rbac", icon: Shield, permissions: ["MANAGE_RBAC"] },
    ],
  },
];

// ======================= COURSES =======================

export interface Course {
  id: string;
  name: string;
  target: string;
  level?: string;
  category: string;
  tuitionFee: number; // frontend uses tuitionFee
  sessions: number;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

// Data mẫu (giữ như cũ - bạn có thể mở rộng)
export const coursesData: Course[] = [
  { id: "PRE", name: "PRE STARTERS", target: "4 – 6 tuổi", level: "PRE", category: "KHOÁ KIDS", tuitionFee: 3500000, sessions: 24 },
  // Thêm các mục khác nếu cần
];

// ======================= STUDENTS =======================

export type Student = {
  id: string;
  name: string;
  dob: string;
  phone: string;
  profilePictureUrl: string;
};

// ======================= WAITING LIST =======================

export type WaitingListEntry = {
  studentId: string;
  courseId: string;
  registeredDate: string;
};

// ======================= CLASS INFO =======================
/*
  Lưu ý:
  - `students` được optional để tránh lỗi khi backend trả undefined.
  - Thêm các trường `courseId`, `teacherId`, `taId`, `studentIds`, `maxStudents` để thuận tiện
    cho API/Modal (ClassAddModal / ClassEditModal).
*/
export type ClassInfo = {
  classCode: string;
  courseId?: string;       // optional id of course
  courseName?: string;     // human label (if available)
  teacher?: string;        // teacher display name (optional)
  teacherId?: string;      // teacher id (optional)
  ta?: string;             // ta display name optional
  taId?: string;           // ta id optional
  schedule: string;
  students?: Student[];    // optional array to avoid runtime errors
  studentIds?: string[];   // if you store only ids
  maxStudents?: number;
  status: "Sắp khai giảng" | "Đang diễn ra" | "Đã kết thúc";
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

// ======================= ATTENDANCE / CLASS FOR ATTENDANCE =======================

export type AttendanceStatus = "Not Set" | "Present" | "Absent" | "Late" | "Excused";

export type ClassForAttendance = {
  id: string;
  classCode: string;
  courseName: string;
  teacher: string;
  date: string;
  time: string;
  status: "Pending" | "Completed";
  students: {
    id: string;
    name: string;
    profilePictureUrl: string;
    attendanceStatus: AttendanceStatus;
  }[];
};

export type AttendanceRecord = {
  studentId: string;
  classCode: string;
  date: string;
  status: AttendanceStatus;
};

// ======================= STAFF ATTENDANCE =======================

export type StaffAttendanceRecord = {
  sessionId: string;
  status: "PRESENT" | "ABSENT" | "PENDING";
};

export interface StaffAttendance {
  session_id: string;
  employee_id: string;
  date: string; // ISO YYYY-MM-DD
  class_code?: string;
  status: "PRESENT" | "ABSENT" | "PENDING";
  created_at?: string;
  updated_at?: string;
}

// ======================= CRM LEADS =======================

export type Lead = {
  id: string;
  name: string;
  phone: string;
  source: "Facebook" | "Website" | "Walk-in" | "Referral";
  assignedTo: string;
  status: "Mới" | "Đã liên hệ" | "Hẹn test" | "Đã chốt" | "Không tiềm năng";
  lastContacted: string;
};

// ======================= NOTIFICATIONS =======================

export interface Notification {
  id: string | number;
  user_id?: string | null;
  type?: string;
  title?: string | null;
  body: string;
  meta?: any;
  is_read?: boolean;
  created_at: string;
  timeAgo?: string; // optional, frontend may compute
  color?: string; // optional for UI badge
  icon?: any; // optional icon component
}

// ======================= ATTENDANCE (DETAIL) =======================

export interface Attendance {
  id: number;
  student_id: string;
  class_code: string;
  date: string; // YYYY-MM-DD
  status: "Present" | "Absent" | "Late" | "Excused" | "Not Set";
  created_at: string;
  updated_at: string;
}

export const ScheduleParser = {
  dayMap: { T2: 1, T3: 2, T4: 3, T5: 4, T6: 5, T7: 6, CN: 0 } as Record<string, number>,

  parseTimeRange(timeString: string | undefined | null) {
    if (!timeString) return null;
    const match = String(timeString).match(/(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/);
    if (!match) return null;
    // match[1]=startHour, [2]=startMin, [3]=endHour, [4]=endMin
    const startHour = Number(match[1]);
    const startMin = Number(match[2]);
    const endHour = Number(match[3]);
    const endMin = Number(match[4]);
    if ([startHour, startMin, endHour, endMin].some(n => Number.isNaN(n))) return null;
    return {
      start: startHour * 60 + startMin,
      end: endHour * 60 + endMin,
    };
  },

  parse(scheduleString: string | undefined | null) {
    if (!scheduleString) return null;
    const s = String(scheduleString).trim();
    if (!s) return null;

    // heuristics: "T2,T4 08:30-10:00" or "T2-T4,08:30-10:00" or "Mon,Wed 08:30-10:00"
    // we'll split by whitespace to find the time range at the end
    const parts = s.split(/\s+/);
    // last token likely "08:30-10:00"
    const timeToken = parts[parts.length - 1];
    const dayPart = parts.slice(0, parts.length - 1).join(' ') || parts[0];

    const timeRange = this.parseTimeRange(timeToken);
    if (!timeRange) return null;

    // extract tokens like T2, T3, CN (or fallback to words)
    const dayTokens = (dayPart.match(/T[2-7]|CN/g) || []);
    const days = new Set<number>();
    dayTokens.forEach(tok => {
      const v = this.dayMap[tok];
      if (v !== undefined) days.add(v);
    });

    // if no T# style found, try common English abbreviations
    if (days.size === 0) {
      const engMap: Record<string, number> = { mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6, sun: 0 };
      const tokens = dayPart.toLowerCase().match(/\b(mon|tue|wed|thu|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|cn)\b/g) || [];
      tokens.forEach(tok => {
        const short = tok.slice(0,3);
        const v = engMap[short] ?? (tok.toLowerCase() === 'cn' ? 0 : undefined);
        if (v !== undefined) days.add(v);
      });
    }

    if (days.size === 0) return null;

    return {
      days: Array.from(days).sort((a,b) => a - b),
      timeRange,
    };
  },
};

export interface Recruitment {
  id: string;
  name: string;
  position: string;
  phone: string;
  email?: string;
  status: "Đang xử lý" | "Phỏng vấn" | "Trúng tuyển" | "Loại";
  note?: string;
}

export type TeachingLog = {
  id: string;
  teacher_id?: string;
  teacher_name?: string;
  class_code?: string;
  course_id?: string;
  course_name?: string;
  date: string; // YYYY-MM-DD
  start_time?: string;
  end_time?: string;
  attendees?: number;
  note?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
};

export type InvoiceStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'OVERDUE' | 'CANCELLED';
export type PaymentMethod = 'BANK' | 'CASH' | 'OTHER';

export interface Invoice {
  id: string;
  invoice_number: string;
  student_id: string | null;
  student_name?: string; // Dữ liệu join từ bảng students
  class_code: string | null;
  total_amount: number;
  paid_amount: number;
  status: InvoiceStatus;
  issued_date: string;
  due_date: string | null;
  notes: string | null;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  amount: number;
  paid_at: string;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
}


export interface Payslip {
  // ✅ FIX: Đổi từ camelCase sang snake_case để khớp với CSDL và API
  payslip_id: string;
  employee_id: string;
  month: number;
  year: number;
  teaching_sessions: number;
  teaching_hours: number;
  hourly_rate: number;
  total_pay: number;
  status: "Chưa thanh toán" | "Đã thanh toán";
}

export interface FinanceOverview {
  meta: { month: number; year: number };
  kpis: {
    revenueThisMonth: number;
    collectedThisMonth: number;
    receivables: number;
    expensesThisMonth: number;
    payrollThisMonth: number;
    profitLossThisMonth: number;
  };
  series: {
    labels: string[];
    revenue: number[];
    expenses: number[];
    payroll: number[];
  };
  // ✅ FIX: Dùng Invoice[] thay vì any[]
  topUnpaid: Invoice[];
};

export interface Voucher {
  id: string;
  code: string;
  description: string;
  discount_type: 'PERCENTAGE' | 'FIXED';
  discount_value: number;
  min_purchase: number;
  max_uses: number;
  used_count: number;
  valid_from: string;
  valid_to: string;
  applicable_courses: string[] | null;
  status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED';
  created_by: string | null;
  created_by_name?: string;
  course_count?: number;
}

export type AppointmentStatus = "pending" | "completed" | "cancelled";

export interface Appointment {
  id: string;
  lead_id?: string | null;
  assigned_to?: string | null;
  date: string;
  time: string;
  type: "call" | "meeting";
  location?: string | null;
  notes?: string | null;
  status: AppointmentStatus;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
  // joined lead fields
  lead_name?: string;
  lead_phone?: string;
  lead_source?: string;
}

// src/types.ts (add or update Expense if needed)
export type Expense = {
  id: string;
  category: string;
  description?: string;
  amount: number;
  occurred_at: string;
  created_by?: string;
  created_at?: string;
};
