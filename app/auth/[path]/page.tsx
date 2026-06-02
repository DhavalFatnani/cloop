import { AuthView } from "@neondatabase/auth-ui";

export const dynamicParams = false;

export default async function AuthPage({
  params,
}: {
  params: Promise<{ path: string }>;
}) {
  const { path } = await params;

  return (
    <main className="cloop-atmosphere cloop-grain flex min-h-full flex-col items-center justify-center p-4 md:p-6">
      <div className="relative mb-8 text-center">
        <p className="font-display text-h3 tracking-tight text-ink">Cloop</p>
        <p className="text-small text-ink-muted">
          Sign in to close the loop on your tasks
        </p>
      </div>
      <div className="relative w-full max-w-sm">
        <AuthView path={path} />
      </div>
    </main>
  );
}
