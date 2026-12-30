import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import ScrollFilm from "@/components/ScrollFilm";
import {
  About,
  Services,
  Stats,
  Industries,
  Process,
  Coverage,
  CtaBand,
  Contact,
} from "@/components/HomeSections";

export default function Home() {
  return (
    <>
      <Header overlay />
      <main id="main">
        <ScrollFilm />
        <About />
        <Services />
        <Stats />
        <Industries />
        <Process />
        <Coverage />
        <CtaBand />
        <Contact />
      </main>
      <Footer />
      <ScrollReveal />
    </>
  );
}
