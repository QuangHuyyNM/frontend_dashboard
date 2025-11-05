import React, { useState, useEffect } from "react";
import { LogIn, School, CheckCircle2, Mail, Key } from "lucide-react";
import { User } from "../types";
import authService from "../services/authService";
import { setAuthToken } from "../services/axiosClient";
import { setStoredUser } from "../services/authStorage";
import slide1 from '../assets/slide1.png';
import slide2 from '../assets/slide2.png';
import slide3 from '../assets/slide3.png';


interface LoginPageProps {
  onLogin: (user: User) => void;
}

const LoginPage = ({ onLogin }: LoginPageProps) => {
  const [view, setView] = useState<
    "welcome" | "loginForm" | "forgotPassword" | "forgotSuccess"
  >("welcome");
  const [countdown, setCountdown] = useState(10);
  const [loginError, setLoginError] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  // Carousel data
  const slides = [
    {
      title: "Quản lý thông minh",
      description: "Dễ dàng theo dõi nhân sự, lớp học và lộ trình học tập trong một nền tảng thống nhất.",
      image: slide1,
      bgColor: "from-indigo-100 to-blue-200",
    },
    {
      title: "Báo cáo real-time",
      description: "Phân tích dữ liệu tức thì, hỗ trợ ra quyết định nhanh chóng và chính xác.",
      image: slide2,
      bgColor: "from-teal-100 to-emerald-200",
    },
    {
      title: "Tùy chỉnh linh hoạt",
      description: "Quản lý phân quyền, chấm công và bảng lương theo nhu cầu cụ thể của bạn.",
      image: slide3,
      bgColor: "from-purple-100 to-pink-200",
    },
  ];

  // Carousel auto-slide effect
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000); // Change slide every 5 seconds
    return () => clearInterval(timer);
  }, [slides.length]);

  // Countdown for forgot password success view
  useEffect(() => {
    let timer: number | undefined;
    if (view === "forgotSuccess") {
      setCountdown(10);
      timer = window.setInterval(() => {
        setCountdown((prevCountdown) => {
          if (prevCountdown <= 1) {
            clearInterval(timer);
            setView("loginForm");
            return 10;
          }
          return prevCountdown - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [view]);

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoginError("");
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const email = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");

    try {
      const res = await authService.login({ email, password });
      // res normalized: { accessToken, user, raw }
      const token = res.accessToken || null;
      const user = res.user || null;

      if (!token || !user) {
        // still accept if backend returns plain { token, user } inside raw
        const raw = res.raw || {};
        const fallbackToken = raw?.token || raw?.accessToken || raw?.access_token;
        const fallbackUser = raw?.user || raw?.me || raw?.data?.user;
        if (!fallbackToken || !fallbackUser) {
          throw new Error("Server trả về dữ liệu đăng nhập không hợp lệ.");
        }
        setAuthToken(fallbackToken);
        setStoredUser(fallbackUser);
        onLogin(fallbackUser);
      } else {
        setAuthToken(token);
        setStoredUser(user);
        onLogin(user);
      }
    } catch (err: any) {
      // axios error -> try to pull friendly message
      const message =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Email hoặc mật khẩu không chính xác.";
      setLoginError(String(message));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setView("forgotSuccess");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-teal-50 to-green-100 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        {/* Visual / marketing panel */}
        <div className="hidden lg:flex flex-col justify-between gap-8 p-10 rounded-3xl bg-white/70 backdrop-blur-xl border border-green-100 shadow-xl">
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-indigo-600 to-rose-600 flex items-center justify-center text-white shadow-lg">
                <School size={32} />
              </div>
              <div>
                <h3 className="text-3xl font-extrabold text-gray-900 tracking-tight">RTE Education</h3>
                <p className="text-base text-gray-600">Nền tảng quản lý học viên & nhân sự, trực quan và nhanh chóng.</p>
              </div>
            </div>

            <div className="text-gray-700">
              <h4 className="font-bold text-lg text-gray-900">Tổng quan</h4>
              <ul className="mt-3 text-base text-gray-600 space-y-3">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  Quản lý nhân sự, lớp học và lộ trình học tập.
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  Báo cáo real-time và phân tích dữ liệu.
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  Tùy chỉnh quyền, chấm công và bảng lương.
                </li>
              </ul>
            </div>

            {/* Carousel */}
            <div className="relative w-full h-64 rounded-2xl overflow-hidden shadow-lg">
              {slides.map((slide, index) => (
                <div
                  key={index}
                  className={`absolute inset-0 flex items-center justify-between p-6 bg-gradient-to-br ${slide.bgColor} transition-opacity duration-700 ease-in-out ${
                    index === currentSlide ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <div className="flex-1">
                    <h4 className="text-xl font-bold text-gray-900">{slide.title}</h4>
                    <p className="mt-2 text-sm text-gray-700">{slide.description}</p>
                  </div>
                  <img
                    src={slide.image}
                    alt={slide.title}
                    className="w-48 h-48 object-cover rounded-lg shadow-md transform transition-transform duration-700 ease-in-out"
                    style={{ transform: index === currentSlide ? "scale(1)" : "scale(0.95)" }}
                  />
                </div>
              ))}
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                {slides.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentSlide(index)}
                    className={`w-3 h-3 rounded-full transition-all duration-300 ${
                      index === currentSlide ? "bg-white scale-125" : "bg-white/50"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="text-sm text-gray-400">Phiên bản nội bộ • Bảo mật thông tin người dùng</div>
        </div>

        {/* Auth card */}
        <div className="bg-white rounded-3xl p-10 shadow-2xl border border-green-50">
          <div className="flex flex-col items-center">
            <div className="w-24 h-24 rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center text-white shadow-lg">
              <School size={40} />
            </div>
            <h1 className="mt-4 text-4xl font-extrabold text-gray-900 tracking-tight">Chào mừng đến với RTE</h1>
            <p className="mt-2 text-base text-gray-500">Đăng nhập để quản lý lớp, báo cáo và nhân sự.</p>
          </div>

          <div className="mt-8">
            {view === "welcome" && (
              <div className="text-center">
                <p className="text-gray-600 text-base">Hệ thống quản lý dành cho nhân viên và giáo viên.</p>
                <button
                  onClick={() => setView("loginForm")}
                  className="mt-6 inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-br from-green-500 to-emerald-600 text-white rounded-lg shadow-md hover:scale-[1.02] transform transition-transform duration-200">
                  <LogIn size={20} />
                  Đăng nhập
                </button>
              </div>
            )}

            {view === "loginForm" && (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-6">
                <div>
                  <label htmlFor="email" className="block text-base font-semibold text-gray-700">Địa chỉ Email</label>
                  <div className="mt-1 relative">
                    <input
                      type="email"
                      id="email"
                      name="email"
                      defaultValue="admin@local"
                      required
                      autoComplete="email"
                      placeholder="you@company.com"
                      className="block w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-300 focus:border-transparent text-base"
                      onChange={() => setLoginError("")}
                    />
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                      <Mail size={20} />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center">
                    <label htmlFor="password" className="block text-base font-semibold text-gray-700">Mật khẩu</label>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setView("forgotPassword");
                      }}
                      className="text-base text-emerald-600 hover:text-emerald-500 transition-colors duration-200"
                    >
                      Quên mật khẩu?
                    </a>
                  </div>
                  <div className="mt-1 relative">
                    <input
                      type="password"
                      id="password"
                      name="password"
                      defaultValue="admin"
                      required
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="block w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-300 focus:border-transparent text-base"
                      onChange={() => setLoginError("")}
                    />
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400">
                      <Key size={20} />
                    </div>
                  </div>
                </div>

                {loginError && <p className="text-base text-red-600 pt-2 text-center">{loginError}</p>}

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full mt-2 inline-flex items-center justify-center gap-3 px-6 py-3 text-lg font-semibold text-white rounded-xl shadow-md transition-transform transform hover:scale-[1.02] focus:outline-none focus:ring-4 focus:ring-green-200 ${
                    loading ? "bg-green-300 cursor-wait" : "bg-gradient-to-br from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
                  }`}>
                  <LogIn size={20} />
                  {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                </button>

                <div className="flex items-center justify-between text-sm text-gray-400 mt-4">
                  <div>Chưa có tài khoản?</div>
                  <div className="text-right">Liên hệ admin để cấp quyền</div>
                </div>
              </form>
            )}

            {view === "forgotPassword" && (
              <form onSubmit={handleForgotSubmit} className="mt-6 space-y-6">
                <div>
                  <label htmlFor="forgot-email" className="block text-base font-semibold text-gray-700">Địa chỉ Email</label>
                  <input
                    type="email"
                    id="forgot-email"
                    name="email"
                    required
                    autoComplete="email"
                    className="mt-1 block w-full px-4 py-3 bg-white border border-gray-200 rounded-xl shadow-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-300 focus:border-transparent text-base"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 text-base font-semibold text-white bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl shadow-md hover:scale-[1.02] transition-transform duration-200"
                  >
                    Gửi yêu cầu
                  </button>
                  <button type="button" onClick={() => setView("loginForm")} className="inline-flex items-center justify-center gap-2 px-4 py-3 text-base font-semibold border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors duration-200">
                    Quay lại Đăng nhập
                  </button>
                </div>
              </form>
            )}

            {view === "forgotSuccess" && (
              <div className="mt-8 text-center">
                <CheckCircle2 className="mx-auto h-20 w-20 text-emerald-600" />
                <h2 className="mt-4 text-3xl font-bold text-gray-900">Yêu cầu đã được gửi</h2>
                <p className="mt-2 text-base text-gray-600">Vui lòng kiểm tra email của bạn để được hướng dẫn thêm.</p>
                <p className="mt-4 text-sm text-gray-500">Sẽ tự động quay lại sau {countdown} giây...</p>
              </div>
            )}
          </div>

          <div className="mt-8 text-center text-sm text-gray-400">© {new Date().getFullYear()} RTE Education • Bản nội bộ</div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;