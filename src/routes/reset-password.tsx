import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "비밀번호 재설정" },
      { name: "description", content: "새 비밀번호를 설정합니다." },
      { property: "og:title", content: "비밀번호 재설정" },
      { property: "og:description", content: "새 비밀번호를 설정합니다." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"wait" | "ok" | "bad">("wait");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes("error")) { setReady("bad"); return; }
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === "PASSWORD_RECOVERY") setReady("ok"); });
    const t = setTimeout(() => {
      void supabase.auth.getSession().then(({ data: d }) => setReady((r) => (r === "ok" ? r : d.session && hash.includes("type=recovery") ? "ok" : d.session ? "ok" : "bad")));
    }, 1200);
    return () => { data.subscription.unsubscribe(); clearTimeout(t); };
  }, []);
  const submit = async () => {
    if (pw.length < 8) return setMsg("비밀번호는 8자 이상이어야 합니다.");
    if (pw !== pw2) return setMsg("비밀번호가 일치하지 않습니다.");
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return setMsg(`변경에 실패했습니다: ${error.message}`);
    toast.success("비밀번호를 변경했습니다.");
    navigate({ to: "/dashboard", replace: true });
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4" data-theme="navy">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6">
        <h1 className="mb-4 text-lg font-bold">새 비밀번호 설정</h1>
        {ready === "wait" && <p className="text-sm text-muted-foreground">링크 확인 중…</p>}
        {ready === "bad" && (
          <div className="grid gap-3 text-sm">
            <p className="text-destructive">링크가 만료되었거나 올바르지 않습니다. 비밀번호 찾기를 다시 요청해 주세요.</p>
            <Button onClick={() => navigate({ to: "/auth" })}>로그인 화면으로</Button>
          </div>
        )}
        {ready === "ok" && (
          <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
            <div className="grid gap-1.5"><Label htmlFor="np">새 비밀번호</Label><Input id="np" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
            <div className="grid gap-1.5"><Label htmlFor="np2">새 비밀번호 확인</Label><Input id="np2" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
            {msg && <p className="text-sm text-destructive">{msg}</p>}
            <Button type="submit">변경하기</Button>
          </form>
        )}
      </div>
    </div>
  );
}
