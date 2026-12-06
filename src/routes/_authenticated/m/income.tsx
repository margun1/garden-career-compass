import { createFileRoute } from "@tanstack/react-router";
import { RecordList } from "@/components/app/record-list";

export const Route = createFileRoute("/_authenticated/m/income")({
  component: () => <RecordList menu="income" />,
});
