import { AppFrame } from "@/components/AppFrame";

// The splash page fills the screen, so it skips the site footer.
export default function SplashLayout({ children }: LayoutProps<"/">) {
  return <AppFrame footer={false}>{children}</AppFrame>;
}
