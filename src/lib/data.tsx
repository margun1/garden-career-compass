import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_APP_NAME, type CareerRecord, type Payload, type RecordType } from "./career";

export const THEMES = [
  { id: "navy", name: "모던 네이비", colors: ["#14243D", "#5279AE", "#E7EDF5", "#F8FAFC"] },
  { id: "orange", name: "헤르메스 오렌지", colors: ["#F37021", "#292929", "#F5E3D2", "#FFFAF4"] },
  { id: "gold", name: "프리미엄 블랙 & 골드", colors: ["#202020", "#C5A15A", "#E9DFC8", "#FAF9F6"] },
  { id: "sage", name: "세이지 그린", colors: ["#587663", "#A8BFA8", "#E1EBDF", "#F6F8F3"] },
  { id: "lavender", name: "소프트 라벤더", colors: ["#7964B2", "#B9A8E0", "#EDE6F7", "#FAF8FF"] },
  { id: "rose", name: "로즈 핑크", colors: ["#B96C85", "#DEA6B6", "#F4E1E7", "#FFF8FA"] },
  { id: "sky", name: "스카이 블루", colors: ["#367DB6", "#90C7E8", "#E0F1FB", "#F5FBFF"] },
  { id: "beige", name: "미니멀 베이지", colors: ["#776858", "#BCA993", "#E9E0D4", "#FAF7F2"] },
] as const;
export const LAYOUTS = [
  { id: "sidebar", name: "사이드바 + 카드형 대시보드", desc: "좌측 메뉴와 그리드 카드 (기본)" },
  { id: "notion", name: "노션 스타일", desc: "접이식 사이드바, 문서형 한 열 섹션" },
  { id: "mobile", name: "모바일 앱 스타일", desc: "아이콘 카드와 하단 메뉴" },
  { id: "planner", name: "다이어리·플래너 스타일", desc: "달력과 오늘의 할 일을 최상단에" },
] as const;
export type LayoutId = (typeof LAYOUTS)[number]["id"];

export function useUserId(): string {
  const q = useQuery({
    queryKey: ["me"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
    staleTime: Infinity,
  });
  return q.data?.id ?? "";
}
export function useMe() {
  return useQuery({ queryKey: ["me"], queryFn: async () => (await supabase.auth.getUser()).data.user, staleTime: Infinity });
}

export function useRecords() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["records", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.from("career_records").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as CareerRecord[];
    },
  });
}

export function useSaveRecord() {
  const qc = useQueryClient();
  const uid = useUserId();
  return useMutation({
    mutationFn: async (v: { id?: string; type: RecordType; title: string; payload: Payload }) => {
      if (v.id) {
        const { error } = await supabase.from("career_records").update({ title: v.title, payload: v.payload }).eq("id", v.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("career_records").insert({ user_id: uid, type: v.type, title: v.title, payload: v.payload });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["records"] }),
  });
}
export function useDeleteRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("career_records").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("삭제했습니다.");
      return qc.invalidateQueries({ queryKey: ["records"] });
    },
    onError: () => toast.error("삭제에 실패했습니다. 다시 시도해 주세요."),
  });
}

export function errMsg(e: unknown): string {
  const m = (e as { message?: string; code?: string })?.message ?? "";
  if ((e as { code?: string })?.code === "23505") return "이미 같은 항목이 있습니다. (중복 저장 불가)";
  return m ? `저장에 실패했습니다: ${m}` : "저장에 실패했습니다. 다시 시도해 주세요.";
}

// Single-record type (resume, memo): debounced autosave with retry
export function useSingleRecord(type: "resume" | "memo") {
  const rq = useRecords();
  const save = useSaveRecord();
  const rec = rq.data?.find((r) => r.type === type);
  return { rec, loading: rq.isLoading, save };
}

export function useDebouncedSaver(fn: () => Promise<void>, deps: unknown[], delay = 800, enabled = true) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const first = useRef(true);
  const run = useCallback(async () => {
    setState("saving");
    try {
      await fnRef.current();
      setState("saved");
    } catch {
      setState("error");
    }
  }, []);
  useEffect(() => {
    if (!enabled) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(run, delay);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled]);
  return { state, retry: run };
}

// ---------- profile ----------
export interface Profile {
  user_id: string; name: string | null; major: string | null; company: string | null; position: string | null; bio: string | null; photo_path: string | null;
}
export function useProfile() {
  const uid = useUserId();
  return useQuery({
    queryKey: ["profile", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", uid).maybeSingle();
      if (error) throw error;
      if (!data) {
        const ins = await supabase.from("profiles").insert({ user_id: uid }).select("*").single();
        if (ins.error) throw ins.error;
        return ins.data as Profile;
      }
      return data as Profile;
    },
  });
}
export function usePhotoUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["photo", path],
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
    queryFn: async () => {
      const { data } = await supabase.storage.from("avatars").createSignedUrl(path!, 3600);
      return data?.signedUrl ?? null;
    },
  });
}

// ---------- preferences ----------
export interface Prefs { app_name: string; theme: string; layout: LayoutId; color_mode: "light" | "dark" }
const DEFAULT_PREFS: Prefs = { app_name: DEFAULT_APP_NAME, theme: "navy", layout: "sidebar", color_mode: "light" };
interface PrefsCtx { prefs: Prefs; update: (p: Partial<Prefs>) => void; saveState: "idle" | "saving" | "saved" | "error"; retry: () => void }
const Ctx = createContext<PrefsCtx>({ prefs: DEFAULT_PREFS, update: () => {}, saveState: "idle", retry: () => {} });
export const usePrefs = () => useContext(Ctx);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const uid = useUserId();
  const q = useQuery({
    queryKey: ["prefs", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase.from("preferences").select("*").eq("user_id", uid).maybeSingle();
      if (error) throw error;
      if (!data) {
        await supabase.from("preferences").insert({ user_id: uid });
        return DEFAULT_PREFS;
      }
      return { app_name: data.app_name, theme: data.theme, layout: data.layout as LayoutId, color_mode: data.color_mode as Prefs["color_mode"] };
    },
  });
  const [local, setLocal] = useState<Prefs | null>(null);
  const prefs = local ?? q.data ?? DEFAULT_PREFS;
  useEffect(() => {
    if (q.data && !local) return;
  }, [q.data, local]);
  // Re-sync from server when it changes on another device (focus refetch) and no pending local edit.
  const dirty = useRef(false);
  useEffect(() => {
    if (q.data && !dirty.current) setLocal(null);
  }, [q.data]);

  const saver = useDebouncedSaver(
    async () => {
      if (!local) return;
      const { error } = await supabase.from("preferences").upsert({ user_id: uid, ...local });
      if (error) throw error;
      dirty.current = false;
    },
    [local],
    600,
    !!uid,
  );
  useEffect(() => {
    if (saver.state === "error") toast.error("설정 저장에 실패했습니다.", { action: { label: "재시도", onClick: () => void saver.retry() } });
  }, [saver.state, saver]);

  useEffect(() => {
    const el = document.documentElement;
    el.dataset["theme"] = prefs.theme;
    el.classList.toggle("dark", prefs.color_mode === "dark");
    document.title = prefs.app_name || DEFAULT_APP_NAME;
  }, [prefs.theme, prefs.color_mode, prefs.app_name]);

  const value = useMemo<PrefsCtx>(
    () => ({
      prefs,
      update: (p) => {
        dirty.current = true;
        setLocal({ ...prefs, ...p });
      },
      saveState: saver.state,
      retry: () => void saver.retry(),
    }),
    [prefs, saver],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
