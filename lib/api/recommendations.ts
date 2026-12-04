export interface UpdateRecommendationResponse {
  data?: {
    id: string;
    completed: boolean;
  };
  error?: {
    message: string;
  };
}

/** Mark a recommendation as completed or pending */
export async function updateRecommendationCompleted(
  id: string,
  completed: boolean
): Promise<void> {
  const res = await fetch(`/api/recommendations/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed }),
  });

  const text = await res.text();
  let body: UpdateRecommendationResponse = {};
  try {
    body = JSON.parse(text);
  } catch {
    // Non-JSON response (e.g., HTML error page)
  }

  if (!res.ok) {
    throw new Error(body.error?.message || "Failed to update recommendation");
  }
}
