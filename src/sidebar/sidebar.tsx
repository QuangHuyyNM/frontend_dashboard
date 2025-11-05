// src/components/Sidebar.tsx
import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Users, Calendar } from 'lucide-react';
import { User, sections} from '../types';

type SidebarProps = {
  user?: User | null;
};

const menuItems: {
  key: string;
  to: string;
  label: string;
  icon?: React.ReactNode;
  allowedRoles?: string[]; // nếu undefined => public trong dashboard (ai cũng thấy)
}[] = [
  { key: 'my-dashboard', to: '/dashboard/my-dashboard', label: 'My Dashboard', icon: <Home size={20} />, allowedRoles: undefined },
  { key: 'staff', to: '/dashboard/staff', label: 'Staff Management', icon: <Users size={20} />, allowedRoles: ['CEO', 'HR'] },
  { key: 'classes', to: '/dashboard/classes', label: 'Classes', icon: <Calendar size={20} />, allowedRoles: ['CEO', 'ACADEMIC', 'TEACHER', 'TA'] },
  // bạn có thể thêm item khác ở đây với allowedRoles tương ứng
];

const Sidebar: React.FC<SidebarProps> = ({ user: propUser }) => {
  let user = propUser ?? null;
  if (!user) {
    try {
      const raw = localStorage.getItem('user') || localStorage.getItem('rte_user');
      if (raw) user = JSON.parse(raw);
    } catch {
      user = null;
    }
  }

  const role = (user && (user.role as string)) || null;

  return (
    <div className="w-64 bg-gray-800 text-white h-screen p-4">
      <h2 className="text-xl font-bold mb-6">Dashboard</h2>
      <nav>
        {menuItems
          .filter((it) => {
            // nếu không có allowedRoles => hiển thị cho tất cả
            if (!it.allowedRoles || it.allowedRoles.length === 0) return true;
            if (!role) return false;
            return it.allowedRoles.includes(role);
          })
          .map((it) => (
            <NavLink
              key={it.key}
              to={it.to}
              className={({ isActive }) =>
                `flex items-center p-2 mb-2 rounded ${isActive ? 'bg-gray-700' : 'hover:bg-gray-700'}`
              }
            >
              <span className="mr-2">{it.icon}</span>
              {it.label}
            </NavLink>
          ))}
      </nav>
    </div>
  );
};

export default Sidebar;
