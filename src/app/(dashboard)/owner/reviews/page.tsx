import { requireRole } from "@/lib/auth-guard";
import { ReviewManagementPage } from "@/components/reviews/review-management-page";

export default async function OwnerReviewsPage() {
  await requireRole("OWNER");

  return <ReviewManagementPage basePath="/owner/reviews" />;
}
