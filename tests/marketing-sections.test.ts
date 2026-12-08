import { createElement, type FunctionComponent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CredentialsBar } from "@/components/marketing/CredentialsBar";
import { Hero } from "@/components/marketing/Hero";
import { StatsStrip } from "@/components/marketing/StatsStrip";
import { Testimonials } from "@/components/marketing/Testimonials";
import { WhoWeAre } from "@/components/marketing/WhoWeAre";
import { SiteNav } from "@/components/SiteNav";
import { PHOTOS, TESTIMONIALS } from "@/lib/marketing-content";

const html = (c: FunctionComponent) => renderToStaticMarkup(createElement(c));
const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/'/g, "&#x27;");

describe("landing sections", () => {
  it("hero links to booking and services", () => {
    const out = html(Hero);
    expect(out).toContain('href="/book"');
    expect(out).toContain('href="/services"');
    expect(out).toContain("since 1976");
    expect(out).toContain(`alt="${attr(PHOTOS.hero.alt)}"`);
  });

  it("stats show fifty years", () => {
    expect(html(StatsStrip)).toContain("50 years");
  });

  it("credentials bar shows all five", () => {
    expect(html(CredentialsBar).match(/role="img"/g)).toHaveLength(5);
  });

  it("who we are shows the climber", () => {
    expect(html(WhoWeAre)).toContain(`alt="${attr(PHOTOS.climber.alt)}"`);
  });

  it("testimonials show three quotes", () => {
    const out = html(Testimonials);
    for (const t of TESTIMONIALS) expect(out).toContain(t.name);
  });

  it("nav links to services when signed out", () => {
    expect(renderToStaticMarkup(createElement(SiteNav, { user: null }))).toContain('href="/services"');
  });
});
