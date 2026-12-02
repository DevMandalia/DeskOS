"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

/**
 * Back to the Feedback list at the same scroll position: when the visitor came from
 * the list, step back in history and the list restores its scroll position; otherwise
 * land on the list at this item's card.
 */
export function BackToList({ itemId }: { itemId: string }) {
  const router = useRouter();
  return (
    <Link
      href={`/feedback#fb-${itemId}`}
      onClick={(e) => {
        // The list leaves a scroll marker when a title is clicked; no marker means a direct visit.
        if (window.sessionStorage.getItem("desk-feedback-scroll") && window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
    >
      ← Feedback
    </Link>
  );
}
