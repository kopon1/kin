import { Nav } from "@/components/landing/Nav";
import { Hero } from "@/components/landing/Hero";
import { Bento } from "@/components/landing/Bento";
import { Phones } from "@/components/landing/Phones";
import { VideoModal } from "@/components/landing/VideoModal";
import { FeatureList, FeatureRows, Architecture, Footer } from "@/components/landing/Sections";

export default function Landing() {
  return (
    <div className="overflow-x-clip bg-white">
      <Nav />
      <main>
        <Hero />
        <Bento />
        <Phones />
        <FeatureList />
        <FeatureRows />
        <Architecture />
      </main>
      <Footer />
      <VideoModal />
    </div>
  );
}
