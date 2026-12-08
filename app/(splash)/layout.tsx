import { AppFrame } from "@/components/AppFrame";
import { SandBand } from "@/components/SandBand";

// The splash page fills the window in tan (nav included), so no strip of the
// base page colour shows below it, and it skips the site footer.
export default function SplashLayout({ children }: LayoutProps<"/">) {
  return (
    <SandBand>
      <AppFrame footer={false} height="fill">
        {children}
      </AppFrame>
    </SandBand>
  );
}
