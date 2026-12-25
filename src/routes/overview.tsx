import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/house/house-page";

export const Route = createFileRoute("/overview")({
  component: HomePage,
});
