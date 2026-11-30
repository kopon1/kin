import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "./globals.css";
import { SWRegister } from "@/components/SWRegister";
import { KeyboardFocus } from "@/components/KeyboardFocus";
import { VercelAnalytics } from "@/components/VercelAnalytics";

export const metadata: Metadata = {
  title: "Kin: your diabetes, remembered",
  description:
    "Kin is a personal AI assistant for diabetes. It remembers your meds, meals and routines, reminds you at the right moments, and works offline.",
  applicationName: "Kin",
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Kin", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      {/* Chrome Prompt API origin trial: lets Gemini Nano run for visitors of the hosted site */}
      {process.env.NEXT_PUBLIC_PROMPT_API_ORIGIN_TRIAL && (
        <head>
          <meta httpEquiv="origin-trial" content={process.env.NEXT_PUBLIC_PROMPT_API_ORIGIN_TRIAL} />
        </head>
      )}
      <body className="min-h-full">
        {children}
        <SWRegister />
        <VercelAnalytics />
        <KeyboardFocus />
      </body>
    </html>
  );
}
