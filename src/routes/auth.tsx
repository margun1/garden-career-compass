import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DEFAULT_APP_NAME } from "@/lib/career";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: `로그인 · ${DEFAULT_APP_NAME}` },
      { name: "description", content: "커리어 경영비서에 로그인하세요." },
      { property: "og:title", content: `로그인 · ${DEFAULT_APP_NAME}` },
      { property: "og:description", content: "커리어 경영비서에 로그인하세요." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const GoogleG = () => (
  <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.170 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.950 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
);

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      if (session) navigate({ to: "/dashboard", replace: true });
    });
    void supabase.auth.getSession().then(({ data: d }) => d.session && navigate({ to: "/dashboard", replace: true }));
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const submit = async () => {
    setMsg(null);
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg("올바른 이메일을 입력해 주세요.");
    if (mode !== "forgot" && pw.length < 8) return setMsg("비밀번호는 8자 이상이어야 합니다.");
    setBusy(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (error) setMsg(error.message.includes("Email not confirmed") ? "이메일 인증을 먼저 완료해 주세요." : "이메일 또는 비밀번호가 올바르지 않습니다.");
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password: pw, options: { emailRedirectTo: window.location.origin } });
        if (error) setMsg(error.message);
        else setMsg("가입 확인 메일을 보냈습니다. 메일의 링크를 눌러 인증을 완료한 뒤 로그인해 주세요.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) setMsg(error.message);
        else setMsg("비밀번호 재설정 링크를 메일로 보냈습니다.");
      }
    } finally {
      setBusy(false);
    }
  };
  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) toast.error("Google 로그인에 실패했습니다.");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4" data-theme="navy">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-sm">
        <h1 className="text-xl font-bold text-primary">{DEFAULT_APP_NAME}</h1>
        <p className="mb-5 mt-1 text-sm text-muted-foreground">{mode === "login" ? "로그인" : mode === "signup" ? "회원가입" : "비밀번호 찾기"}</p>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <div className="grid gap-1.5"><Label htmlFor="email">이메일</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {mode !== "forgot" && (
            <div className="grid gap-1.5"><Label htmlFor="pw">비밀번호</Label><Input id="pw" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          )}
          {msg && <p className="text-sm text-muted-foreground" role="alert">{msg}</p>}
          <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{mode === "login" ? "로그인" : mode === "signup" ? "회원가입" : "재설정 메일 보내기"}</Button>
        </form>
        {mode !== "forgot" && (
          <>
            <div className="my-4 text-center text-xs text-muted-foreground">또는</div>
            <Button type="button" onClick={() => void google()} className="w-full border border-[#747775] bg-[#FFFFFF] text-[#1F1F1F] hover:bg-[#F2F2F2]">
              <GoogleG />Continue with Google
            </Button>
          </>
        )}
        <div className="mt-4 flex justify-between text-sm">
          <button type="button" className="text-primary underline" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMsg(null); }}>{mode === "signup" ? "로그인하기" : "회원가입"}</button>
          <button type="button" className="text-muted-foreground underline" onClick={() => { setMode(mode === "forgot" ? "login" : "forgot"); setMsg(null); }}>{mode === "forgot" ? "로그인으로" : "비밀번호 찾기"}</button>
        </div>
      </div>
    </div>
  );
}
