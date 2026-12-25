import { createFileRoute, redirect } from "@tanstack/react-router";

// Folded into Decisions. Old links still land somewhere useful.
export const Route = createFileRoute("/history")({
  beforeLoad: ({ location }) => {
    throw redirect({ to: "/decisions", hash: location.hash });
  },
});
