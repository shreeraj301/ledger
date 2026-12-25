import { createFileRoute, redirect } from "@tanstack/react-router";

// Folded into Decisions. Old links still land somewhere useful.
export const Route = createFileRoute("/changes")({
  beforeLoad: ({ location }) => {
    throw redirect({ to: "/decisions", hash: location.hash });
  },
});
