'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FlaskConical,
  Sparkles,
  BarChart3,
  ClipboardCheck,
  QrCode,
  Menu,
  X,
  Bell,
  Microscope,
} from 'lucide-react';
import { useScalecarb } from '@/components/ScalecarbProvider';
import { SignOutButton } from '@/components/SignOutButton';
import { SisiqBrand } from '@/components/SisiqBrand';

interface AppShellProps {
  title: string;
  subtitle: string;
  statusText: string;
  statusVariant?: 'default' | 'ai';
  children: React.ReactNode;
}

const NAV_ITEMS = [
  {
    href: '/dashboard',
    label: 'Ringkasan Dashboard',
    icon: LayoutDashboard,
  },
  {
    href: '/raw-material',
    label: 'Intelijen Bahan Baku',
    icon: Microscope,
  },
  {
    href: '/ai-optimization',
    label: 'Optimasi Grafitisasi',
    icon: Sparkles,
    badge: 'INTI',
  },
  {
    href: '/quality-prediction',
    label: 'Prediksi Kualitas',
    icon: BarChart3,
  },
  {
    href: '/batch-monitoring',
    label: 'Pemantauan Batch',
    icon: ClipboardCheck,
  },
  {
    href: '/material-traceability',
    label: 'Ketertelusuran Digital',
    icon: QrCode,
  },
];

export function AppShell({
  title,
  subtitle,
  statusText,
  statusVariant = 'default',
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const { notifications, markAllNotificationsRead } = useScalecarb();

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    if (notifOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  return (
    <div className="min-h-screen flex bg-light-background text-light-on-background">
      {/* Left Sidebar Navigation (Desktop) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-navy text-on-navy min-h-screen justify-between border-r border-navy-muted sticky top-0 h-screen">
        <div className="flex flex-col gap-6 p-4">
          <Link
            href="/dashboard"
            className="flex justify-center px-2 py-2 rounded hover:bg-navy-muted transition-colors duration-150"
          >
            <SisiqBrand inverse />
          </Link>

          <nav aria-label="Navigasi Utama" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded transition-colors duration-150 ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-inverse-on-surface hover:bg-navy-muted'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-[18px] h-[18px] shrink-0" />
                    <span className="font-label text-sm font-semibold truncate whitespace-nowrap">
                      {item.label}
                    </span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-label text-[11px] font-semibold shrink-0 ${
                        isActive
                          ? 'bg-navy text-light-inverse-primary'
                          : 'bg-navy-muted text-light-inverse-primary'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Prototype Disclaimer */}
        <div className="p-4">
          <div className="rounded bg-navy-muted p-3 flex flex-col gap-1 border border-light-outline">
            <div className="flex items-center gap-1.5 text-light-inverse-primary">
              <FlaskConical className="w-4 h-4 shrink-0" />
              <span className="font-label text-[11px] font-semibold tracking-wide">
                Prototipe Riset Awal
              </span>
            </div>
            <p className="font-body text-xs text-light-inverse-on-surface opacity-90 leading-relaxed">
              Menggunakan data simulasi untuk validasi konsep anoda bio-karbon sisik ikan.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi"
        >
          <div
            className="fixed inset-0 bg-navy/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 max-w-full bg-navy text-on-navy min-h-screen p-4 flex flex-col justify-between z-50">
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <SisiqBrand inverse compact />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Tutup menu"
                  className="p-1.5 rounded hover:bg-navy-muted text-on-navy"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded font-label text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-light-primary text-light-on-primary'
                          : 'text-light-inverse-on-surface hover:bg-navy-muted'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-[18px] h-[18px] shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {item.badge && (
                        <span className="px-1.5 py-0.5 rounded bg-navy-muted text-light-inverse-primary text-[11px]">
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>
            <div className="rounded bg-navy-muted p-3 flex flex-col gap-1 border border-light-outline">
              <div className="flex items-center gap-1.5 text-light-inverse-primary">
                <FlaskConical className="w-4 h-4 shrink-0" />
                <span className="font-label text-[11px] font-semibold">
                  Prototipe Riset Awal
                </span>
              </div>
              <p className="font-body text-xs text-light-inverse-on-surface opacity-90">
                Data simulasi untuk validasi konsep anoda bio-karbon sisik ikan.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-light-surface border-b border-light-outline-variant px-6 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant text-navy hover:bg-light-surface-container-low"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-xl font-semibold text-navy truncate">
                {title}
              </h1>
              <p className="font-body text-xs text-light-on-surface-variant hidden sm:block truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {statusVariant === 'ai' ? (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-light-primary-container text-light-on-primary-container whitespace-nowrap shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
                <span className="font-label text-[11px] font-semibold">
                  {statusText}
                </span>
              </span>
            ) : (
              <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-light-surface-container text-navy border border-light-outline-variant whitespace-nowrap shrink-0">
                <span className="font-label text-[11px] font-semibold">
                  {statusText}
                </span>
              </span>
            )}

            {/* Notification Popover */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifikasi sistem"
                aria-expanded={notifOpen}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded bg-light-surface text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low hover:text-navy transition-colors duration-150"
              >
                <Bell className="w-[18px] h-[18px]" />
                {unreadCount > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-light-primary" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-light-surface rounded-md border border-light-outline-variant shadow-md p-4 z-30">
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-label text-xs font-semibold text-navy">
                      Notifikasi Riset Terbaru
                    </p>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="font-label text-[11px] font-semibold text-light-primary hover:underline"
                      >
                        Tandai dibaca
                      </button>
                    )}
                  </div>
                  <div className="flex flex-col gap-2 text-xs text-light-on-surface-variant">
                    {notifications.slice(0, 4).map((notif) => (
                      <Link
                        key={notif.id}
                        href={notif.href}
                        onClick={() => setNotifOpen(false)}
                        className={`p-2.5 rounded border transition-colors ${
                          notif.unread
                            ? 'bg-light-surface-container-low border-light-primary/30'
                            : 'bg-light-surface border-light-outline-variant/60'
                        } hover:bg-light-surface-container`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <p className="font-label text-[11px] font-semibold text-navy">
                            {notif.title}
                          </p>
                          <span className="font-mono text-[10px] text-light-outline">
                            {notif.time}
                          </span>
                        </div>
                        <p className="leading-snug">{notif.description}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2 pl-3 border-l border-light-outline-variant">
              <div className="w-9 h-9 rounded-full bg-navy text-on-navy flex items-center justify-center font-headline text-xs font-semibold shrink-0">
                NK
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="font-label text-xs font-semibold text-navy whitespace-nowrap">
                  Dr. Nadia Kusuma
                </span>
                <span className="font-body text-xs text-light-on-surface-variant whitespace-nowrap">
                  Peneliti Material
                </span>
              </div>
              <SignOutButton />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 p-6 max-w-[1440px] w-full mx-auto flex flex-col gap-6">
          {children}
        </main>
      </div>
    </div>
  );
}
