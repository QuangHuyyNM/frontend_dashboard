import { NavSection, Permission, Role } from './types';
import {
  Bell, BookOpen, Calendar, ChartBar, CheckCircle2, DollarSign, Download, Factory, GraduationCap, LayoutDashboard, MessageSquareText, School, Settings, Users, Wallet, AlertTriangle, ArrowUpRight, ArrowDownRight, FileText, ClipboardCheck, BadgeDollarSign, Clock, Repeat2, XCircle, PlusCircle, UserCheck, ShieldCheck, Briefcase, Search, UserPlus, KeyRound, DatabaseZap, LogIn, Sparkles, Copy, ChevronLeft, ChevronRight, MessageCircle, Star, Folder, UserSquare, ChevronsLeft, ChevronsRight, Edit, User,
  Target, Shield, ClipboardList, Presentation, Megaphone, PhoneCall, Ticket, BarChart3, Receipt, Landmark, Layers, HelpCircle, CheckSquare, Database, Building2, Tag, CalendarDays, UserCircle, Mail, Phone, Upload, Banknote, Trash2, Filter, MoreVertical, ThumbsUp, Dot, Cake,
  Check, X, Loader2, LogOut, Calculator
} from "lucide-react";

export const rolePermissions: Record<Role, Permission[]> = {
  CEO: ["VIEW_DASHBOARD", "CONFIG_SYSTEM", "MANAGE_RBAC", "VIEW_REPORTS_ALL", "VIEW_HR", "EDIT_HR", "DELETE_EMPLOYEE", "APPROVE_LEAVE", "VIEW_ATTENDANCE", "EDIT_ATTENDANCE", "VIEW_PAYROLL", "RUN_PAYROLL", "VIEW_ACADEMICS", "VIEW_ALL_COURSES", "EDIT_CLASS", "TAKE_ATTENDANCE", "VIEW_TEACHING_LOGS", "VIEW_QA", "VIEW_CRM", "EDIT_CRM", "ISSUE_INVOICES", "MANAGE_EXPENSES", "VIEW_FIN_REPORTS", "VIEW_SELF_PAYSLIP", "MANAGE_FRONT_DESK"],
  HR: ["VIEW_DASHBOARD", "VIEW_HR", "EDIT_HR", "DELETE_EMPLOYEE", "APPROVE_LEAVE", "VIEW_ATTENDANCE", "EDIT_ATTENDANCE", "VIEW_PAYROLL"],
  ACADEMIC: ["VIEW_DASHBOARD", "VIEW_ACADEMICS", "VIEW_ALL_COURSES", "EDIT_CLASS", "TAKE_ATTENDANCE", "VIEW_TEACHING_LOGS", "VIEW_QA"],
  ADMISSIONS: ["VIEW_DASHBOARD", "VIEW_CRM", "EDIT_CRM"],
  FINANCE: ["VIEW_DASHBOARD", "ISSUE_INVOICES", "MANAGE_EXPENSES", "VIEW_PAYROLL", "RUN_PAYROLL", "VIEW_FIN_REPORTS","VIEW_FINANCE", "MANAGE_EXPENSES"],
  TEACHER: ["VIEW_DASHBOARD", "TAKE_ATTENDANCE", "VIEW_TEACHING_LOGS", "VIEW_ACADEMICS", "VIEW_SELF_PAYSLIP"],
  TA: ["VIEW_DASHBOARD", "TAKE_ATTENDANCE", "VIEW_TEACHING_LOGS", "VIEW_ACADEMICS"],
  RECEPTIONIST: ["VIEW_DASHBOARD", "MANAGE_FRONT_DESK"],
};

export const sections: NavSection[] = [
  // Chung
  {
    title: "Trang của tôi",
    key: "general",
    roles: ["CEO", "HR", "ACADEMIC", "ADMISSIONS", "FINANCE", "TEACHER", "TA", "RECEPTIONIST"],
    items: [
      { label: "Trang của tôi", href: "/my-dashboard", icon: UserSquare, permissions: ["VIEW_DASHBOARD"] },
    ],
  },
  // Quản Trị (CEO)
  {
    title: "Quản Trị",
    key: "admin",
    roles: ["CEO"],
    items: [
      { label: "Tổng quan", href: "/overview", icon: LayoutDashboard, permissions: ["VIEW_DASHBOARD"] },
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