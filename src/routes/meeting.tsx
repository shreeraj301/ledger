import { createFileRoute, redirect } from "@tanstack/react-router";

// Folded into the house. Old links still land somewhere useful.
export const Route = createFileRoute("/meeting")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
