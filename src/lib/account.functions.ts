import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const REAUTH_WINDOW_SEC = 10 * 60;
const input = z.object({ confirm: z.literal("삭제") });

function recentlyAuthenticated(claims: { amr?: unknown }) {
  const now = Math.floor(Date.now() / 1000);
  return (
    Array.isArray(claims.amr) &&
    claims.amr.some((entry: unknown) => {
      if (!entry || typeof entry !== "object" || !("timestamp" in entry)) return false;
      const timestamp = entry.timestamp;
      return (
        typeof timestamp === "number" && timestamp <= now && now - timestamp <= REAUTH_WINDOW_SEC
      );
    })
  );
}

async function deletePhotos(supabase: SupabaseClient<Database>, userId: string) {
  const bucket = supabase.storage.from("avatars");
  for (;;) {
    const { data, error } = await bucket.list(userId, { limit: 100 });
    if (error) throw new Error("프로필 사진을 확인하지 못했습니다.");
    if (!data.length) return;
    const paths = data.map((file) => `${userId}/${file.name}`);
    const result = await bucket.remove(paths);
    if (result.error || !result.data.length) throw new Error("프로필 사진을 삭제하지 못했습니다.");
  }
}

// Deletes all of the caller's records, photo and profile fields; the account stays.
export const deleteMyData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ context }) => {
    if (!recentlyAuthenticated(context.claims))
      return { ok: false as const, reauthRequired: true as const };
    const { supabase, userId } = context;
    await deletePhotos(supabase, userId);
    const r1 = await supabase.from("career_records").delete().eq("user_id", userId);
    if (r1.error) throw new Error("기록 삭제에 실패했습니다.");
    const r2 = await supabase
      .from("profiles")
      .update({
        name: null,
        major: null,
        company: null,
        position: null,
        bio: null,
        photo_path: null,
      })
      .eq("user_id", userId);
    if (r2.error) throw new Error("프로필 초기화에 실패했습니다.");
    const { count, error } = await supabase
      .from("career_records")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error || count !== 0) throw new Error("기록 삭제를 확인하지 못했습니다.");
    return { ok: true as const };
  });

// Deletes the caller's photo, data and auth account.
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => input.parse(d))
  .handler(async ({ context }) => {
    if (!recentlyAuthenticated(context.claims))
      return { ok: false as const, reauthRequired: true as const };
    const { userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await deletePhotos(supabaseAdmin, userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (error) throw new Error("계정 삭제에 실패했습니다.");
    const verification = await supabaseAdmin.auth.admin.getUserById(userId);
    if (verification.error?.status !== 404) throw new Error("계정 삭제를 확인하지 못했습니다.");
    return { ok: true as const };
  });
