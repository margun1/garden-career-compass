import { createFileRoute } from "@tanstack/react-router";
import { Schedule } from "@/components/app/schedule";

export const Route = createFileRoute("/_authenticated/schedule")({ component: Schedule });
