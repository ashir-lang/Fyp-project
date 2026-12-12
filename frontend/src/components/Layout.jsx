import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Building2,
  Users,
  BookOpen,
  GraduationCap,
  DoorOpen,
  Clock,
  Sparkles,
  UserCircle,
  CalendarDays,
  ArrowLeftRight,
  LogOut,
} from 'lucide-react';

const adminNav = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/departments', label: 'Departments', icon: Building2 },
  { to: '/admin/teachers', label: 'Teachers', icon: Users },
  { to: '/admin/subjects', label: 'Subjects', icon: BookOpen },
  { to: '/admin/classes', label: 'Classes & Sections', icon: GraduationCap },
  { to: '/admin/rooms', label: 'Rooms & Labs', icon: DoorOpen },
  { to: '/admin/semesters', label: 'Semesters & Slots', icon: Clock },
  { to: '/admin/timetable', label: 'AI Timetable', icon: Sparkles },
  { to: '/admin/profile', label: 'Profile', icon: UserCircle },
];

const teacherNav = [
  { to: '/teacher', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/teacher/timetable', label: 'Weekly Timetable', icon: CalendarDays },
  { to: '/teacher/exchanges', label: 'Slot Exchange', icon: ArrowLeftRight },
  { to: '/teacher/profile', label: 'My Profile', icon: UserCircle },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const navItems = user?.role === 'admin' ? adminNav : teacherNav;

  const handleLogout = () => {
    const wasAdmin = user?.role === 'admin';
    logout();
    navigate(wasAdmin ? '/admin/login' : '/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Light, Clean Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 text-slate-700 flex flex-col shrink-0 shadow-xs">
        <div className="px-6 py-5 border-b border-slate-100 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white font-bold shadow-xs">
            U
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-sm tracking-wide">UniSchedule AI</h1>
            <p className="text-xs font-medium text-indigo-600 capitalize">{user?.role} Portal</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-2xs border border-indigo-100'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="mb-3 px-2">
            <p className="text-sm font-semibold text-slate-900 truncate">{user?.full_name}</p>
            <p className="text-xs text-slate-500 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
