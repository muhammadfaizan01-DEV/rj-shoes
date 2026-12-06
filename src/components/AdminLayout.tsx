import { useEffect, useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MoreHorizontal,
  Package,
  Settings,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { apiRequest } from '../lib/api';
import { Logo } from './Logo';
import { PageLoader } from './BrandLoader';
import type { AnalyticsData } from '../types';

const NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/coupons', label: 'Coupons', icon: Tag },
  { to: '/admin/messages', label: 'Messages', icon: Mail },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export function AdminLayout() {
  const { user, loading, logout } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingOrders, setPendingOrders] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);

  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    apiRequest<AnalyticsData>('/api/admin/analytics')
      .then((res) => {
        setPendingOrders(res.kpis.pendingOrders);
        setUnreadMessages(res.kpis.unreadMessages);
      })
      .catch(() => {});
  }, [user, location.pathname]);

  if (loading) {
    return <PageLoader dark label="Verifying Admin Session..." />;
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const handleLogout = async () => {
    await logout();
    showToast('Logged out of Admin Dashboard', 'info');
    navigate('/admin/login');
  };

  const currentTitle =
    NAV_ITEMS.find((item) =>
      item.exact ? location.pathname === item.to : location.pathname.startsWith(item.to)
    )?.label || 'Dashboard';

  return (
    <div className="min-h-screen bg-[#F5F4F0] flex">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Dark Luxury Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#0B0B0E] text-zinc-200 flex flex-col border-r border-white/10 transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
          <Link to="/admin" onClick={() => setSidebarOpen(false)}>
            <Logo size="sm" variant="light" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin menu"
            className="lg:hidden text-zinc-400 hover:text-white p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = item.exact
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            const Icon = item.icon;
            const badgeCount =
              item.to === '/admin/orders'
                ? pendingOrders
                : item.to === '/admin/messages'
                  ? unreadMessages
                  : 0;

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#E5C67B] to-[#C49A3A] text-[#0E0E11] shadow-md font-extrabold'
                    : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {badgeCount > 0 && (
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                      active ? 'bg-[#0E0E11] text-white' : 'bg-[#C81E24] text-white'
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-2">
          <Link
            to="/"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-[#E5C67B] bg-white/5 hover:bg-white/10"
          >
            <span>View Live Store</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <div className="px-3 py-2.5 rounded-xl bg-white/5 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#C49A3A] text-[#0E0E11] font-extrabold text-xs flex items-center justify-center shrink-0">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 text-xs text-zinc-400">
              <p className="font-bold text-white truncate">{user.name}</p>
              <p className="truncate">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-red-300 hover:bg-red-950/60 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Desktop Header */}
        <header className="bg-white/95 backdrop-blur-md border-b border-black/8 px-4 sm:px-6 py-3 flex items-center justify-between sticky top-0 z-30 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-xl border border-zinc-200 text-zinc-700 hover:bg-zinc-50 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9B7019]">
                RJ Shoes Admin
              </p>
              <h1 className="text-sm sm:text-base font-extrabold text-[#0E0E11] truncate">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-bold bg-[#F3F2EE] hover:bg-[#EAE8E1] text-[#0E0E11] px-3 py-1.5 rounded-full border border-black/8"
            >
              <span>Store</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
            <span className="hidden sm:inline-block text-xs font-bold bg-amber-100 text-amber-900 px-3 py-1.5 rounded-full">
              Role: Admin
            </span>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-6 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Fixed Mobile Admin Bottom Navigation */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-black/8 shadow-[0_-6px_24px_rgba(0,0,0,0.08)] no-print"
      >
        <div className="grid grid-cols-5 h-16">
          <Link
            to="/admin"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              location.pathname === '/admin' ? 'text-[#0E0E11]' : 'text-zinc-500'
            }`}
          >
            <LayoutDashboard
              className={`w-5 h-5 ${location.pathname === '/admin' ? 'text-[#C49A3A]' : ''}`}
            />
            <span>Home</span>
          </Link>

          <Link
            to="/admin/orders"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold relative ${
              location.pathname.startsWith('/admin/orders') ? 'text-[#0E0E11]' : 'text-zinc-500'
            }`}
          >
            <div className="relative">
              <ShoppingBag
                className={`w-5 h-5 ${
                  location.pathname.startsWith('/admin/orders') ? 'text-[#C49A3A]' : ''
                }`}
              />
              {pendingOrders > 0 && (
                <span className="absolute -top-1.5 -right-2.5 bg-[#C81E24] text-white text-[9px] font-extrabold min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center">
                  {pendingOrders}
                </span>
              )}
            </div>
            <span>Orders</span>
          </Link>

          <Link
            to="/admin/products"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              location.pathname.startsWith('/admin/products') ? 'text-[#0E0E11]' : 'text-zinc-500'
            }`}
          >
            <Package
              className={`w-5 h-5 ${
                location.pathname.startsWith('/admin/products') ? 'text-[#C49A3A]' : ''
              }`}
            />
            <span>Products</span>
          </Link>

          <Link
            to="/admin/categories"
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
              location.pathname.startsWith('/admin/categories') ? 'text-[#0E0E11]' : 'text-zinc-500'
            }`}
          >
            <FolderTree
              className={`w-5 h-5 ${
                location.pathname.startsWith('/admin/categories') ? 'text-[#C49A3A]' : ''
              }`}
            />
            <span>Categories</span>
          </Link>

          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-zinc-500"
          >
            <div className="relative">
              <MoreHorizontal className="w-5 h-5" />
              {unreadMessages > 0 && (
                <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-blue-600" />
              )}
            </div>
            <span>More</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
