import { useState } from "react";
import { format, isValid, parseISO } from "date-fns";
import { ko } from "date-fns/locale";
import { Link } from "@tanstack/react-router";
import { Calendar } from "@/components/ui/calendar";
import { Card, Empty, ErrorBox, Loading } from "./common";
import { NAV } from "./nav";
import { RecordList } from "./record-list";
import { composeSchedule, fmtDate, todayKST } from "@/lib/career";
import { useRecords } from "@/lib/data";

export function Schedule() {
  const [date, setDate] = useState(todayKST);
  const [month, setMonth] = useState(() => parseISO(todayKST()));
  const records = useRecords();
  const schedule = composeSchedule(records.data ?? []);
  const dates = [
    ...new Set([
      ...schedule.map((item) => item.date),
      ...(records.data ?? [])
        .filter((record) => record.type === "task")
        .map((record) => String(record.payload["date"] ?? "")),
    ]),
  ]
    .map((value) => parseISO(value))
    .filter(isValid);
  const linked = schedule.filter((item) => item.date === date && !item.manual);

  if (records.isPending) return <Loading />;
  if (records.isError) return <ErrorBox onRetry={() => void records.refetch()} />;

  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-bold">일정 및 할 일</h1>
      <div className="grid items-start gap-4 md:grid-cols-[auto_1fr]">
        <Card title="월간 달력">
          <Calendar
            locale={ko}
            month={month}
            onMonthChange={setMonth}
            today={parseISO(todayKST())}
            mode="single"
            required
            selected={parseISO(date)}
            onSelect={(day) => setDate(format(day, "yyyy-MM-dd"))}
            modifiers={{ hasItems: dates }}
            modifiersClassNames={{
              hasItems: "font-bold text-primary underline decoration-2 underline-offset-4",
            }}
          />
        </Card>
        <Card title={fmtDate(date) + " 연동 일정"}>
          {linked.length ? (
            <ul className="grid gap-2">
              {linked.map((item) => {
                const destination = NAV.find((entry) => entry.to === `/m/${item.sourcePath}`);
                return (
                  <li key={item.key}>
                    {destination ? (
                      <Link className="text-primary underline" to={destination.to}>
                        {item.title}
                      </Link>
                    ) : (
                      item.title
                    )}
                    {item.time && (
                      <span className="ml-2 text-sm text-muted-foreground">{item.time}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty text="연동 일정이 없습니다." />
          )}
        </Card>
      </div>
      <RecordList menu="event" heading={false} date={date} />
      <RecordList menu="task" heading={false} date={date} />
    </div>
  );
}
