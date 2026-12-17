import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { IntroSplash } from "@/components/brand/IntroSplash";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Patchwork — Visual Architecture & Security Auditor",
  description:
    "Deterministic static security analysis, module blast radius visualization, and Google Gemini patch synthesis.",
  icons: {
    icon: "/icon.svg",
  },
};

const themeInitScript = `(function(){try{var k="patchwork-theme";var s=localStorage.getItem(k);var m=document.querySelector('meta[name="color-scheme"]');if(s==="light"||s==="dark"){if(m)m.content=s;}else{s=null;}var d=s==="dark"||(!s&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);document.documentElement.classList.toggle("light",s==="light");}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-[var(--pw-bg)] text-[var(--pw-text)]">
        <IntroSplash />
        {children}
      </body>
    </html>
  );
}
