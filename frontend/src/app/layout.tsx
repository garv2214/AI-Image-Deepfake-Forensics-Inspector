import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PixelTrace — AI Media Forensics",
  description:
    "Four-layer AI media verification workspace combining plain-English explanations with EXIF/C2PA provenance auditing, Error Level Analysis (ELA), 2D FFT spectral forensics, and Deep Vision Grad-CAM.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#090A0D",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <meta name="color-scheme" content="dark" />
      </head>
      <body className="min-h-screen antialiased selection:bg-[#EAB308]/30 selection:text-[#FEF08A]">
        {children}
      </body>
    </html>
  );
}
