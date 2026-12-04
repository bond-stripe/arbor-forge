"use client";

import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import { usePathname } from "next/navigation";
import { logOut } from "@/app/(site)/logout/actions";

export type NavUser = { role: "customer" | "admin" } | null;

const CUSTOMER_LINKS = [
  { href: "/book", label: "Book" },
  { href: "/appointments", label: "My appointments" },
  { href: "/account/cards", label: "Saved cards" },
];

/** Top navigation for the customer-facing site. `user` undefined = still loading. */
export function SiteNav({ user }: { user?: NavUser }) {
  const pathname = usePathname();
  const links = user?.role === "customer" ? CUSTOMER_LINKS : user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : [];
  return (
    <TopNav
      heading={<TopNavHeading heading="Arbor Forge" headingHref="/" />}
      startContent={links.map((l) => (
        <TopNavItem key={l.href} href={l.href} label={l.label} isSelected={pathname.startsWith(l.href)} />
      ))}
      endContent={
        user === undefined ? null : user ? (
          <form action={logOut}>
            <Button type="submit" variant="ghost" size="sm" label="Log out" />
          </form>
        ) : (
          <HStack gap={2}>
            <Button href="/login" variant="ghost" size="sm" label="Log in" />
            <Button href="/signup" variant="primary" size="sm" label="Sign up" />
          </HStack>
        )
      }
    />
  );
}
