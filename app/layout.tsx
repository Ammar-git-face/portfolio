import type { Metadata } from "next";
import { Bebas_Neue, Manrope } from "next/font/google";
import "./globals.css";

const bebasNeue = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
});

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
});

export const metadata: Metadata = {
  title: "Amar Hussaini — React & Full-Stack Developer",
  description:
    "Portfolio of Amar Hussaini, a React and full-stack developer working with Next.js, TypeScript, NestJS and PHP.",
  openGraph: {
    title: "Amar Hussaini — React & Full-Stack Developer",
    description:
      "Portfolio of Amar Hussaini, a React and full-stack developer working with Next.js, TypeScript, NestJS and PHP.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Amar Hussaini — React & Full-Stack Developer",
    description:
      "Portfolio of Amar Hussaini, a React and full-stack developer working with Next.js, TypeScript, NestJS and PHP.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${bebasNeue.variable} ${manrope.variable} ${manrope.className}`}>
        {children}
      </body>
    </html>
  );
}
