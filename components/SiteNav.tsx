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

const wordmark = <TopNavHeading heading="Arbor Forge" headingHref="/" />;

/** Placeholder nav while the signed-in user loads. Reads no URL data, so it can prerender. */
export function SiteNavFallback() {
  return <TopNav heading={wordmark} />;
}

/** Top navigation for the customer-facing site. */
export function SiteNav({ user }: { user: NavUser }) {
  const pathname = usePathname();
  const links = user?.role === "customer" ? CUSTOMER_LINKS : user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : [];
  return (
    <TopNav
      heading={wordmark}
      startContent={links.map((l) => (
        <TopNavItem key={l.href} href={l.href} label={l.label} isSelected={pathname.startsWith(l.href)} />
      ))}
      endContent={
        user ? (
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
