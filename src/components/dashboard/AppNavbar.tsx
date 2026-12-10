"use client";

import Link from "next/link";
import { signOut } from "next-auth/react";
import { LogOut, Plus } from "lucide-react";

interface AppNavbarProps {
  userName: string;
  userEmail: string;
  plan: string;
}

export function AppNavbar({ userName, userEmail, plan }: AppNavbarProps) {
  return (
    <header className="border-b border-slate-200 bg-white sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/app" className="flex items-center gap-2 font-bold text-lg text-slate-900">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white text-sm font-extrabold">
              P
            </span>
            <span>PagePakka</span>
          </Link>

          <Link
            href="/app"
            className="hidden sm:inline-block text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            Dashboard
          </Link>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/app/pages/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-emerald-700 transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Page</span>
          </Link>

          <div className="hidden md:flex flex-col items-end text-right">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-medium text-slate-800">{userName}</span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                {plan}
              </span>
            </div>
            <span className="text-xs text-slate-500">{userEmail}</span>
          </div>

          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            title="Log out"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}
