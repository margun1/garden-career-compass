import { createFileRoute } from "@tanstack/react-router";
import { RecordList } from "@/components/app/record-list";

export const Route = createFileRoute("/_authenticated/m/achievement")({
  component: () => <RecordList menu="achievement" />,
});
