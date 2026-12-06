import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MENUS, sanitizeSheetText, type CareerRecord } from "@/lib/career";

export function ExportRecords({ records }: { records: CareerRecord[] }) {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const { default: writeExcel } = await import("write-excel-file/browser");
      const sheets = Object.values(MENUS).map((menu) => ({
        sheet: menu.label,
        data: [
          menu.fields.map((field) => field.label),
          ...records
            .filter((record) => record.type === menu.type)
            .map((record) =>
              menu.fields.map((field) => {
                const value = record.payload[field.key];
                return typeof value === "string" ? sanitizeSheetText(value) : (value ?? null);
              }),
            ),
        ],
      }));
      for (const [type, title] of [
        ["resume", "이력서"],
        ["memo", "메모"],
      ] as const) {
        sheets.push({
          sheet: title,
          data: [
            ["제목", "내용"],
            ...records
              .filter((record) => record.type === type)
              .map((record) => [
                sanitizeSheetText(record.title),
                sanitizeSheetText(Object.values(record.payload).filter(Boolean).join("\n")),
              ]),
          ],
        });
      }
      await writeExcel(sheets).toFile("커리어-전체기록.xlsx");
    } catch {
      toast.error("엑셀 파일을 만들지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button variant="outline" disabled={busy} onClick={() => void download()}>
      {busy ? "파일 생성 중…" : "전체 기록 엑셀 다운로드"}
    </Button>
  );
}
