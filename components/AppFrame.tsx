import { AppShell } from "@astryxdesign/core/AppShell";
import { Suspense, type ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/dal";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteNav, SiteNavFallback } from "@/components/SiteNav";

async function SignedInNav() {
  const user = await getCurrentUser();
  return <SiteNav user={user ? { role: user.role } : null} />;
}

/** Customer-facing page frame: top navigation, content and (unless `footer` is false) the footer. */
export function AppFrame({ children, footer = true }: { children: ReactNode; footer?: boolean }) {
  return (
    <AppShell
      height="auto"
      variant="section"
      topNav={
        <Suspense fallback={<SiteNavFallback />}>
          <SignedInNav />
        </Suspense>
      }
    >
      {children}
      {footer && <SiteFooter />}
    </AppShell>
  );
}
