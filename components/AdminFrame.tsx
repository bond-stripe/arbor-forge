"use client";

import { AppShell } from "@astryxdesign/core/AppShell";
import { SideNav, SideNavHeading, SideNavItem } from "@astryxdesign/core/SideNav";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

const ITEMS = [
  { href: "/admin", label: "Appointments" },
  { href: "/admin/services", label: "Services" },
  { href: "/admin/technicians", label: "Technicians" },
];

function Items({ pathname }: { pathname: string | null }) {
  return ITEMS.map((item) => <SideNavItem key={item.href} href={item.href} label={item.label} isSelected={pathname === item.href} />);
}

function SelectedItems() {
  return <Items pathname={usePathname()} />;
}

/** Admin page frame: side navigation plus content. */
export function AdminFrame({ children }: { children: ReactNode }) {
  return (
    <AppShell
      contentPadding={6}
      sideNav={
        <SideNav
          header={<SideNavHeading heading="Arbor Forge Admin" headingHref="/admin" />}
          footer={<SideNavItem href="/" label="Back to site" />}
        >
          <Suspense fallback={<Items pathname={null} />}>
            <SelectedItems />
          </Suspense>
        </SideNav>
      }
    >
      {children}
    </AppShell>
  );
}
