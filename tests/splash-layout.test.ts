import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import SplashLayout from "@/app/(splash)/layout";
import { AppFrame } from "@/components/AppFrame";
import { SandBand } from "@/components/SandBand";

type El = ReactElement<{ children?: unknown; footer?: boolean; height?: string }>;

describe("splash layout", () => {
  // Review finding: with only the page section in tan, the base page colour
  // showed below it on tall screens. The whole frame is tan and fills the window.
  it("whole frame is tan and fills the window", () => {
    const el = SplashLayout({ children: null } as never) as El;
    expect(el.type).toBe(SandBand);
    const frame = el.props.children as El;
    expect(frame.type).toBe(AppFrame);
    expect(frame.props.footer).toBe(false);
    expect(frame.props.height).toBe("fill");
  });
});
