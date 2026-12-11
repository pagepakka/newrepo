"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  BarChart3,
  Files,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Send,
  X,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/Primitives";

interface AppNavbarProps {
  userName: string;
  userEmail: string;
  plan: string;
}

const navigation = [
  { label: "Overview", href: "/app", icon: LayoutDashboard },
  { label: "Pages", href: "/app#pages", icon: Files },
  { label: "Analytics", href: "/app#analytics", icon: BarChart3 },
  { label: "Tracking", href: "/app/tracking-only/new", icon: Send },
];

function isNavigationActive(label: string, pathname: string) {
  if (label === "Overview") return pathname === "/app";
  if (label === "Pages") return pathname.startsWith("/app/pages/");
  if (label === "Analytics") return pathname.endsWith("/analytics");
  return pathname.includes("/tracking");
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Image
        src="/logo.svg"
        alt="PagePakka"
        width={156}
        height={36}
        className={`h-8 w-auto shrink-0${compact ? " max-w-28" : ""}`}
      />
    </span>
  );
}

function NavigationLinks({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav aria-label="Primary navigation" className="space-y-1">
      <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
        Workspace
      </p>
      {navigation.map(({ label, href, icon: Icon }) => {
        const active = isNavigationActive(label, pathname);
        return (
          <Link
            key={label}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`group flex min-h-10 items-center gap-3 rounded-control px-3 text-sm font-medium transition-colors duration-150 motion-reduce:transition-none ${
              active
                ? "bg-brand-soft text-brand"
                : "text-muted hover:bg-surface-muted hover:text-foreground"
            }`}
          >
            <Icon
              aria-hidden="true"
              className={`size-[18px] shrink-0 ${active ? "text-brand" : "text-muted-foreground group-hover:text-foreground"}`}
              strokeWidth={1.8}
            />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AppNavbar({ userName, userEmail, plan }: AppNavbarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const mobileDialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const menuButton = menuButtonRef.current;
    closeButtonRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }

      if (event.key !== "Tab" || !mobileDialogRef.current) return;
      const focusable = mobileDialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])'
      );
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      menuButton?.focus();
    };
  }, [mobileOpen]);

  const accountInitial = userName.trim().charAt(0).toUpperCase() || "U";
  const sectionTitle = pathname === "/app"
    ? "Workspace overview"
    : pathname === "/app/pages/new"
      ? "Create a page"
      : pathname.endsWith("/edit")
        ? "Page editor"
        : pathname.endsWith("/analytics")
          ? "Page analytics"
          : pathname.includes("/tracking")
            ? "Tracking setup"
            : "PagePakka workspace";

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Link href="/app" aria-label="PagePakka overview">
            <BrandMark />
          </Link>
        </div>

        <div className="flex-1 px-3 py-6">
          <NavigationLinks pathname={pathname} />

          <div className="mt-6 border-t border-border pt-5">
            <ButtonLink href="/app/pages/new" className="w-full justify-center">
              <Plus aria-hidden="true" className="size-4" />
              Create a page
            </ButtonLink>
          </div>
        </div>

        <div className="border-t border-border p-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
              {accountInitial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{userName}</p>
              <p className="truncate text-xs text-muted-foreground">{userEmail || `${plan} plan`}</p>
            </div>
            <span className="rounded-full border border-border bg-surface-muted px-2 py-1 text-[10px] font-semibold tracking-wide text-muted">
              {plan}
            </span>
          </div>
        </div>
      </aside>

      <header className="fixed inset-x-0 top-0 z-30 h-16 border-b border-border bg-surface/95 backdrop-blur lg:left-64">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuButtonRef}
              type="button"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-app-navigation"
              onClick={() => setMobileOpen(true)}
              className="inline-flex size-10 items-center justify-center rounded-control border border-border bg-surface text-muted transition-colors hover:bg-surface-muted hover:text-foreground lg:hidden"
            >
              <Menu aria-hidden="true" className="size-5" />
            </button>

            <Link href="/app" className="lg:hidden" aria-label="PagePakka overview">
              <BrandMark />
            </Link>
            <div className="hidden min-w-0 lg:block">
              <p className="text-xs font-medium text-muted-foreground">Workspace</p>
              <p className="truncate text-sm font-semibold text-foreground">{sectionTitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <ButtonLink href="/app/pages/new" size="sm" className="hidden sm:inline-flex">
              <Plus aria-hidden="true" className="size-4" />
              New page
            </ButtonLink>

            <div className="hidden min-w-0 text-right md:block">
              <p className="max-w-40 truncate text-sm font-medium text-foreground">{userName}</p>
              <p className="max-w-40 truncate text-xs text-muted-foreground">{userEmail}</p>
            </div>

            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              aria-label="Log out"
              title="Log out"
              className="inline-flex size-10 items-center justify-center gap-2 rounded-control border border-border bg-surface text-muted transition-colors hover:bg-surface-muted hover:text-foreground sm:w-auto sm:px-3"
            >
              <LogOut aria-hidden="true" className="size-4" />
              <span className="hidden text-sm font-medium sm:inline">Log out</span>
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-slate-950/35"
          />
          <div
            id="mobile-app-navigation"
            ref={mobileDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="PagePakka navigation"
            className="relative flex h-full w-[min(20rem,86vw)] flex-col border-r border-border bg-surface shadow-raised"
          >
            <div className="flex h-16 items-center justify-between border-b border-border px-5">
              <Link href="/app" onClick={() => setMobileOpen(false)} aria-label="PagePakka overview">
                <BrandMark />
              </Link>
              <button
                ref={closeButtonRef}
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-control text-muted hover:bg-surface-muted hover:text-foreground"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </div>

            <div className="flex-1 px-3 py-6">
              <NavigationLinks
                pathname={pathname}
                onNavigate={() => setMobileOpen(false)}
              />
              <div className="mt-6 border-t border-border pt-5">
                <ButtonLink
                  href="/app/pages/new"
                  onClick={() => setMobileOpen(false)}
                  className="w-full justify-center"
                >
                  <Plus aria-hidden="true" className="size-4" />
                  Create a page
                </ButtonLink>
              </div>
            </div>

            <div className="border-t border-border p-4">
              <p className="truncate text-sm font-semibold text-foreground">{userName}</p>
              <p className="truncate text-xs text-muted-foreground">{userEmail || `${plan} plan`}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
