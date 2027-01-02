import { ReportsManagementPage } from "@/components/reports/reports-management-page";
import { requireRole } from "@/lib/auth-guard";

type PageProps = {
  searchParams: Promise<{
    period?: string;
    start?: string;
    end?: string;
  }>;
};

export default async function OwnerReportsPage({
  searchParams,
}: PageProps) {
  await requireRole("OWNER");

  const params = await searchParams;

  return (
    <ReportsManagementPage
      period={params.period}
      startDate={params.start}
      endDate={params.end}
    />
  );
}
