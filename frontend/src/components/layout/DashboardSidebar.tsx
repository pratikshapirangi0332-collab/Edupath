import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, BookOpen, Brain, Briefcase, FileText, Video, Map,
  Calendar, Award, Bell, Settings, LogOut, Menu,
  GraduationCap, BarChart2, BookMarked, Code2, X
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';
import { Avatar } from '../ui/Card';
import { EduPathLogo } from '../brand/EduPathLogo';

const navItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/student/dashboard' },
  { icon: BookOpen, label: 'My Courses', href: '/student/dashboard/courses' },
  { icon: Brain, label: 'My Quizzes', href: '/student/dashboard/quizzes' },
  { icon: Code2, label: 'Coding Arena', href: '/student/dashboard/coding' },
  { icon: Briefcase, label: 'Opportunities', href: '/student/dashboard/opportunities' },
  { icon: FileText, label: 'VTU & Notes', href: '/student/dashboard/resources' },
  { icon: Video, label: 'Video Lessons', href: '/student/dashboard/videos' },
  { icon: Map, label: 'Roadmaps', href: '/student/dashboard/roadmaps' },
  { icon: GraduationCap, label: 'VTU Portal', href: '/student/dashboard/vtu' },
  { icon: Calendar, label: 'Timetable', href: '/student/dashboard/timetable' },
  { icon: Award, label: 'Certificates', href: '/student/dashboard/certificates' },
  { icon: BarChart2, label: 'Progress', href: '/student/dashboard/progress' },
  { icon: BookMarked, label: 'Saved Items', href: '/student/dashboard/saved' },
];

const bottomItems = [
  { icon: Bell, label: 'Notifications', href: '/student/dashboard/notifications' },
  { icon: Settings, label: 'Settings', href: '/student/dashboard/settings' },
];

interface DashboardSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export default function DashboardSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: DashboardSidebarProps) {
  const { user, logout, resolveMediaUrl } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (href: string) =>
    location.pathname === href || (href !== '/student/dashboard' && location.pathname.startsWith(href));

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={cn(
          'fixed left-0 top-0 h-screen bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-700 flex flex-col z-40 transition-all duration-300',
          collapsed ? 'lg:w-[72px]' : 'lg:w-64',
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Logo + Hamburger toggle above Dashboard */}
        <div
          className={cn(
            'flex items-center h-16 px-4 border-b border-slate-200 dark:border-slate-700 shrink-0',
            collapsed ? 'lg:justify-center justify-between' : 'justify-between'
          )}
        >
          {!collapsed && (
            <Link to="/" className="flex items-center" onClick={onCloseMobile}>
              <EduPathLogo size="md" showText />
            </Link>
          )}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:inline-flex p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
              aria-label={collapsed ? 'Open sidebar' : 'Close sidebar'}
              title={collapsed ? 'Open sidebar' : 'Close sidebar'}
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Nav items */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {navItems.map(({ icon: Icon, label, href }) => (
            <Link
              key={href}
              to={href}
              onClick={onCloseMobile}
              title={collapsed ? label : undefined}
              className={cn(
                'sidebar-item',
                isActive(href) && 'active',
                collapsed && 'lg:justify-center lg:px-2'
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span className="text-sm truncate">{label}</span>}
            </Link>
          ))}
        </nav>

        {/* Bottom section */}
        <div className="px-3 py-3 border-t border-slate-200 dark:border-slate-700 space-y-1">
          {bottomItems.map(({ icon: Icon, label, href }) => (
            <Link
              key={href}
              to={href}
              onClick={onCloseMobile}
              title={collapsed ? label : undefined}
              className={cn(
                'sidebar-item',
                isActive(href) && 'active',
                collapsed && 'lg:justify-center lg:px-2'
              )}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span className="text-sm">{label}</span>}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={cn(
              'sidebar-item w-full text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600',
              collapsed && 'lg:justify-center lg:px-2'
            )}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="text-sm">Sign Out</span>}
          </button>
        </div>

        {/* User info */}
        {!collapsed && user && (
          <Link
            to="/profile"
            onClick={onCloseMobile}
            className="flex items-center gap-3 px-4 py-3.5 border-t border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Avatar src={resolveMediaUrl(user.profilePhoto)} name={user.name} size="sm" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {user.branch} · Sem {user.semester}
              </p>
            </div>
          </Link>
        )}
      </aside>
    </>
  );
}
