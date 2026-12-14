import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./advanced-ui.css";
import { PwaRegister } from "./components/PwaRegister";
import { Analytics } from "@vercel/analytics/next";

export const metadata: Metadata = {
  title: "kyzen | AI Visibility Intelligence",
  description:
    "Commercial SaaS foundation for measuring, monitoring, and improving brand visibility across generative platforms.",
  metadataBase: new URL("https://kyzen-demo.vercel.app"),
  applicationName: "kyzen",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "kyzen",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0f172a" },
    { media: "(prefers-color-scheme: light)", color: "#0f172a" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <PwaRegister />
        <Analytics />
      </body>
    </html>
  );
}
