import { SmoothScrollProvider } from "@/components/animations/SmoothScrollProvider";
import { MarketingFooter } from "@/components/navigation/MarketingFooter";
import { MarketingNav } from "@/components/navigation/MarketingNav";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SmoothScrollProvider>
      <div className="flex min-h-screen flex-col">
        <MarketingNav />
        <div className="flex-1">{children}</div>
        <MarketingFooter />
      </div>
    </SmoothScrollProvider>
  );
}
