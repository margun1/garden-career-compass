import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "./common";
import { type CareerRecord } from "@/lib/career";
import { errMsg, useSaveRecord } from "@/lib/data";

export function SingleNote({
  type,
  title,
  record,
}: {
  type: "resume" | "memo";
  title: string;
  record?: CareerRecord | undefined;
}) {
  const save = useSaveRecord();
  const [draft, setDraft] = useState<{ content?: string; introduction?: string }>({});
  const text = draft.content ?? String(record?.payload["content"] ?? record?.payload["text"] ?? "");
  const introduction = draft.introduction ?? String(record?.payload["introduction"] ?? "");
  const dirty = Object.keys(draft).length > 0;
  const mutation = useMutation({
    mutationFn: () =>
      save.mutateAsync({
        ...(record ? { id: record.id } : {}),
        type,
        title,
        payload: {
          ...record?.payload,
          content: text,
          ...(type === "resume" ? { introduction } : {}),
        },
      }),
    onSuccess: () => setDraft({}),
    onError: (error) => toast.error(errMsg(error)),
  });
  const { mutate, isPending, isError, isSuccess, reset } = mutation;

  useEffect(() => {
    if (type !== "memo" || !dirty || isPending || isError) return;
    const timer = window.setTimeout(() => mutate(), 800);
    return () => window.clearTimeout(timer);
  }, [type, dirty, text, isPending, isError, mutate]);

  return (
    <Card title={title}>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (dirty && !isPending) mutate();
        }}
      >
        {type === "resume" && (
          <div className="grid gap-2">
            <Label htmlFor="resume-introduction">자기소개</Label>
            <Textarea
              id="resume-introduction"
              rows={4}
              value={introduction}
              disabled={isPending}
              onChange={(event) => {
                reset();
                setDraft({ ...draft, introduction: event.target.value });
              }}
            />
          </div>
        )}
        <div className="grid gap-2">
          {type === "resume" && <Label htmlFor="resume-description">경력기술서</Label>}
          <Textarea
            id={type === "resume" ? "resume-description" : "career-memo"}
            aria-label={type === "resume" ? "경력기술서" : title}
            rows={type === "resume" ? 8 : 4}
            value={text}
            disabled={isPending}
            onChange={(event) => {
              reset();
              setDraft({ ...draft, content: event.target.value });
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={!dirty || isPending}>
            {isError ? "저장 재시도" : "저장"}
          </Button>
          {type === "resume" && (
            <Button
              type="button"
              variant="outline"
              disabled={!text && !introduction}
              onClick={() => {
                void navigator.clipboard
                  .writeText([introduction, text].filter(Boolean).join("\n\n"))
                  .then(
                    () => toast.success("이력서를 복사했습니다."),
                    () => toast.error("이력서를 복사하지 못했습니다."),
                  );
              }}
            >
              이력서 복사
            </Button>
          )}
          <span role="status" className="text-sm text-muted-foreground">
            {isPending ? "저장 중…" : isSuccess ? "저장했습니다." : ""}
          </span>
        </div>
      </form>
    </Card>
  );
}
