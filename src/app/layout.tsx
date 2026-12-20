import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ops Queue — Operations Management",
  description:
    "Manage operational requests and automatically assign them to agents based on skills and capacity.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
