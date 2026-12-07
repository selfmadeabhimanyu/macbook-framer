import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MacBook Framer — Live Website Mockups in 2K & 4K",
  description:
    "Browse any live website inside a MacBook Pro Safari frame and export 2K or 4K screenshots. No login, no saved data, runs locally.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full overflow-hidden bg-[#f5f5f7] text-[#1d1d1f] antialiased selection:bg-[#007aff]/15">
        {children}
      </body>
    </html>
  );
}
