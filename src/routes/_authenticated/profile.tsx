import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, ErrorBox, Loading } from "@/components/app/common";
import { supabase } from "@/integrations/supabase/client";
import { errMsg, usePhotoUrl, useProfile, type Profile } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/profile")({ component: ProfilePage });

const fields = {
  name: "이름",
  major: "전공",
  company: "현재 직장",
  position: "직급",
  bio: "소개",
} as const;
type ProfileFields = Pick<Profile, keyof typeof fields>;
const imageTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

function ProfilePage() {
  const profile = useProfile();
  if (profile.isPending) return <Loading />;
  if (profile.isError) return <ErrorBox onRetry={() => void profile.refetch()} />;
  return <ProfileForm key={profile.data.user_id} profile={profile.data} />;
}

function ProfileForm({ profile }: { profile: Profile }) {
  const qc = useQueryClient();
  const photo = usePhotoUrl(profile.photo_path);
  const [draft, setDraft] = useState<Partial<ProfileFields>>({});
  const save = useMutation({
    mutationFn: async (values: Partial<ProfileFields> & { photo_path?: string | null }) => {
      const { error } = await supabase
        .from("profiles")
        .update(values)
        .eq("user_id", profile.user_id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["profile", profile.user_id] }),
  });
  const changePhoto = useMutation({
    mutationFn: async (file: File | null) => {
      const bucket = supabase.storage.from("avatars");
      let path = null;
      if (file) {
        const extension = imageTypes.get(file.type);
        if (!extension || file.size === 0 || file.size > 5 * 1024 * 1024)
          throw new Error("5MB 이하의 JPEG, PNG, WebP 사진을 선택해 주세요.");
        path = `${profile.user_id}/${crypto.randomUUID()}.${extension}`;
        const { error } = await bucket.upload(path, file);
        if (error) throw error;
      }
      try {
        await save.mutateAsync({ photo_path: path });
      } catch (error) {
        if (path) await bucket.remove([path]);
        throw error;
      }
      if (profile.photo_path) {
        const { error } = await bucket.remove([profile.photo_path]);
        if (error) toast.error("이전 사진 파일을 저장소에서 정리하지 못했습니다.");
      }
    },
    onSuccess: () => toast.success("프로필 사진을 변경했습니다."),
    onError: (error) => toast.error(errMsg(error)),
  });
  const busy = save.isPending || changePhoto.isPending;
  return (
    <div className="grid max-w-2xl gap-4">
      <h1 className="text-2xl font-bold">나의 프로필</h1>
      <Card title="프로필 사진">
        <div className="grid gap-3">
          {photo.data && (
            <img className="size-24 rounded-full object-cover" src={photo.data} alt="프로필 사진" />
          )}
          <Input
            type="file"
            aria-label="프로필 사진 변경"
            accept={[...imageTypes.keys()].join(",")}
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) changePhoto.mutate(file);
            }}
          />
          {profile.photo_path && (
            <Button
              variant="outline"
              className="justify-self-start"
              disabled={busy}
              onClick={() => changePhoto.mutate(null)}
            >
              사진 삭제
            </Button>
          )}
        </div>
      </Card>
      <Card title="기본 정보">
        <form
          className="grid gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            try {
              await save.mutateAsync(draft);
              setDraft({});
              toast.success("프로필을 저장했습니다.");
            } catch (error) {
              toast.error(errMsg(error));
            }
          }}
        >
          {(Object.keys(fields) as (keyof ProfileFields)[]).map((key) => {
            const props = {
              id: key,
              value: draft[key] ?? profile[key] ?? "",
              disabled: busy,
              onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                setDraft({ ...draft, [key]: event.target.value }),
            };
            return (
              <div key={key} className="grid gap-1.5">
                <Label htmlFor={key}>{fields[key]}</Label>
                {key === "bio" ? <Textarea {...props} /> : <Input {...props} />}
              </div>
            );
          })}
          <Button
            type="submit"
            className="justify-self-start"
            disabled={busy || !Object.keys(draft).length}
          >
            저장
          </Button>
        </form>
      </Card>
    </div>
  );
}
