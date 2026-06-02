import { ProjectPageClient } from "@/components/app/project-page-client";

type ProjectPageProps = {
  params: Promise<{ projectId: string }>;
};

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { projectId } = await params;
  return <ProjectPageClient projectId={projectId} />;
}
