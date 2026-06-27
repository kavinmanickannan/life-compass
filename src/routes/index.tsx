import { createFileRoute } from "@tanstack/react-router";
import { LifeOS } from "@/components/LifeOS";

export const Route = createFileRoute("/")({
  component: LifeOS,
});
