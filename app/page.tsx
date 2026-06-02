import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { auth } from "@/lib/auth/server";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { data: session } = await auth.getSession();

  if (session?.user) {
    redirect("/inbox");
  }

  return (
    <div className="cloop-atmosphere cloop-grain flex flex-1 flex-col items-center justify-center gap-10 p-8">
      <div className="relative max-w-lg space-y-4 text-center">
        <p className="font-display text-caption tracking-wide text-accent uppercase">
          Personal AI-native tasks
        </p>
        <h1 className="font-display text-display text-ink">Cloop</h1>
        <p className="text-body text-ink-secondary">
          Organize work across workspaces, capture tasks in plain language, and
          let AI read and act on your tasks.
        </p>
      </div>
      <div className="relative flex gap-3">
        <Link href="/login" className={cn(buttonVariants())}>
          Sign in
        </Link>
        <Link
          href="/auth/sign-up"
          className={cn(buttonVariants({ variant: "outline" }))}
        >
          Sign up
        </Link>
      </div>
      <p className="relative text-caption text-ink-muted">
        Press <Kbd>⌘K</Kbd> anywhere in the app for the command palette
      </p>
    </div>
  );
}
