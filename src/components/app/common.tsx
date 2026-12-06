import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { AlertCircle, Download, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { displayValue, safeUrl, toCsv, validate, type CareerRecord, type MenuConfig, type Payload } from "@/lib/career";
import { errMsg, useSaveRecord } from "@/lib/data";

export function Loading() {
  return (
    <div className="flex items-center gap-2 p-6 text-muted-foreground" role="status">
      <Loader2 className="h-4 w-4 animate-spin" /> 불러오는 중…
    </div>
  );
}
export function ErrorBox({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 p-4 text-sm">
      <span className="flex items-center gap-2 text-destructive"><AlertCircle className="h-4 w-4" />데이터를 불러오지 못했습니다.</span>
      <Button size="sm" variant="outline" onClick={onRetry}>다시 시도</Button>
    </div>
  );
}
export function Empty({ text, onAdd }: { text: string; onAdd?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">
      <p>{text}</p>
      {onAdd && <Button size="sm" onClick={onAdd}><Plus className="h-4 w-4" />새 항목 등록</Button>}
    </div>
  );
}
export function Card({ title, children, action, onClick, className = "" }: { title?: string; children: ReactNode; action?: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <section className={`min-w-0 rounded-xl border bg-card p-4 text-card-foreground shadow-xs ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title && (onClick ? <button type="button" onClick={onClick} className="truncate text-left font-semibold hover:text-primary hover:underline">{title}</button> : <h2 className="truncate font-semibold">{title}</h2>)}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  const u = safeUrl(href);
  if (!u) return <span>{href}</span>;
  return <a href={u} target="_blank" rel="noopener noreferrer" className="break-all text-primary underline">{children}</a>;
}

export function downloadText(name: string, text: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([text], { type: mime });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function CsvButton({ cfg, rows }: { cfg: MenuConfig; rows: CareerRecord[] }) {
  return (
    <Button size="sm" variant="outline" onClick={() => { downloadText(`${cfg.label}.csv`, toCsv(cfg, rows)); toast.success("CSV 파일을 내려받았습니다."); }}>
      <Download className="h-4 w-4" />CSV
    </Button>
  );
}

export function ConfirmDelete({ open, onOpenChange, onConfirm, label }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void; label: string }) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>삭제하시겠어요?</AlertDialogTitle>
          <AlertDialogDescription>‘{label}’ 항목을 삭제합니다. 삭제 후에는 되돌릴 수 없습니다.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>취소</AlertDialogCancel>
          <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={onConfirm}>삭제</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RecordForm({ cfg, open, onOpenChange, record, defaults }: { cfg: MenuConfig; open: boolean; onOpenChange: (o: boolean) => void; record?: CareerRecord | null; defaults?: Payload }) {
  const [p, setP] = useState<Payload>({});
  const [err, setErr] = useState<string | null>(null);
  const save = useSaveRecord();
  useEffect(() => {
    if (open) { setP(record ? { ...record.payload } : { ...(defaults ?? {}) }); setErr(null); }
  }, [open, record, defaults]);
  const set = (k: string, v: Payload[string]) => setP((o) => ({ ...o, [k]: v }));
  const submit = async () => {
    const clean: Payload = { ...p };
    if (clean["current"]) clean["end"] = "";
    const e = validate(cfg, clean);
    if (e) { setErr(e); return; }
    try {
      await save.mutateAsync({ ...(record ? { id: record.id } : {}), type: cfg.type, title: String(clean[cfg.titleKey] ?? ""), payload: clean });
      toast.success(record ? "수정했습니다." : "등록했습니다.");
      onOpenChange(false);
    } catch (x) {
      setErr(errMsg(x));
      toast.error(errMsg(x), { action: { label: "재시도", onClick: () => void submit() } });
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle>{cfg.label.replace(" 관리", "")} {record ? "수정" : "등록"}</DialogTitle></DialogHeader>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          {cfg.fields.map((f) => {
            const id = `f-${f.key}`;
            const v = p[f.key];
            const lbl = <Label htmlFor={id}>{f.label}{f.required ? <span className="text-destructive"> *</span> : <span className="text-xs text-muted-foreground"> (선택)</span>}</Label>;
            if (f.kind === "bool")
              return (
                <div key={f.key} className="flex items-center gap-2">
                  <Checkbox id={id} checked={!!v} onCheckedChange={(c) => set(f.key, c === true)} />
                  <Label htmlFor={id}>{f.label}</Label>
                </div>
              );
            if (f.key === "end" && p["current"]) return null;
            return (
              <div key={f.key} className="grid gap-1.5">
                {lbl}
                {f.kind === "textarea" ? (
                  <Textarea id={id} value={String(v ?? "")} onChange={(e) => set(f.key, e.target.value)} rows={3} />
                ) : f.kind === "select" || f.kind === "level" ? (
                  <Select value={v === undefined || v === null || v === "" ? undefined : String(v)} onValueChange={(x) => set(f.key, f.kind === "level" ? Number(x) : x)}>
                    <SelectTrigger id={id}><SelectValue placeholder="선택하세요" /></SelectTrigger>
                    <SelectContent>
                      {(f.kind === "level" ? ["1", "2", "3", "4", "5"] : f.options ?? []).map((o) => (
                        <SelectItem key={o} value={o}>{f.kind === "level" ? `${o}단계 ${"★".repeat(+o)}` : o}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    id={id}
                    type={f.kind === "date" ? "date" : f.kind === "datetime" ? "datetime-local" : f.kind === "time" ? "time" : f.kind === "url" ? "url" : ["percent", "money", "year"].includes(f.kind) ? "number" : "text"}
                    inputMode={["percent", "money", "year"].includes(f.kind) ? "numeric" : undefined}
                    min={f.kind === "percent" || f.kind === "money" ? 0 : undefined}
                    max={f.kind === "percent" ? 100 : undefined}
                    placeholder={f.kind === "url" ? "https://" : undefined}
                    value={String(v ?? "")}
                    onChange={(e) => set(f.key, ["percent", "money"].includes(f.kind) ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
                  />
                )}
              </div>
            );
          })}
          {err && <p className="text-sm text-destructive" role="alert">{err}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>취소</Button>
            <Button type="submit" disabled={save.isPending}>{save.isPending && <Loader2 className="h-4 w-4 animate-spin" />}저장</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RecordDetail({ cfg, record, onClose, onEdit, onDelete }: { cfg: MenuConfig; record: CareerRecord | null; onClose: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <Dialog open={!!record} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader><DialogTitle className="break-all">{record?.title}</DialogTitle></DialogHeader>
        <dl className="grid gap-2 text-sm">
          {record && cfg.fields.map((f) => {
            const v = displayValue(f, record.payload[f.key]);
            if (!v) return null;
            return (
              <div key={f.key} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2">
                <dt className="text-muted-foreground">{f.label}</dt>
                <dd className="whitespace-pre-wrap break-words">{f.kind === "url" ? <ExtLink href={String(record.payload[f.key])}>링크 열기</ExtLink> : v}</dd>
              </div>
            );
          })}
          {record && cfg.type === "income" && (
            <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 font-semibold"><dt>총소득</dt><dd>{displayValue({ key: "", label: "", kind: "money" }, Number(record.payload["salary"] ?? 0) + Number(record.payload["other"] ?? 0))}</dd></div>
          )}
          {record && (cfg.type === "goal") && <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2"><dt className="text-muted-foreground">완료 여부</dt><dd>{Number(record.payload["progress"] ?? 0) >= 100 ? "완료" : "진행 중"}</dd></div>}
        </dl>
        <DialogFooter>
          <Button variant="outline" className="text-destructive" onClick={onDelete}>삭제</Button>
          <Button onClick={onEdit}>수정</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Shared add/edit/detail/delete wiring for any record list. */
export function useCrud(cfg: MenuConfig) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<CareerRecord | null>(null);
  const [detail, setDetail] = useState<CareerRecord | null>(null);
  const [toDelete, setToDelete] = useState<CareerRecord | null>(null);
  return {
    add: () => { setEditing(null); setFormOpen(true); },
    open: (r: CareerRecord) => setDetail(r),
    edit: (r: CareerRecord) => { setEditing(r); setFormOpen(true); },
    askDelete: (r: CareerRecord) => setToDelete(r),
    render: (onDelete: (r: CareerRecord) => void, defaults?: Payload) => (
      <>
        <RecordForm cfg={cfg} open={formOpen} onOpenChange={setFormOpen} record={editing} {...(defaults ? { defaults } : {})} />
        <RecordDetail cfg={cfg} record={detail} onClose={() => setDetail(null)} onEdit={() => { setEditing(detail); setDetail(null); setFormOpen(true); }} onDelete={() => { setToDelete(detail); setDetail(null); }} />
        <ConfirmDelete open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)} label={toDelete?.title ?? ""} onConfirm={() => { if (toDelete) onDelete(toDelete); setToDelete(null); }} />
      </>
    ),
  };
}
