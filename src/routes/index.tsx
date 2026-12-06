import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "정원'ⓢ 커리어 경영비서" },
      { name: "description", content: "경력, 자격증, 목표, 일정, 연봉을 한 곳에서 관리하는 개인 커리어 비서" },
      { property: "og:title", content: "정원'ⓢ 커리어 경영비서" },
      { property: "og:description", content: "경력, 자격증, 목표, 일정, 연봉을 한 곳에서 관리하는 개인 커리어 비서" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
