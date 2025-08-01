"use client";

import { EditorSidebar } from "@/src/components/editor/editorSidebar";



export default function ClientLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <EditorSidebar />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
