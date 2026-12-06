import { useState, type ReactNode } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { format, isValid, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Card, ErrorBox, Loading, RecordForm } from "@/components/app/common";
import { IncomeChart } from "@/components/app/income-chart";
import { SingleNote } from "@/components/app/single-note";
import {
  averageProgress,
  careerYM,
  composeSchedule,
  ddayLabel,
  fmtDate,
  MENUS,
  num,
  timeline,
  todayKST,
  totalCareerDays,
  type MenuConfig,
  type RecordType,
} from "@/lib/career";
import { usePhotoUrl, usePrefs, useProfile, useRecords, useSaveRecord } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/dashboard")({ component: Dashboard });

function Lines({ lines }: { lines: string[] }) {
  return lines.length ? (
    <ul className="space-y-2 text-sm">
      {lines.map((line, index) => (
        <li className="break-words" key={index}>
          {line}
        </li>
      ))}
    </ul>
  ) : (
    <p className="text-sm text-muted-foreground">기록이 없습니다.</p>
  );
}

type WidgetPath =
  | "/profile"
  | "/schedule"
  | "/m/employment"
  | "/m/certificate"
  | "/m/goal"
  | "/m/learning"
  | "/m/application"
  | "/m/income"
  | "/m/achievement"
  | "/m/skill";

function Widget({ title, to, children }: { title: string; to: WidgetPath; children: ReactNode }) {
  return (
    <Card
      title={title}
      action={
        <Link
          to={to}
          aria-label={title + " 상세 보기"}
          className="shrink-0 text-xs text-primary underline"
        >
          상세 보기
        </Link>
      }
    >
      {children}
    </Card>
  );
}

function Dashboard() {
  const query = useRecords();
  const profile = useProfile();
  const photo = usePhotoUrl(profile.data?.photo_path);
  const save = useSaveRecord();
  const { prefs } = usePrefs();
  const [quick, setQuick] = useState<MenuConfig | null>(null);
  const [date, setDate] = useState(todayKST);
  const [month, setMonth] = useState(() => parseISO(todayKST()));
  if (query.isPending) return <Loading />;
  if (query.isError) return <ErrorBox onRetry={() => void query.refetch()} />;

  const rows = query.data;
  const byType = (type: RecordType) => rows.filter((record) => record.type === type);
  const today = todayKST();
  const schedule = composeSchedule(rows);
  const scheduleLine = (item: (typeof schedule)[number]) =>
    `${fmtDate(item.date)} ${item.time ?? ""} · ${item.title}`;
  const tasks = byType("task").filter((task) => task.payload["date"] === today);
  const calendarDates = [
    ...new Set([
      ...schedule.map((item) => item.date),
      ...byType("task").map((item) => String(item.payload["date"] ?? "")),
    ]),
  ]
    .map((value) => parseISO(value))
    .filter(isValid);
  const career = careerYM(totalCareerDays(rows));
  const goals = byType("goal");
  const progress = averageProgress(goals);
  const profileData = profile.data;

  const tasksWidget = (
    <Widget title="오늘의 할 일" to="/schedule">
      <p className="mb-2 text-sm text-muted-foreground">
        {tasks.filter((task) => task.payload["done"]).length}/{tasks.length} 완료
      </p>
      <ul className="grid gap-2 text-sm">
        {tasks.map((task) => (
          <li key={task.id}>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={task.payload["done"] === true}
                disabled={save.isPending}
                onChange={(event) => {
                  save.mutate(
                    {
                      id: task.id,
                      type: task.type,
                      title: task.title,
                      payload: { ...task.payload, done: event.target.checked },
                    },
                    { onError: () => toast.error("완료 상태를 저장하지 못했습니다.") },
                  );
                }}
              />
              {task.title}
            </label>
          </li>
        ))}
      </ul>
    </Widget>
  );

  const calendarWidget = (
    <Widget title="월간 캘린더" to="/schedule">
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setDate(today);
          setMonth(parseISO(today));
        }}
      >
        오늘
      </Button>
      <Calendar
        locale={ko}
        month={month}
        onMonthChange={setMonth}
        today={parseISO(today)}
        mode="single"
        required
        selected={parseISO(date)}
        onSelect={(day) => setDate(format(day, "yyyy-MM-dd"))}
        modifiers={{ hasItems: calendarDates }}
        modifiersClassNames={{ hasItems: "font-bold underline decoration-2 underline-offset-4" }}
        className="max-w-full px-0"
      />
      <Lines
        lines={schedule
          .filter((item) => item.date === date)
          .map(scheduleLine)
          .concat(
            byType("task")
              .filter((task) => task.payload["date"] === date)
              .map((task) => "할 일 · " + task.title),
          )}
      />
    </Widget>
  );

  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-bold">홈 대시보드</h1>
      <div
        className={
          prefs.layout === "notion" ? "grid gap-3" : "grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        }
      >
        {prefs.layout === "planner" && (
          <>
            {calendarWidget}
            {tasksWidget}
          </>
        )}
        <Widget title="나의 프로필 요약" to="/profile">
          {profile.isError ? (
            <ErrorBox onRetry={() => void profile.refetch()} />
          ) : (
            <div className="flex items-center gap-3">
              {photo.data && (
                <img src={photo.data} alt="" className="size-12 rounded-full object-cover" />
              )}
              <Lines
                lines={[profileData?.name, profileData?.company, profileData?.position].filter(
                  (value): value is string => Boolean(value),
                )}
              />
            </div>
          )}
        </Widget>
        <Widget title="총 경력기간" to="/m/employment">
          <p className="text-2xl font-semibold">
            약 {career.years}년 {career.months}개월
          </p>
        </Widget>
        <Widget title="보유 자격증 현황" to="/m/certificate">
          <Lines
            lines={["취득 완료", "취득 예정"].map(
              (status) =>
                `${status} ${byType("certificate").filter((record) => record.payload["status"] === status).length}건`,
            )}
          />
        </Widget>
        <Card title="빠른 등록">
          <div className="flex flex-wrap gap-2">
            {["employment", "certificate", "event", "goal"].map((key) => {
              const menu = MENUS[key]!;
              return (
                <Button key={key} variant="outline" size="sm" onClick={() => setQuick(menu)}>
                  {menu.label.replace(" 관리", "")}
                </Button>
              );
            })}
          </div>
        </Card>
        {prefs.layout !== "planner" && tasksWidget}
        <Card title="D-day">
          <Lines
            lines={schedule
              .filter((item) => ["시험", "면접", "목표"].includes(item.kind) && !item.manual)
              .sort(
                (a, b) =>
                  Math.abs(Date.parse(a.date) - Date.parse(today)) -
                  Math.abs(Date.parse(b.date) - Date.parse(today)),
              )
              .slice(0, 5)
              .map((item) => `${ddayLabel(item.date)} · ${item.title}`)}
          />
        </Card>
        <Widget title="다가오는 일정" to="/schedule">
          <Lines
            lines={schedule
              .filter((item) => item.date >= today)
              .slice(0, 5)
              .map(scheduleLine)}
          />
        </Widget>
        {prefs.layout !== "planner" && calendarWidget}
        <Widget title="커리어 목표 달성률" to="/m/goal">
          {progress === null ? (
            <p className="text-sm text-muted-foreground">등록된 목표 없음</p>
          ) : (
            <>
              <p className="mb-2 text-2xl font-semibold">평균 {progress}%</p>
              <progress
                aria-label="목표 평균 진행률"
                value={progress}
                max={100}
                className="mb-2 w-full"
              />
              <Lines
                lines={goals.map((goal) => `${goal.title} · ${num(goal.payload["progress"])}%`)}
              />
            </>
          )}
        </Widget>
        <Widget title="자기계발 현황" to="/m/learning">
          <Lines
            lines={["공부", "교육", "강의", "독서"].map((kind) => {
              const items = byType("learning").filter((record) => record.payload["kind"] === kind);
              const average = averageProgress(items);
              return average === null
                ? `${kind} · 기록 없음`
                : `${kind} · 평균 ${average}% · 완료 ${items.filter((item) => num(item.payload["progress"]) >= 100).length}건`;
            })}
          />
        </Widget>
        <Widget title="취업·이직 현황" to="/m/application">
          <Lines
            lines={["관심", "지원", "면접", "합격", "불합격"].map(
              (status) =>
                `${status} ${byType("application").filter((record) => record.payload["status"] === status).length}건`,
            )}
          />
        </Widget>
        <Widget title="연봉 변화 그래프" to="/m/income">
          <IncomeChart records={rows} />
        </Widget>
        <Widget title="업무 성과 요약" to="/m/achievement">
          <Lines
            lines={byType("achievement")
              .slice(0, 5)
              .map((record) =>
                [record.title, record.payload["results"]].filter(Boolean).join(" · "),
              )}
          />
        </Widget>
        <Widget title="나의 핵심 역량" to="/m/skill">
          <Lines
            lines={byType("skill")
              .slice(0, 5)
              .map((record) => `${record.title} · ${num(record.payload["level"])}/5`)}
          />
        </Widget>
        <Widget title="커리어 타임라인" to="/m/employment">
          <Lines
            lines={timeline(rows)
              .slice(0, 5)
              .map((item) => `${fmtDate(item.date)} · ${item.label}`)}
          />
        </Widget>
        <SingleNote type="memo" title="나만의 메모장" record={byType("memo")[0]} />
      </div>
      {quick && (
        <RecordForm
          cfg={quick}
          open
          onOpenChange={(open) => {
            if (!open) setQuick(null);
          }}
        />
      )}
    </div>
  );
}
