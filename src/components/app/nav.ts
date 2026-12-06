import { Award, Briefcase, CalendarDays, FileText, GraduationCap, Home, Lightbulb, Settings, Target, Trophy, User, Wallet, Search } from "lucide-react";

export const NAV = [
  { to: "/dashboard", label: "홈 대시보드", icon: Home },
  { to: "/m/employment", label: "경력 관리", icon: Briefcase },
  { to: "/m/certificate", label: "자격증 관리", icon: Award },
  { to: "/m/learning", label: "자기계발 관리", icon: GraduationCap },
  { to: "/m/application", label: "취업·이직 관리", icon: Search },
  { to: "/m/achievement", label: "업무 성과 관리", icon: Trophy },
  { to: "/m/goal", label: "커리어 목표 관리", icon: Target },
  { to: "/resume", label: "이력서·포트폴리오", icon: FileText },
  { to: "/schedule", label: "일정 및 할 일", icon: CalendarDays },
  { to: "/m/skill", label: "역량 및 기술 관리", icon: Lightbulb },
  { to: "/m/income", label: "연봉 및 소득 관리", icon: Wallet },
  { to: "/profile", label: "나의 프로필", icon: User },
] as const;
export const SETTINGS_NAV = { to: "/settings", label: "설정", icon: Settings } as const;
