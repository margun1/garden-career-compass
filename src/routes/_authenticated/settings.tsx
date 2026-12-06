import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Card, ErrorBox, Loading } from "@/components/app/common";
import { ExportRecords } from "@/components/app/export-records";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteMyAccount, deleteMyData } from "@/lib/account.functions";
import { DEFAULT_APP_NAME } from "@/lib/career";
import { LAYOUTS, THEMES, usePrefs, useRecords, type LayoutId } from "@/lib/data";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/settings")({ component: Settings });

function Settings() {
  const { prefs, update, saveState, retry } = usePrefs();
  const records = useRecords();
  const [name, setName] = useState<string | null>(null);
  return (
    <div className="grid max-w-3xl gap-4">
      <h1 className="text-2xl font-bold">설정</h1>
      <Card title="앱 이름">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const value = name?.trim();
            if (!value) return;
            update({ app_name: value });
            setName(null);
          }}
        >
          <Input
            className="max-w-sm"
            aria-label="앱 이름"
            value={name ?? prefs.app_name}
            maxLength={80}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="submit" disabled={!name?.trim()}>
            저장
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setName(null);
              update({ app_name: DEFAULT_APP_NAME });
            }}
          >
            기본 이름 복원
          </Button>
        </form>
      </Card>
      <Card title="테마와 화면">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-2 text-sm">
            테마
            <select
              className="rounded-md border bg-background p-2"
              value={prefs.theme}
              onChange={(event) => update({ theme: event.target.value })}
            >
              {THEMES.map((theme) => (
                <option key={theme.id} value={theme.id}>
                  {theme.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            레이아웃
            <select
              className="rounded-md border bg-background p-2"
              value={prefs.layout}
              onChange={(event) => update({ layout: event.target.value as LayoutId })}
            >
              {LAYOUTS.map((layout) => (
                <option key={layout.id} value={layout.id}>
                  {layout.name}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm">
            화면 모드
            <select
              className="rounded-md border bg-background p-2"
              value={prefs.color_mode}
              onChange={(event) =>
                update({ color_mode: event.target.value === "dark" ? "dark" : "light" })
              }
            >
              <option value="light">라이트 모드</option>
              <option value="dark">다크 모드</option>
            </select>
          </label>
        </div>
        <p className="mt-2 text-sm text-muted-foreground" role="status">
          {saveState === "saving" ? "저장 중…" : saveState === "saved" ? "저장했습니다." : ""}
        </p>
        {saveState === "error" && (
          <Button variant="outline" onClick={retry}>
            설정 저장 재시도
          </Button>
        )}
      </Card>
      <Card title="데이터 내보내기">
        {records.isPending ? (
          <Loading />
        ) : records.isError ? (
          <ErrorBox onRetry={() => void records.refetch()} />
        ) : (
          <ExportRecords records={records.data} />
        )}
      </Card>
      <DeleteControls />
    </div>
  );
}

function DeleteControls() {
  const [mode, setMode] = useState<"data" | "account" | null>(null);
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const deleteData = useServerFn(deleteMyData);
  const deleteAccount = useServerFn(deleteMyAccount);

  function open(next: typeof mode) {
    setConfirm("");
    setMode(next);
  }
  async function signOut() {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
    await qc.cancelQueries();
    qc.clear();
    await navigate({ to: "/auth", replace: true });
  }
  async function remove() {
    if (!mode || confirm !== "삭제") return;
    setBusy(true);
    try {
      if (mode === "account") {
        const result = await deleteAccount({ data: { confirm } });
        if (!result.ok) throw new Error("REAUTH_REQUIRED");
        await signOut();
      } else {
        const result = await deleteData({ data: { confirm } });
        await qc.invalidateQueries({ queryKey: ["records"] });
        await qc.invalidateQueries({ queryKey: ["profile"] });
        if (!result.ok) throw new Error("REAUTH_REQUIRED");
      }
      toast.success("삭제했습니다.");
      open(null);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message === "REAUTH_REQUIRED"
          ? "다시 로그인한 후 10분 안에 삭제해 주세요."
          : "삭제를 완료하지 못했습니다. 다시 시도해 주세요.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Card title="데이터 및 계정 삭제">
      <div className="flex flex-wrap gap-2">
        <Button variant="destructive" onClick={() => open("data")}>
          내 데이터 삭제
        </Button>
        <Button variant="destructive" onClick={() => open("account")}>
          내 계정 삭제
        </Button>
      </div>
      <Dialog
        open={mode !== null}
        onOpenChange={(visible) => {
          if (!visible && !busy) open(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{mode === "account" ? "내 계정 삭제" : "내 데이터 삭제"}</DialogTitle>
            <DialogDescription>
              {mode === "account"
                ? "계정, 기록, 사진 및 설정이 삭제됩니다."
                : "기록과 프로필 정보 및 사진이 삭제됩니다. 로그인 계정은 유지됩니다."}{" "}
              최근 10분 안에 로그인한 뒤 ‘삭제’를 입력해 주세요.
            </DialogDescription>
          </DialogHeader>
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void remove();
            }}
          >
            <Label htmlFor="delete-confirm">확인 문구</Label>
            <Input
              id="delete-confirm"
              value={confirm}
              disabled={busy}
              autoComplete="off"
              onChange={(event) => setConfirm(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="destructive" disabled={busy || confirm !== "삭제"}>
                삭제 확인
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void signOut().catch(() => toast.error("로그아웃에 실패했습니다."))}
              >
                다시 로그인하기
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
