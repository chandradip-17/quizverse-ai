"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3, Dumbbell, Flame, FlaskConical, LayoutDashboard, LogOut, Medal, Menu, PanelLeftClose, PanelLeftOpen,
  Settings, Sparkles, Swords, Trophy, UserRound, type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";
import { PlayerAvatar } from "@/components/brand/avatar";
import { Logo } from "@/components/brand/logo";
import { Meter } from "@/components/common/ui";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { api, messageOf } from "@/lib/client-api";

const NAV: { href: string; label: string; icon: LucideIcon }[][] = [
  [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/generate", label: "AI Quiz Generator", icon: Sparkles },
    { href: "/practice", label: "Practice Arena", icon: Dumbbell },
    { href: "/battle", label: "Battle Arena", icon: Swords },
  ],
  [
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { href: "/analytics", label: "Learning Analytics", icon: BarChart3 },
    { href: "/achievements", label: "Achievements", icon: Medal },
  ],
  [
    { href: "/profile", label: "Profile", icon: UserRound },
    { href: "/settings", label: "Settings", icon: Settings },
  ],
];

export interface ShellUser {
  name: string; avatar: string; isGuest: boolean; hasSample: boolean;
  xp: number; level: number; levelName: string; progress: number; streak: number;
}

function NavList({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const path = usePathname();
  return (
    <nav aria-label="App" className="space-y-5">
      {NAV.map((group, g) => (
        <ul key={g} className="space-y-1">
          {group.map(({ href, label, icon: Icon }) => {
            const active = path === href || path.startsWith(`${href}/`);
            const link = (
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-10 items-center gap-3 rounded-lg px-3 text-sm transition-colors",
                  compact && "justify-center px-0",
                  active ? "bg-brand/16 font-medium text-foreground" : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground",
                )}
              >
                <Icon className={cn("size-[1.15rem] shrink-0", active && "text-brand-text")} strokeWidth={1.9} aria-hidden="true" />
                <span className={cn(compact && "sr-only")}>{label}</span>
              </Link>
            );
            return (
              <li key={href}>
                {compact ? (
                  <Tooltip>
                    <TooltipTrigger asChild>{link}</TooltipTrigger>
                    <TooltipContent side="right">{label}</TooltipContent>
                  </Tooltip>
                ) : link}
              </li>
            );
          })}
        </ul>
      ))}
    </nav>
  );
}

function LevelBlock({ user }: { user: ShellUser }) {
  return (
    <div className="border-t border-line pt-4">
      <p className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{user.levelName}</span>
        <span className="text-muted-foreground"><span className="num">{user.xp}</span> XP</span>
      </p>
      <Meter value={user.progress * 100} label="Progress to the next level" className="mt-2.5 h-1.5" />
    </div>
  );
}

export function AppShell({ user, collapsed: initial, children }: { user: ShellUser; collapsed: boolean; children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(initial);
  const [open, setOpen] = useState(false);
  const [leaving, startLeaving] = useTransition();
  const router = useRouter();

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `qv_sidebar=${next ? "collapsed" : "open"};path=/;max-age=31536000;samesite=lax`;
  };
  const signOut = () =>
    startLeaving(async () => {
      try {
        await api("/auth/logout", {});
        router.push("/");
        router.refresh();
      } catch (e) {
        toast.error(messageOf(e));
      }
    });

  return (
    <div className={cn("min-h-dvh lg:grid", collapsed ? "lg:grid-cols-[4.75rem_minmax(0,1fr)]" : "lg:grid-cols-[16.5rem_minmax(0,1fr)]")}>
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-elevated focus:px-4 focus:py-2">Skip to content</a>

      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-[color-mix(in_srgb,var(--surface)_45%,var(--background))] px-3.5 py-5 lg:flex">
        <div className={cn("mb-7 flex h-10 items-center", collapsed ? "justify-center" : "justify-between pl-2")}>
          {!collapsed && <Link href="/dashboard" className="flex items-center" aria-label="Dashboard"><Logo /></Link>}
          <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed} className="text-muted-foreground aria-expanded:bg-transparent hover:aria-expanded:bg-white/[0.05]">
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
        </div>
        <div className="-mx-1 flex-1 overflow-y-auto px-1"><NavList compact={collapsed} /></div>
        {!collapsed && <LevelBlock user={user} />}
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line px-4 glass sm:px-8">
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></Button>
            </SheetTrigger>
            <SheetContent side="left" className="gap-6 overflow-y-auto p-5">
              <SheetTitle><Logo /></SheetTitle>
              <SheetDescription className="sr-only">App navigation</SheetDescription>
              <NavList onNavigate={() => setOpen(false)} />
              <div className="mt-auto"><LevelBlock user={user} /></div>
            </SheetContent>
          </Sheet>
          <Link href="/dashboard" className="flex items-center lg:hidden" aria-label="Dashboard"><Logo compact className="sm:hidden" /><Logo className="hidden sm:inline-flex" /></Link>

          {user.isGuest && (
            <Link href="/settings#demo" className="hidden items-center gap-2 rounded-lg px-2 py-1 text-sm text-muted-foreground hover:text-foreground md:inline-flex">
              <FlaskConical className="size-4 text-signal" aria-hidden="true" />
              {user.hasSample ? "Guest profile with sample history" : "Guest profile"}
            </Link>
          )}

          <div className="ml-auto flex items-center gap-1 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 px-2 text-sm" title="Days in a row with a finished quiz">
              <Flame className={cn("size-[1.15rem]", user.streak ? "text-warn" : "text-muted-foreground")} aria-hidden="true" />
              <span className="num">{user.streak}</span>
              <span className="sr-only">day streak</span>
            </span>
            <span className="hidden text-sm text-muted-foreground sm:inline">Level <span className="num text-foreground">{user.level}</span></span>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Account menu" className="ml-1 rounded-[28%]"><PlayerAvatar id={user.avatar} /></button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="truncate text-sm text-foreground">{user.name}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild className="h-9"><Link href="/profile"><UserRound /> Profile</Link></DropdownMenuItem>
                <DropdownMenuItem asChild className="h-9"><Link href="/settings"><Settings /> Settings</Link></DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="h-9" disabled={leaving} onSelect={signOut}><LogOut /> {user.isGuest ? "End guest session" : "Log out"}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main id="content" className="mx-auto w-full max-w-[82rem] flex-1 px-4 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  );
}
