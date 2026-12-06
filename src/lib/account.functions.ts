import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const REAUTH_WINDOW_SEC = 10 * 60;
const input = z.object({ confirm: z.literal("삭제") });

function assertFresh(claims: { iat?: number }) {
  const iat = typeof claims.iat === "number" ? claims.iat : 0;
  if (Date.now() / 1000 - iat > REAUTH_WINDOW_SEC) throw new Error("REAUTH_REQUIRED");
}

// Deletes all of the caller's records, photo and profile fields; the account stays.
export const deleteMyData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ context }) => {
    assertFresh(context.claims as { iat?: number });
    const { supabase, userId } = context;
    const { data: files } = await supabase.storage.from("avatars").list(userId);
    if (files && files.length) await supabase.storage.from("avatars").remove(files.map((f) => `${userId}/${f.name}`));
    const r1 = await supabase.from("career_records").delete().eq("user_id", userId);
    if (r1.error) throw new Error("기록 삭제에 실패했습니다.");
    const r2 = await supabase.from("profiles").update({ name: null, major: null, company: null, position: null, bio: null, photo_path: null }).eq("user_id", userId);
    if (r2.error) throw new Error("프로필 초기화에 실패했습니다.");
    const { count } = await supabase.from("career_records").select("id", { count: "exact", head: true });
    return { ok: true, remaining: count ?? 0 };
  });

// Deletes the caller's photo, data and auth account.
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ context }) => {
    assertFresh(context.claims as { iat?: number });
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: files } = await supabaseAdmin.storage.from("avatars").list(userId);
    if (files && files.length) await supabaseAdmin.storage.from("avatars").remove(files.map((f) => `${userId}/${f.name}`));
    await supabaseAdmin.from("career_records").delete().eq("user_id", userId);
    await supabaseAdmin.from("preferences").delete().eq("user_id", userId);
    await supabaseAdmin.from("profiles").delete().eq("user_id", userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw new Error("계정 삭제에 실패했습니다.");
    const { data: check } = await supabaseAdmin.auth.admin.getUserById(userId);
    return { ok: !check?.user };
  });
