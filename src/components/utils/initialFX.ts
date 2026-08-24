import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import gsap from "gsap";
import { smoother } from "../Navbar";

gsap.registerPlugin(SplitText, ScrollTrigger);

export function initialFX() {
  document.body.style.overflowY = "auto";
  if (smoother) {
    smoother.paused(false);
  }
  setTimeout(() => {
    ScrollTrigger.refresh();
  }, 100);

  const mainElem = document.querySelector(".container-main") || document.querySelector("main");
  if (mainElem) {
    mainElem.classList.add("main-active");
  }
  gsap.to("body", {
    backgroundColor: "#0b080c",
    duration: 0.5,
    delay: 1,
  });

  var landingText = new SplitText(
    [".landing-info h3", ".landing-intro h2", ".landing-intro h1"],
    {
      type: "chars,lines",
      linesClass: "split-line",
    }
  );
  if (landingText.chars) {
    gsap.fromTo(
      landingText.chars,
      { opacity: 0, y: 80, filter: "blur(5px)" },
      {
        opacity: 1,
        duration: 1.2,
        filter: "blur(0px)",
        ease: "power3.inOut",
        y: 0,
        stagger: 0.025,
        delay: 0.3,
      }
    );
  }

  let TextProps = { type: "chars,lines", linesClass: "split-h2" };

  var line1_w1 = new SplitText(".landing-h2-1", TextProps);
  var line1_w2 = new SplitText(".landing-h2-2", TextProps);
  var line1_w3 = new SplitText(".landing-h2-3", TextProps);

  const rowTimeline = gsap.timeline({ delay: 0.3 });

  if (line1_w1.chars) {
    rowTimeline.fromTo(
      line1_w1.chars,
      { opacity: 0, y: 60, filter: "blur(5px)" },
      {
        opacity: 1,
        duration: 1.0,
        filter: "blur(0px)",
        ease: "power3.out",
        y: 0,
        stagger: 0.025,
      },
      0
    );
  }

  if (line1_w2.chars) {
    rowTimeline.fromTo(
      line1_w2.chars,
      { opacity: 0, y: 60, filter: "blur(5px)" },
      {
        opacity: 1,
        duration: 1.0,
        filter: "blur(0px)",
        ease: "power3.out",
        y: 0,
        stagger: 0.025,
      },
      0.25
    );
  }

  if (line1_w3.chars) {
    rowTimeline.fromTo(
      line1_w3.chars,
      { opacity: 0, y: 60, filter: "blur(5px)" },
      {
        opacity: 1,
        duration: 1.0,
        filter: "blur(0px)",
        ease: "power3.out",
        y: 0,
        stagger: 0.025,
      },
      0.5
    );
  }

  gsap.fromTo(
    ".landing-info-h2",
    { opacity: 0, y: 30 },
    {
      opacity: 1,
      duration: 1.2,
      ease: "power1.inOut",
      y: 0,
      delay: 0.2,
    }
  );
  gsap.fromTo(
    [".header", ".icons-section", ".nav-fade"],
    { opacity: 0 },
    {
      opacity: 1,
      duration: 1.2,
      ease: "power1.inOut",
      delay: 0.1,
    }
  );

  const pulseTimeline = gsap.timeline({
    repeat: -1,
    repeatDelay: 1.5,
    delay: 1.8,
  });

  pulseTimeline
    .to(
      ".landing-h2-1",
      {
        y: -6,
        opacity: 0.75,
        duration: 0.8,
        ease: "sine.inOut",
        yoyo: true,
        repeat: 1,
      },
      0
    )
    .to(
      ".landing-h2-2",
      {
        y: -6,
        opacity: 0.75,
        duration: 0.8,
        ease: "sine.inOut",
        yoyo: true,
        repeat: 1,
      },
      0.6
    )
    .to(
      ".landing-h2-3",
      {
        y: -6,
        opacity: 0.75,
        duration: 0.8,
        ease: "sine.inOut",
        yoyo: true,
        repeat: 1,
      },
      1.2
    );
}
