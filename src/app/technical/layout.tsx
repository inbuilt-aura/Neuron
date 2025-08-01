"use client";

import { TechnicalSidebar } from "@/src/components/technical/technical-Sidebar";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <TechnicalSidebar />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
