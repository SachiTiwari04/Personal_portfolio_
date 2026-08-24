import "./styles/Work.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";

gsap.registerPlugin(ScrollTrigger);

const projects = [
  {
    title: "ORBITALOPS AI",
    category: "AI-POWERED SATELLITE MISSION OPERATIONS PLATFORM",
    description:
      "An AI-powered mission operations platform built around an explainable digital twin for satellite health monitoring and operator decision support. The system combines real-time telemetry, anomaly detection, predictive analysis, recovery planning, and what-if simulation into a unified mission operations workflow.",
    tools: [
      "Python",
      "FastAPI",
      "PostgreSQL",
      "SQLAlchemy",
      "React",
      "TypeScript",
      "Vite",
      "React Three Fiber",
      "Machine Learning",
      "Digital Twin",
    ],
    image: "/images/orbitalops_ai.png",
    github: "https://github.com/SachiTiwari04/orbitalops-ai",
  },
  {
    title: "SMARTCENTS",
    category: "AI-POWERED PERSONAL FINANCE ASSISTANT",
    description:
      "An AI-powered personal finance application that combines expense tracking, savings challenges, real-time market data, financial news, and personalized guidance. The application brings together transaction management, spending insights, stock and market analysis, sentiment analysis, and conversational assistance.",
    tools: ["Flutter", "Dart", "Firebase", "News API", "AI / NLP"],
    image: "/images/smartcents.jpg",
    github: "https://github.com/SachiTiwari04/SmartCents",
  },
  {
    title: "FARMGO",
    category: "SMART FARM MANAGEMENT & AI-ASSISTED LIVESTOCK MONITORING",
    description:
      "A smart farm management application designed to support livestock health and farm operations through AI-assisted analysis, farm mapping, and intelligent data features. The application includes AI-based fecal analysis for early identification of potential health issues, farm location management, and map-based functionality.",
    tools: [
      "Flutter",
      "Dart",
      "Firebase",
      "OpenAI API",
      "Google Maps API",
    ],
    image: "/images/farmgo.jpg",
    github: "https://github.com/SachiTiwari04/FarmGO-App",
  },
];

const Work = () => {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      // Project fade/slide entrance
      const boxes = gsap.utils.toArray<HTMLElement>(".work-project");
      boxes.forEach((box) => {
        gsap.fromTo(
          box,
          { opacity: 0, y: 50 },
          {
            opacity: 1,
            y: 0,
            duration: 1,
            ease: "power3.out",
            scrollTrigger: {
              trigger: box,
              start: "top 85%",
              end: "top 50%",
              toggleActions: "play none none none",
            },
          }
        );
      });

      // Subtle scroll-driven parallax and perspective tilt offsets for project screenshots
      const visuals = gsap.utils.toArray<HTMLElement>(".work-project-visual");
      visuals.forEach((visual, i) => {
        const yOffset = i === 0 ? 45 : i === 1 ? -40 : 40;
        const rotZ = i === 0 ? 1.8 : i === 1 ? -2.2 : 1.5;
        const rotY = i === 0 ? -3 : i === 1 ? 4 : -2.5;

        gsap.fromTo(
          visual,
          { y: yOffset, rotationZ: rotZ, rotationY: rotY },
          {
            y: -yOffset,
            rotationZ: -rotZ,
            rotationY: -rotY,
            ease: "none",
            scrollTrigger: {
              trigger: visual,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.2,
            },
          }
        );

        // Subtly shift the atmospheric glow layers as the user scrolls
        const glowWrap = visual.querySelector(".work-atmosphere-wrap");
        if (glowWrap) {
          gsap.fromTo(
            glowWrap,
            { y: yOffset * 0.5, scale: 0.95 },
            {
              y: -yOffset * 0.5,
              scale: 1.08,
              ease: "none",
              scrollTrigger: {
                trigger: visual,
                start: "top bottom",
                end: "bottom top",
                scrub: 1.5,
              },
            }
          );
        }
      });
    },
    { scope: sectionRef }
  );

  return (
    <div className="work-section" id="work" ref={sectionRef}>
      <div className="work-header section-container">
        <h2>
          My <span>Work</span>
        </h2>
      </div>

      <div className="work-projects">
        {projects.map((project, index) => {
          const isReversed = index % 2 !== 0;
          return (
            <div
              className={`work-project ${isReversed ? "work-project--reversed" : ""}`}
              key={index}
            >
              <div className="work-project-inner section-container">
                <div className="work-project-text">
                  <div className="work-project-number">
                    <span>0{index + 1}</span>
                  </div>
                  <h3 className="work-project-title">{project.title}</h3>
                  <p className="work-project-category">{project.category}</p>
                  <p className="work-project-desc">{project.description}</p>
                  <h4 className="work-project-stack-label">Stack & Tools</h4>
                  <div className="work-project-tags">
                    {project.tools.map((tool, i) => (
                      <span key={i} className="work-tag">
                        {tool}
                      </span>
                    ))}
                  </div>
                  <div className="work-project-links">
                    <a
                      href={project.github}
                      target="_blank"
                      rel="noreferrer"
                    >
                      VIEW SOURCE ↗
                    </a>
                  </div>
                </div>
                <div className="work-project-visual">
                  {/* Atmospheric Dimensional Glow Blobs */}
                  <div className="work-atmosphere-wrap" aria-hidden="true">
                    <div className={`work-glow-blob work-glow-purple work-glow-pos-${(index % 2) + 1}`}></div>
                    <div className={`work-glow-blob work-glow-pink work-glow-pos-${((index + 1) % 2) + 1}`}></div>
                  </div>

                  <div className={`work-visual-card work-float-${index + 1}`}>
                    <img
                      src={project.image}
                      alt={project.title}
                      loading="lazy"
                    />
                  </div>
                </div>
              </div>
              {index < projects.length - 1 && (
                <div className="work-project-divider section-container">
                  <div className="work-divider-line"></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default Work;
