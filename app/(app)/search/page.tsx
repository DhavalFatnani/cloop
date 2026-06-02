"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { FilteredTasksView } from "@/components/tasks/filtered-tasks-view";
import { Skeleton } from "@/components/ui/skeleton";

function SearchContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get("q")?.trim() ?? "";

  return (
    <FilteredTasksView
      title={q ? `Search: “${q}”` : "Search"}
      description="Matching task titles and notes in the active workspace."
      baseQuery={{}}
      fixedOptions={{
        search: q || undefined,
        sortBy: "createdAt",
        sortOrder: "desc",
      }}
      emptyVariant="no-search-results"
    />
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
