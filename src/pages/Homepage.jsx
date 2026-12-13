import Home from "../components/Home";
import About from "../components/About";
import Skills from "../components/Skills";
import Projects from "../components/Projects";
import Education from "../components/Education";
import Contact from "../components/Contect";

export default function HomePage() {
  return (
    <div className="w-full flex flex-col">
      {/* Hero / Home Section */}
      <div className="w-full min-h-screen flex items-center justify-center">
        <Home />
      </div>

      {/* Scrollable Portfolio Sections */}
      <About />
      <Skills />
      <Projects />
      <Education />
      <Contact />
    </div>
  );
}
