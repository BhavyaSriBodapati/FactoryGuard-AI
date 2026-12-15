import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Factory, Activity, ShieldAlert, ListOrdered, Lightbulb,
  FileBarChart, Bell, Settings, ShieldCheck, Menu, X, LogOut, Bot,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useFactoryData } from '@/lib/useFactoryData';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/production', label: 'Production Monitoring', icon: Factory },
  { to: '/machines', label: 'Machine Health', icon: Activity },
  { to: '/early-warning', label: 'AI Early Warning', icon: ShieldAlert },
  { to: '/risks', label: 'Risk Prioritisation', icon: ListOrdered },
  { to: '/recommendations', label: 'AI Recommendations', icon: Lightbulb },
  { to: '/assistant', label: 'AI Assistant', icon: Bot },
  { to: '/reports', label: 'Reports & Analytics', icon: FileBarChart },
  { to: '/alerts', label: 'Alerts & Notifications', icon: Bell },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppLayout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { alerts, settings } = useFactoryData();
  const navigate = useNavigate();
  const activeAlerts = alerts.filter((a) => a.status !== 'resolved').length;

  const nav = (
    <nav className="flex-1 space-y-0.5 px-3 py-4 overflow-y-auto">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
              isActive
                ? 'bg-navy-700/60 text-white'
                : 'text-navy-100/80 hover:bg-navy-700/40 hover:text-white'
            }`
          }
        >
          <Icon className="h-[18px] w-[18px] shrink-0" />
          <span className="flex-1">{label}</span>
          {to === '/alerts' && activeAlerts > 0 && (
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
              {activeAlerts}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );

  const sidebarInner = (
    <div className="flex h-full flex-col bg-navy-900">
      <div className="flex items-center gap-3 px-5 py-5 border-b border-navy-700/50">
        <div className="rounded-lg bg-navy-700/60 p-2">
          <ShieldCheck className="h-6 w-6 text-sky-300" />
        </div>
        <div>
          <p className="text-white font-bold leading-tight">FactoryGuard AI</p>
          <p className="text-[11px] text-navy-200/70">Early Warning System</p>
        </div>
      </div>
      {nav}
      <div className="border-t border-navy-700/50 px-3 py-3">
        <div className="rounded-lg bg-navy-800/60 px-3 py-2.5">
          <p className="text-xs font-semibold text-white truncate">{settings?.factory_name ?? 'FactoryGuard Plant'}</p>
          <p className="text-[11px] text-navy-200/70">{settings?.factory_location ?? ''}</p>
        </div>
        <button
          onClick={() => navigate('/entry')}
          className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-navy-100/70 hover:bg-navy-700/40 hover:text-white transition-colors"
        >
          <LogOut className="h-[18px] w-[18px]" /> Exit demo
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col">{sidebarInner}</aside>

      {/* Mobile sidebar */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 flex flex-col shadow-xl">{sidebarInner}</aside>
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Mobile top bar */}
        <header className="flex items-center justify-between bg-navy-900 px-4 py-3 lg:hidden">
          <button
            onClick={() => setOpen((v) => !v)}
            className="rounded-lg p-2 text-navy-100 hover:bg-navy-700/50"
            aria-label="Toggle navigation"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-sky-300" />
            <span className="font-bold text-white text-sm">FactoryGuard AI</span>
          </div>
          <div className="w-9" />
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
