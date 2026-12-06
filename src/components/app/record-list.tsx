import { useMemo, useState } from "react";
import { IncomeChart } from "./income-chart";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CsvButton, Empty, ErrorBox, Loading, useCrud } from "./common";
import { careerYM, MENUS, totalCareerDays, type MenuConfig, type Payload } from "@/lib/career";
import { useDeleteRecord, useRecords, useSaveRecord } from "@/lib/data";
import { toast } from "sonner";

export function RecordList({
  menu,
  heading = true,
  date,
}: {
  menu: string;
  heading?: boolean;
  date?: string;
}) {
  const cfg: MenuConfig = MENUS[menu]!;
  const records = useRecords();
  const remove = useDeleteRecord();
  const save = useSaveRecord();
  const crud = useCrud(cfg);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const defaults = useMemo<Payload | undefined>(() => (date ? { date } : undefined), [date]);
  const rows = (records.data ?? []).filter(
    (record) =>
      record.type === cfg.type &&
      (!date || record.payload["date"] === date) &&
      (!filter || cfg.filter?.match(record, filter)) &&
      [record.title, ...Object.values(record.payload)].some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(search.trim().toLowerCase()),
      ),
  );

  if (menu === "employment") {
    rows.sort((left, right) =>
      String(right.payload["start"] ?? "").localeCompare(String(left.payload["start"] ?? "")),
    );
  }
  const career = careerYM(totalCareerDays(records.data ?? []));

  if (records.isPending) return <Loading />;
  if (records.isError) return <ErrorBox onRetry={() => void records.refetch()} />;

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {heading ? (
          <h1 className="text-2xl font-bold">{cfg.label}</h1>
        ) : (
          <h2 className="font-semibold">{cfg.label}</h2>
        )}
        <div className="flex gap-2">
          <CsvButton cfg={cfg} rows={rows} />
          <Button onClick={crud.add}>
            <Plus />
            등록
          </Button>
        </div>
      </div>
      {menu === "employment" && (
        <p className="text-sm text-muted-foreground">
          총 경력 약 {career.years}년 {career.months}개월
        </p>
      )}
      {menu === "income" && (
        <Card title="연봉 변화">
          <IncomeChart records={records.data} />
        </Card>
      )}
      <div className="flex flex-wrap gap-2">
        <Input
          className="max-w-xs"
          aria-label={cfg.label + " 검색"}
          placeholder="기록 검색"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {cfg.filter && (
          <select
            className="rounded-md border bg-background px-3 text-sm"
            aria-label={cfg.filter.label}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">전체</option>
            {cfg.filter.options.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        )}
      </div>
      {rows.length === 0 ? (
        <Empty
          text={search || filter ? "검색 결과가 없습니다." : "등록된 기록이 없습니다."}
          {...(!search && !filter ? { onAdd: crud.add } : {})}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((record) => (
            <Card key={record.id} title={record.title} onClick={() => crud.open(record)}>
              <p className="text-sm text-muted-foreground">
                {cfg.subtitle?.(record) ??
                  String(record.payload["time"] || record.payload["description"] || "")}
              </p>
              {record.type === "task" && (
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={record.payload["done"] === true}
                    disabled={save.isPending}
                    onChange={(event) => {
                      save.mutate(
                        {
                          id: record.id,
                          type: record.type,
                          title: record.title,
                          payload: { ...record.payload, done: event.target.checked },
                        },
                        { onError: () => toast.error("완료 상태를 저장하지 못했습니다.") },
                      );
                    }}
                  />
                  완료
                </label>
              )}
            </Card>
          ))}
        </div>
      )}
      {crud.render((record) => remove.mutate(record.id), defaults)}
    </section>
  );
}
