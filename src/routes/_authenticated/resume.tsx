import { createFileRoute } from "@tanstack/react-router";
import { ErrorBox, Loading } from "@/components/app/common";
import { RecordList } from "@/components/app/record-list";
import { SingleNote } from "@/components/app/single-note";
import { useRecords } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/resume")({ component: Resume });

function Resume() {
  const records = useRecords();
  if (records.isPending) return <Loading />;
  if (records.isError) return <ErrorBox onRetry={() => void records.refetch()} />;
  return (
    <div className="grid gap-5">
      <h1 className="text-2xl font-bold">이력서·포트폴리오</h1>
      <SingleNote
        type="resume"
        title="이력서"
        record={records.data.find((record) => record.type === "resume")}
      />
      <RecordList menu="portfolio" heading={false} />
    </div>
  );
}
