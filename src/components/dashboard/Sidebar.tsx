import React, { useMemo } from "react";
import { ChevronsLeft, ChevronsRight, LogOut, Dot } from "lucide-react"; // Added Dot import for sub-items
import { User, NavSection, sections } from "../../types"; // Removed filterSectionsForUser from here
import { filterSectionsForUser } from "../../utils/rbac"; // Correct import path

interface SidebarProps {
  user: User | null;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  activeSectionKey: string;
  onSelectSection: (key: string) => void;
  activeSubPageHref: string;
  onSelectSubPage: (href: string) => void;
  onLogout: () => void;
}

const Sidebar = ({
  user,
  isCollapsed,
  onToggleCollapse,
  activeSectionKey,
  onSelectSection,
  activeSubPageHref,
  onSelectSubPage,
  onLogout,
}: SidebarProps) => {
  const navData = useMemo(() => filterSectionsForUser(user, sections), [user]); // Now correctly imported

  return (
    <aside
      className={`flex flex-col bg-gradient-to-br from-gray-900 via-gray-800 to-black text-gray-100 transition-all duration-500 ease-in-out shadow-2xl ${
        isCollapsed ? "w-20" : "w-80"
      } overflow-hidden`}
    >
      <div className="flex items-center justify-between p-4 border-b border-gray-700/30 h-[72px] bg-gradient-to-r from-gray-900 to-gray-800 shadow-md">
        {!isCollapsed && (
          <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300 tracking-wide animate-pulse">
            RTE Dashboard
          </h1>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-2 rounded-full hover:bg-gray-700/50 hover:shadow-lg transition-all duration-300 transform hover:scale-110"
        >
          {isCollapsed ? (
            <ChevronsRight size={24} className="text-emerald-400" />
          ) : (
            <ChevronsLeft size={24} className="text-emerald-400" />
          )}
        </button>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-3 overflow-y-auto scrollbar-thin scrollbar-thumb-emerald-500/50 scrollbar-track-gray-800/50">
        {navData.map((section) => {
          const isActiveSection = section.key === activeSectionKey;
          const Icon = section.items[0]?.icon as React.ElementType;
          return (
            <div key={section.key} className="group">
              <button
                onClick={() => onSelectSection(section.key)}
                title={isCollapsed ? section.title : ""}
                className={`w-full flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 transform hover:scale-105 hover:shadow-xl ${
                  isActiveSection
                    ? "bg-gradient-to-r from-emerald-600 to-teal-500 text-white shadow-lg"
                    : "hover:bg-gray-700/80 text-gray-300"
                } ${isCollapsed ? "justify-center" : ""}`}
              >
                <span className="w-6 h-6 flex items-center justify-center">
                  {Icon && (
                    <Icon
                      size={22}
                      className={`${
                        isActiveSection
                          ? "text-white"
                          : "text-emerald-400 group-hover:text-emerald-300"
                      } transition-colors duration-300`}
                    />
                  )}
                </span>
                {!isCollapsed && (
                  <span className="font-semibold text-base tracking-wider">
                    {section.title}
                  </span>
                )}
              </button>
              {isActiveSection && !isCollapsed && section.items.length > 1 && (
                <div className="py-3 pl-10 pr-3 space-y-2 animate-fadeIn">
                  {section.items.map((item) => (
                    <button
                      key={item.href}
                      onClick={() => onSelectSubPage(item.href)}
                      className={`w-full flex items-center gap-3 p-2 rounded-xl text-left text-sm transition-all duration-300 transform hover:scale-105 hover:shadow-md ${
                        activeSubPageHref === item.href
                          ? "bg-gray-700/80 text-emerald-300 font-bold"
                          : "text-gray-400 hover:text-emerald-300 hover:bg-gray-700/50"
                      }`}
                    >
                      <Dot size={22} className="text-emerald-400" />
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <div className="border-t border-gray-700/30 p-3 bg-gradient-to-t from-gray-900 to-gray-800 shadow-inner">
        <button
          onClick={onLogout}
          title={isCollapsed ? "Đăng xuất" : ""}
          className={`w-full flex items-center gap-4 p-3 rounded-2xl text-red-400 hover:bg-red-900/20 hover:text-red-300 hover:shadow-lg transition-all duration-300 transform hover:scale-105 ${
            isCollapsed ? "justify-center" : ""
          }`}
        >
          <LogOut size={22} className="text-red-400" />
          {!isCollapsed && (
            <span className="font-semibold text-base tracking-wider">
              Đăng xuất
            </span>
          )}
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
