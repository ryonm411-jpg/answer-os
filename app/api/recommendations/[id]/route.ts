import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getCompanyByClerkId } from "@/lib/db/companies";
import { setRecommendationCompleted } from "@/lib/db/recommendations";
import { trackEvent } from "@/lib/analytics/posthog";
import { EVENTS } from "@/lib/analytics/events";
import { captureApiError } from "@/lib/monitoring/sentry";

/**
 * PATCH /api/recommendations/:id
 * Marks an owned recommendation as completed or pending. Body: { completed: boolean }
 */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json(
      { error: { message: "Unauthorized" } },
      { status: 401 }
    );
  }

  const company = await getCompanyByClerkId(userId);
  if (!company) {
    return NextResponse.json(
      { error: { message: "Company not found" } },
      { status: 404 }
    );
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: { message: "Invalid JSON body" } },
      { status: 400 }
    );
  }

  const completed = (body as { completed?: unknown } | null)?.completed;
  if (typeof completed !== "boolean") {
    return NextResponse.json(
      { error: { message: "completed must be a boolean" } },
      { status: 400 }
    );
  }

  try {
    const updated = await setRecommendationCompleted(id, company.id, completed);
    if (!updated) {
      return NextResponse.json(
        { error: { message: "Recommendation not found" } },
        { status: 404 }
      );
    }

    await trackEvent(EVENTS.RECOMMENDATION_TOGGLED, userId, {
      recommendation_id: id,
      completed,
    });

    return NextResponse.json({ data: { id, completed } });
  } catch (err) {
    captureApiError(err, `/api/recommendations/${id}`);
    return NextResponse.json(
      { error: { message: "Failed to update recommendation" } },
      { status: 500 }
    );
  }
}
