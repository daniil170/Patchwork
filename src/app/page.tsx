import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { Hero } from "@/components/landing/Hero";
import { StudioPlaceholder } from "@/components/studio/StudioPlaceholder";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { ForWho } from "@/components/landing/ForWho";
import { Features } from "@/components/landing/Features";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <StudioPlaceholder />
        <HowItWorks />
        <ForWho />
        <Features />
      </main>
      <Footer />
    </div>
  );
}
