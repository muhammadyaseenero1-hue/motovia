import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MotoVia — Find Your Perfect Drive",
  description: "Premium car rentals made simple.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
