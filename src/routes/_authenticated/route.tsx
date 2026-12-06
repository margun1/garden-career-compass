import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Home, LogOut, Menu, MoreHorizontal, PanelLeftClose, PanelLeftOpen, Settings, Target, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { NAV, SETTINGS_NAV } from "@/components/app/nav";
import { PrefsProvider, usePhotoUrl, usePrefs, useProfile } from "@/lib/data";
import { fmtDate, todayKST } from "@/lib/career";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
  },
  component: () => (
    <PrefsProvider>
      <Shell />
    </PrefsProvider>
  ),
});

function NavList({ onNavigate, compact = false }: { onNavigate?: () => void; compact?: boolean }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const items = [...NAV, SETTINGS_NAV];
  return (
    <nav className={compact ? "grid grid-cols-3 gap-2" : "grid gap-1"}>
      {items.map((n) => {
        const active = path === n.to;
        return (
          <Link
            key={n.to}
            to={n.to}
            onClick={onNavigate}
            className={
              compact
                ? `flex flex-col items-center gap-1 rounded-xl border p-3 text-center text-xs ${active ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted"}`
                : `flex items-center gap-2 rounded-md px-3 py-2 text-sm ${active ? "bg-primary font-semibold text-primary-foreground" : "hover:bg-muted"}`
            }
          >
            <n.icon className={compact ? "h-5 w-5" : "h-4 w-4 shrink-0"} />
            <span className="truncate">{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function ProfileMenu() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const profile = useProfile();
  const photo = usePhotoUrl(profile.data?.photo_path);
  const signOut = async () => {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="프로필 메뉴" className="rounded-full">
          {photo.data ? <img src={photo.data} alt="" className="h-8 w-8 rounded-full object-cover" /> : <User className="h-5 w-5" />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild><Link to="/profile"><User className="h-4 w-4" />나의 프로필</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to="/settings"><Settings className="h-4 w-4" />설정</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void signOut()}><LogOut className="h-4 w-4" />로그아웃</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Shell() {
  const { prefs } = usePrefs();
  const layout = prefs.layout;
  const [sheet, setSheet] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isMobileStyle = layout === "mobile";
  const showAside = !isMobileStyle && !(layout === "notion" && collapsed);

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground" data-layout={layout}>
      {showAside && (
        <aside className={`sticky top-0 hidden h-screen shrink-0 overflow-y-auto border-r bg-card p-3 lg:block ${layout === "notion" ? "w-56" : "w-60"}`}>
          <p className="mb-3 px-2 text-xs font-semibold text-muted-foreground">메뉴</p>
          <NavList />
        </aside>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur">
          <div className="flex items-center">
            {!isMobileStyle && (
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="메뉴 열기" onClick={() => setSheet(true)}><Menu className="h-5 w-5" /></Button>
            )}
            {layout === "notion" && (
              <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? "사이드바 펼치기" : "사이드바 접기"} onClick={() => setCollapsed((c) => !c)}>
                {collapsed ? <PanelLeftOpen className="h-5 w-5" /> : <PanelLeftClose className="h-5 w-5" />}
              </Button>
            )}
          </div>
          <div className="min-w-0">
            <Link to="/dashboard" className="block truncate font-bold text-primary">{prefs.app_name}</Link>
            <p className="text-xs text-muted-foreground">오늘 {fmtDate(todayKST())}</p>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" asChild aria-label="테마·레이아웃 설정"><Link to="/settings"><Settings className="h-5 w-5" /></Link></Button>
            <ProfileMenu />
          </div>
        </header>
        <main className={`mx-auto w-full min-w-0 flex-1 p-3 sm:p-5 ${layout === "notion" ? "max-w-3xl" : isMobileStyle ? "max-w-3xl pb-24" : "max-w-7xl"}`}>
          <Outlet />
        </main>
        {isMobileStyle && (
          <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-card">
            {[
              { to: "/dashboard", label: "홈", icon: Home },
              { to: "/schedule", label: "일정", icon: CalendarDays },
              { to: "/m/goal", label: "목표", icon: Target },
            ].map((n) => (
              <Link key={n.to} to={n.to} className={`flex flex-col items-center gap-0.5 py-2 text-xs ${path === n.to ? "text-primary font-semibold" : "text-muted-foreground"}`}>
                <n.icon className="h-5 w-5" />{n.label}
              </Link>
            ))}
            <button type="button" onClick={() => setSheet(true)} className="flex flex-col items-center gap-0.5 py-2 text-xs text-muted-foreground">
              <MoreHorizontal className="h-5 w-5" />더보기
            </button>
          </nav>
        )}
      </div>
      <Sheet open={sheet} onOpenChange={setSheet}>
        <SheetContent side={isMobileStyle ? "bottom" : "left"} className="max-h-[85vh] overflow-y-auto">
          <SheetHeader><SheetTitle>{isMobileStyle ? "전체 메뉴" : "메뉴"}</SheetTitle></SheetHeader>
          <div className="p-3"><NavList compact={isMobileStyle} onNavigate={() => setSheet(false)} /></div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
