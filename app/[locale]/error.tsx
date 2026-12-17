"use client";

import { ErrorView } from "@/components/layout/status-views";

export default function ErrorBoundary({ reset }: { error: Error; reset: () => void }) {
  return <ErrorView reset={reset} />;
}
