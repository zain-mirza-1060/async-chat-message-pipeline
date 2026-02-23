"use client";

import { ChatShell } from "@/components/ChatShell";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--background)]">
      <ChatShell />
    </div>
  );
}
