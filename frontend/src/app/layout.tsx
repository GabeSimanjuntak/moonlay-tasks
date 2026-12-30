import type { Metadata } from "next";

import { Providers } from "@/components/layout/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Moonlay Tasks", template: "%s | Moonlay Tasks" },
  description: "Plan tasks, deadlines and who is responsible.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
