// src/components/settings/SettingsGeneralPage.tsx
import React, { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { Section } from "../common/Section";
import api from "../../services/axiosClient";

type GeneralSettings = {
  siteName?: string;
  timezone?: string;
  enableEmailNotifications?: boolean;
  attendanceRequirePhoto?: boolean;
  theme?: "light" | "dark" | "system"; // Thêm theme cho chế độ sáng/tối (system: theo hệ thống)
};

const LOCAL_KEY = "app:generalSettings";

export const SettingsGeneralPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<GeneralSettings>({
    siteName: "RTE Academy",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    enableEmailNotifications: true,
    attendanceRequirePhoto: false,
    theme: "system", // Mặc định là system (theo thiết bị người dùng)
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // try load remote -> fallback to localStorage
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/settings").catch(() => null);
        if (res && res.data) {
          setSettings((prev) => ({ ...prev, ...(res.data || {}) })); // Merge remote settings
        } else {
          const saved = localStorage.getItem(LOCAL_KEY);
          if (saved) setSettings(JSON.parse(saved));
        }
      } catch (err: any) {
        console.warn("Settings load failed, using local", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      // try save remote if endpoint exists
      const res = await api.post("/settings", settings).catch(() => null);
      if (!res) {
        // fallback local
        localStorage.setItem(LOCAL_KEY, JSON.stringify(settings));
      }
      alert("Lưu cấu hình thành công");
      // Áp dụng theme ngay lập tức sau khi lưu
      applyTheme(settings.theme || "system");
    } catch (err: any) {
      console.error("Lưu cấu hình lỗi", err);
      setError("Lỗi khi lưu cấu hình");
    } finally {
      setSaving(false);
    }
  };

  // Hàm áp dụng theme (có thể di chuyển ra global context nếu cần)
  const applyTheme = (theme: "light" | "dark" | "system") => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else if (theme === "light") {
      root.classList.remove("dark");
    } else {
      // system
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)"
      ).matches;
      if (prefersDark) {
        root.classList.add("dark");
      } else {
        root.classList.remove("dark");
      }
    }
  };

  // Áp dụng theme ban đầu khi load settings
  useEffect(() => {
    applyTheme(settings.theme || "system");
  }, [settings.theme]);

  return (
    <Section title="Cấu hình chung" icon={Settings}>
      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-lg max-w-4xl mx-auto transition-transform transform hover:scale-105 ease-in-out duration-200">
        {loading ? (
          <div className="p-6 text-center text-gray-500 dark:text-gray-400">
            <div className="spinner"></div>
            Đang tải...
          </div>
        ) : (
          <div className="space-y-6">
            {error && (
              <div className="text-sm text-red-600 dark:text-red-400">
                {error}
              </div>
            )}
            <div className="space-y-4">
              {/* Site Name */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Tên hệ thống
                </label>
                <input
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  value={settings.siteName || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, siteName: e.target.value })
                  }
                  placeholder="Tên hệ thống"
                />
              </div>

              {/* Timezone */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Múi giờ
                </label>
                <input
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  value={settings.timezone || ""}
                  onChange={(e) =>
                    setSettings({ ...settings, timezone: e.target.value })
                  }
                />
              </div>

              {/* Notifications & Attendance */}
              <div className="flex items-center gap-8">
                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={!!settings.enableEmailNotifications}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        enableEmailNotifications: e.target.checked,
                      })
                    }
                    className="h-5 w-5 text-blue-500"
                  />
                  Bật thông báo email
                </label>

                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                  <input
                    type="checkbox"
                    checked={!!settings.attendanceRequirePhoto}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        attendanceRequirePhoto: e.target.checked,
                      })
                    }
                    className="h-5 w-5 text-blue-500"
                  />
                  Yêu cầu ảnh khi điểm danh
                </label>
              </div>

              {/* Theme Selector */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">
                  Chế độ sáng/tối
                </label>
                <select
                  className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  value={settings.theme || "system"}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      theme: e.target.value as "light" | "dark" | "system",
                    })
                  }
                >
                  <option value="light">Sáng</option>
                  <option value="dark">Tối</option>
                  <option value="system">Theo hệ thống</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-between gap-4 border-t pt-6 mt-6 border-gray-200 dark:border-gray-600">
                <button
                  onClick={() => {
                    // reset to defaults
                    localStorage.removeItem(LOCAL_KEY);
                    const defaultSettings = {
                      siteName: "RTE Academy",
                      timezone:
                        Intl.DateTimeFormat().resolvedOptions().timeZone,
                      enableEmailNotifications: true,
                      attendanceRequirePhoto: false,
                      theme: "system",
                    };
                    setSettings(defaultSettings);
                    applyTheme(defaultSettings.theme);
                  }}
                  className="px-6 py-3 bg-gray-200 dark:bg-gray-700 rounded-md text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-all duration-200 ease-in-out"
                >
                  Đặt lại
                </button>
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="px-6 py-3 bg-green-600 text-white rounded-md font-medium hover:bg-green-700 transition-all duration-200 ease-in-out disabled:opacity-50"
                >
                  {saving ? "Đang lưu..." : "Lưu cấu hình"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Section>
  );
};

export default SettingsGeneralPage;
