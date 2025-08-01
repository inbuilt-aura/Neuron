"use client";

import { BiostatSidebar } from "@/src/components/biostatistian/bio-Sidebar";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <BiostatSidebar />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
