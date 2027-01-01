import { requireRole } from "@/lib/auth-guard";
import { ReviewManagementPage } from "@/components/reviews/review-management-page";

export default async function AdminReviewsPage() {
  await requireRole("ADMIN");

  return <ReviewManagementPage basePath="/admin/reviews" />;
}
