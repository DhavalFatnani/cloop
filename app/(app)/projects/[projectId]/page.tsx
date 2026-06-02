"use client";

import { useParams } from "next/navigation";
import { ProjectPageClient } from "@/components/app/project-page-client";

export default function ProjectPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  if (!projectId) return null;
  return <ProjectPageClient projectId={projectId} />;
}
