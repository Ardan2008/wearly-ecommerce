import { ReportsManagementPage } from "@/components/reports/reports-management-page";
import { requireRole } from "@/lib/auth-guard";

type PageProps = {
  searchParams: Promise<{
    period?: string;
    start?: string;
    end?: string;
  }>;
};

export default async function AdminReportsPage({
  searchParams,
}: PageProps) {
  await requireRole("ADMIN");

  const params = await searchParams;

  return (
    <ReportsManagementPage
      period={params.period}
      startDate={params.start}
      endDate={params.end}
    />
  );
}
