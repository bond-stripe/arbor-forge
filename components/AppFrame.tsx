import { AppShell } from "@astryxdesign/core/AppShell";
import { Suspense, type ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { SiteNav } from "@/components/SiteNav";

async function SignedInNav() {
  const user = await getCurrentUser();
  return <SiteNav user={user ? { role: user.role } : null} />;
}

/** Customer-facing page frame: top navigation plus content. */
export function AppFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell
      height="auto"
      variant="section"
      topNav={
        <Suspense fallback={<SiteNav />}>
          <SignedInNav />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
