import type { Metadata } from "next";
import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { DemoShell } from "@/components/demo/demo-shell";
import { buildDemoDashboard, DEMO_SOURCES } from "@/lib/demo/dashboard";

export const metadata: Metadata = {
  title: "Live demo — AnswerOS",
  description: "Explore a sample AI visibility dashboard: scores, competitor share, cited sources, and recommendations.",
};

export default function DemoPage() {
  const data = buildDemoDashboard();

  return (
    <DemoShell>
      <DashboardContent company={data.company} data={data} demoSources={DEMO_SOURCES} />
    </DemoShell>
  );
}
