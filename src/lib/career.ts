// Shared data model, menu configs, validation and calculations for every career menu.
export type RecordType =
  | "employment" | "certificate" | "learning" | "application" | "achievement" | "goal"
  | "resume" | "portfolio" | "event" | "task" | "skill" | "income" | "memo";

export type Payload = Record<string, string | number | boolean | null>;
export interface CareerRecord {
  id: string;
  user_id: string;
  type: RecordType;
  title: string;
  payload: Payload;
  created_at: string;
  updated_at: string;
}

export type FieldKind = "text" | "textarea" | "date" | "datetime" | "time" | "select" | "percent" | "url" | "bool" | "money" | "level" | "year";
export interface Field {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  options?: string[];
}
export interface MenuConfig {
  type: RecordType;
  label: string;
  path: string;
  titleKey: string;
  fields: Field[];
  filter?: { label: string; options: string[]; match: (r: CareerRecord, opt: string) => boolean };
  subtitle?: (r: CareerRecord) => string;
}

export const DEFAULT_APP_NAME = "정원'ⓢ 커리어 경영비서";

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));
export const num = (v: unknown) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const MENUS: Record<string, MenuConfig> = {
  employment: {
    type: "employment", label: "경력 관리", path: "employment", titleKey: "company",
    fields: [
      { key: "company", label: "직장명", kind: "text", required: true },
      { key: "department", label: "부서", kind: "text" },
      { key: "start", label: "입사일", kind: "date", required: true },
      { key: "end", label: "퇴사일", kind: "date" },
      { key: "current", label: "재직 중", kind: "bool" },
      { key: "position", label: "직급", kind: "text" },
      { key: "duties", label: "담당업무", kind: "textarea" },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    subtitle: (r) => `${str(r.payload["position"])} · ${fmtDate(str(r.payload["start"]))} ~ ${r.payload["current"] ? "재직 중" : fmtDate(str(r.payload["end"]))}`,
  },
  certificate: {
    type: "certificate", label: "자격증 관리", path: "certificate", titleKey: "name",
    fields: [
      { key: "name", label: "자격증명", kind: "text", required: true },
      { key: "issuer", label: "발급기관", kind: "text" },
      { key: "status", label: "상태", kind: "select", required: true, options: ["취득 완료", "취득 예정"] },
      { key: "acquired", label: "취득일", kind: "date" },
      { key: "exam", label: "시험일", kind: "date" },
      { key: "renewal", label: "갱신일", kind: "date" },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    filter: { label: "상태", options: ["취득 완료", "취득 예정"], match: (r, o) => r.payload["status"] === o },
    subtitle: (r) => [str(r.payload["status"]), r.payload["exam"] ? `시험 ${fmtDate(str(r.payload["exam"]))}` : "", r.payload["renewal"] ? `갱신 ${fmtDate(str(r.payload["renewal"]))}` : ""].filter(Boolean).join(" · "),
  },
  learning: {
    type: "learning", label: "자기계발 관리", path: "learning", titleKey: "title",
    fields: [
      { key: "kind", label: "유형", kind: "select", required: true, options: ["공부", "교육", "강의", "독서"] },
      { key: "title", label: "제목", kind: "text", required: true },
      { key: "org", label: "기관 또는 저자", kind: "text" },
      { key: "start", label: "시작일", kind: "date" },
      { key: "due", label: "종료 예정일", kind: "date" },
      { key: "progress", label: "진행률(%)", kind: "percent" },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    filter: { label: "진행", options: ["진행 중", "완료"], match: (r, o) => (num(r.payload["progress"]) >= 100) === (o === "완료") },
    subtitle: (r) => `${str(r.payload["kind"])} · 진행률 ${num(r.payload["progress"])}%`,
  },
  application: {
    type: "application", label: "취업·이직 관리", path: "application", titleKey: "company",
    fields: [
      { key: "company", label: "기업명", kind: "text", required: true },
      { key: "role", label: "직무", kind: "text", required: true },
      { key: "url", label: "채용공고 URL", kind: "url" },
      { key: "applied", label: "지원일", kind: "date" },
      { key: "interview", label: "면접일시", kind: "datetime" },
      { key: "status", label: "상태", kind: "select", required: true, options: ["관심", "지원", "면접", "합격", "불합격"] },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    filter: { label: "상태", options: ["관심", "지원", "면접", "합격", "불합격"], match: (r, o) => r.payload["status"] === o },
    subtitle: (r) => `${str(r.payload["role"])} · ${str(r.payload["status"])}`,
  },
  achievement: {
    type: "achievement", label: "업무 성과 관리", path: "achievement", titleKey: "project",
    fields: [
      { key: "project", label: "프로젝트명", kind: "text", required: true },
      { key: "workplace", label: "소속 직장", kind: "text" },
      { key: "start", label: "기간 시작", kind: "date" },
      { key: "end", label: "기간 종료", kind: "date" },
      { key: "role", label: "담당 역할", kind: "text" },
      { key: "results", label: "업무실적", kind: "textarea" },
      { key: "highlights", label: "주요 성과", kind: "textarea" },
      { key: "link", label: "참고 링크", kind: "url" },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    subtitle: (r) => [str(r.payload["workplace"]), str(r.payload["role"])].filter(Boolean).join(" · "),
  },
  goal: {
    type: "goal", label: "커리어 목표 관리", path: "goal", titleKey: "title",
    fields: [
      { key: "title", label: "목표명", kind: "text", required: true },
      { key: "term", label: "구분", kind: "select", required: true, options: ["단기", "중기", "장기"] },
      { key: "start", label: "시작일", kind: "date" },
      { key: "target", label: "목표일", kind: "date" },
      { key: "progress", label: "진행률(%)", kind: "percent" },
      { key: "plan", label: "실행계획", kind: "textarea" },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    filter: { label: "완료", options: ["진행 중", "완료"], match: (r, o) => (num(r.payload["progress"]) >= 100) === (o === "완료") },
    subtitle: (r) => `${str(r.payload["term"])} · ${num(r.payload["progress"]) >= 100 ? "완료" : `진행률 ${num(r.payload["progress"])}%`}`,
  },
  skill: {
    type: "skill", label: "역량 및 기술 관리", path: "skill", titleKey: "name",
    fields: [
      { key: "name", label: "기술명", kind: "text", required: true },
      { key: "category", label: "분류", kind: "select", required: true, options: ["업무 역량", "보유 기술", "외국어", "도구·소프트웨어", "기타"] },
      { key: "level", label: "숙련도(1~5)", kind: "level", required: true },
      { key: "experience", label: "관련 경험", kind: "textarea" },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    filter: { label: "분류", options: ["업무 역량", "보유 기술", "외국어", "도구·소프트웨어", "기타"], match: (r, o) => r.payload["category"] === o },
    subtitle: (r) => `${str(r.payload["category"])} · ${"★".repeat(num(r.payload["level"]))}${"☆".repeat(5 - num(r.payload["level"]))}`,
  },
  income: {
    type: "income", label: "연봉 및 소득 관리", path: "income", titleKey: "year",
    fields: [
      { key: "year", label: "연도", kind: "year", required: true },
      { key: "salary", label: "세전 연봉(원)", kind: "money", required: true },
      { key: "other", label: "기타 연간 소득(원)", kind: "money" },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
    subtitle: (r) => `연봉 ${fmtWon(num(r.payload["salary"]))} · 총소득 ${fmtWon(num(r.payload["salary"]) + num(r.payload["other"]))}`,
  },
  event: {
    type: "event", label: "일정", path: "event", titleKey: "title",
    fields: [
      { key: "title", label: "일정 제목", kind: "text", required: true },
      { key: "date", label: "날짜", kind: "date", required: true },
      { key: "time", label: "시간", kind: "time" },
      { key: "kind", label: "유형", kind: "select", required: true, options: ["개인", "시험", "면접", "교육", "갱신", "목표", "업무"] },
      { key: "memo", label: "메모", kind: "textarea" },
    ],
  },
  task: {
    type: "task", label: "할 일", path: "task", titleKey: "title",
    fields: [
      { key: "title", label: "할 일", kind: "text", required: true },
      { key: "date", label: "날짜", kind: "date", required: true },
      { key: "done", label: "완료", kind: "bool" },
    ],
  },
  portfolio: {
    type: "portfolio", label: "포트폴리오", path: "portfolio", titleKey: "title",
    fields: [
      { key: "title", label: "포트폴리오 제목", kind: "text", required: true },
      { key: "url", label: "URL", kind: "url" },
      { key: "description", label: "설명", kind: "textarea" },
    ],
  },
};

export const CRUD_MENU_KEYS = ["employment", "certificate", "learning", "application", "achievement", "goal", "skill", "income"] as const;

// ---------- dates (Asia/Seoul) ----------
export function todayKST(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
export function fmtDate(d: string): string {
  if (!d) return "-";
  return d.slice(0, 10).replaceAll("-", ".");
}
export function fmtWon(n: number): string {
  return `${n.toLocaleString("ko-KR")}원`;
}
const dayNum = (d: string) => Math.floor(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000);
export function daysBetween(from: string, to: string): number {
  return dayNum(to) - dayNum(from);
}
export function ddayLabel(target: string, today: string = todayKST()): string {
  const diff = daysBetween(today, target);
  if (diff === 0) return "D-Day";
  return diff > 0 ? `D-${diff}` : `D+${-diff}`;
}
export const isValidDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d));

// ---------- validation ----------
export function safeUrl(u: string): string | null {
  try {
    const url = new URL(u);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function validate(cfg: MenuConfig, p: Payload): string | null {
  for (const f of cfg.fields) {
    const v = p[f.key];
    const empty = v === undefined || v === null || v === "";
    if (f.required && empty) return `${f.label}을(를) 입력해 주세요.`;
    if (empty) continue;
    if (f.kind === "date" && !isValidDate(String(v))) return `${f.label} 날짜 형식이 올바르지 않습니다.`;
    if (f.kind === "percent" && (num(v) < 0 || num(v) > 100)) return `${f.label}은(는) 0~100 사이여야 합니다.`;
    if (f.kind === "level" && (num(v) < 1 || num(v) > 5)) return `${f.label}은(는) 1~5 사이여야 합니다.`;
    if (f.kind === "money" && num(v) < 0) return `${f.label}은(는) 0 이상이어야 합니다.`;
    if (f.kind === "year" && !/^\d{4}$/.test(String(v))) return `${f.label}은(는) 4자리 연도로 입력해 주세요.`;
    if (f.kind === "url" && !safeUrl(String(v))) return `${f.label}은(는) http:// 또는 https:// 로 시작해야 합니다.`;
  }
  const s = str(p["start"]), e = str(p["end"]);
  if (s && e && !p["current"] && daysBetween(s, e) < 0) return "종료일(퇴사일)이 시작일보다 빠를 수 없습니다.";
  return null;
}

// ---------- calculations ----------
export function totalCareerDays(records: CareerRecord[], today: string = todayKST()): number {
  const spans = records
    .filter((r) => r.type === "employment" && isValidDate(str(r.payload["start"])))
    .map((r) => {
      const s = dayNum(str(r.payload["start"]));
      const endStr = r.payload["current"] || !str(r.payload["end"]) ? today : str(r.payload["end"]);
      return [s, dayNum(endStr)] as [number, number];
    })
    .filter(([s, e]) => e >= s)
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let cur: [number, number] | null = null;
  for (const sp of spans) {
    if (cur && sp[0] <= cur[1] + 1) cur[1] = Math.max(cur[1], sp[1]);
    else {
      if (cur) total += cur[1] - cur[0] + 1;
      cur = [sp[0], sp[1]];
    }
  }
  if (cur) total += cur[1] - cur[0] + 1;
  return total;
}
export function careerYM(days: number) {
  return { years: Math.floor(days / 365), months: Math.floor((days % 365) / 30) };
}
export function averageProgress(records: CareerRecord[]): number | null {
  if (records.length === 0) return null;
  return Math.round(records.reduce((a, r) => a + Math.min(100, Math.max(0, num(r.payload["progress"]))), 0) / records.length);
}
export function incomeSeries(records: CareerRecord[]) {
  return records
    .filter((r) => r.type === "income")
    .map((r) => ({ year: str(r.payload["year"]), salary: num(r.payload["salary"]), total: num(r.payload["salary"]) + num(r.payload["other"]) }))
    .sort((a, b) => a.year.localeCompare(b.year));
}

export interface ScheduleItem {
  key: string;
  date: string;
  time?: string;
  title: string;
  kind: string;
  sourcePath: string; // menu path the item comes from
  recordId: string;
  manual: boolean;
}
export function composeSchedule(records: CareerRecord[]): ScheduleItem[] {
  const out: ScheduleItem[] = [];
  const push = (r: CareerRecord, date: unknown, kind: string, title: string, path: string, time?: string) => {
    const d = str(date).slice(0, 10);
    if (!isValidDate(d)) return;
    out.push({ key: `${r.id}-${kind}`, date: d, ...(time ? { time } : {}), title, kind, sourcePath: path, recordId: r.id, manual: path === "schedule" });
  };
  for (const r of records) {
    const p = r.payload;
    if (r.type === "event") push(r, p["date"], str(p["kind"]) || "개인", r.title, "schedule", str(p["time"]) || undefined);
    if (r.type === "certificate") {
      push(r, p["exam"], "시험", `${r.title} 시험`, "certificate");
      push(r, p["renewal"], "갱신", `${r.title} 갱신`, "certificate");
    }
    if (r.type === "application") push(r, p["interview"], "면접", `${r.title} 면접`, "application", str(p["interview"]).slice(11, 16) || undefined);
    if (r.type === "learning") push(r, p["due"], "교육", `${r.title} 종료 예정`, "learning");
    if (r.type === "goal") push(r, p["target"], "목표", `${r.title} 목표일`, "goal");
  }
  return out.sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
}

export function timeline(records: CareerRecord[]) {
  const ev: { date: string; label: string }[] = [];
  for (const r of records) {
    const p = r.payload;
    if (r.type === "employment") {
      if (isValidDate(str(p["start"]))) ev.push({ date: str(p["start"]), label: `${r.title} 입사` });
      if (!p["current"] && isValidDate(str(p["end"]))) ev.push({ date: str(p["end"]), label: `${r.title} 퇴사` });
    }
    if (r.type === "certificate" && p["status"] === "취득 완료" && isValidDate(str(p["acquired"]))) ev.push({ date: str(p["acquired"]), label: `${r.title} 취득` });
    if (r.type === "learning" && num(p["progress"]) >= 100 && isValidDate(str(p["due"]))) ev.push({ date: str(p["due"]), label: `${r.title} 수료` });
    if (r.type === "application" && p["status"] === "합격" && isValidDate(str(p["applied"]))) ev.push({ date: str(p["applied"]), label: `${r.title} 합격` });
  }
  return ev.sort((a, b) => b.date.localeCompare(a.date));
}

// ---------- export ----------
export function csvCell(v: unknown): string {
  let s = str(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
}
export function displayValue(f: Field, v: unknown): string {
  if (v === undefined || v === null || v === "") return "";
  if (f.kind === "bool") return v ? "예" : "아니오";
  if (f.kind === "date") return fmtDate(str(v));
  if (f.kind === "datetime") return `${fmtDate(str(v))} ${str(v).slice(11, 16)}`;
  if (f.kind === "money") return fmtWon(num(v));
  if (f.kind === "percent") return `${num(v)}%`;
  return str(v);
}
export function toCsv(cfg: MenuConfig, rows: CareerRecord[]): string {
  const head = cfg.fields.map((f) => csvCell(f.label)).join(",");
  const body = rows.map((r) => cfg.fields.map((f) => csvCell(displayValue(f, r.payload[f.key]))).join(","));
  return "\uFEFF" + [head, ...body].join("\r\n");
}
export function sanitizeSheetText(v: string): string {
  return /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
}
