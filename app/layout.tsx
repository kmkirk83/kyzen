import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./advanced-ui.css";
import "./visual.css";
import "./responsive.css";
import "./brandvision.css";
import { PwaRegister } from "./components/PwaRegister";

export const metadata: Metadata = {
  title: "kyzen | GEO client reporting for agencies",
  description:
    "White-label AI citation tracking and GEO reporting for agencies. Free citation audit.",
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

const jsonLd={ "@context":"https://schema.org","@graph":[
 {"@type":"Organization","name":"Kyzen","url":"https://kyzen-demo.vercel.app"},
 {"@type":"SoftwareApplication","name":"Kyzen","applicationCategory":"BusinessApplication","operatingSystem":"Web","offers":{"@type":"Offer","price":"149","priceCurrency":"USD"}},
 {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"What is Kyzen?","acceptedAnswer":{"@type":"Answer","text":"GEO client reporting for agencies: AI citation tracking per client workspace with white-label reports."}}]}]};
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd)}} />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
