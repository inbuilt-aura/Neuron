"use client";

import { ResearcherSidebar } from "../../components/researcher/researcherSidebar";

export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <ResearcherSidebar />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
