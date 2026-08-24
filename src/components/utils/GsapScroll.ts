import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

// ─────────────────────────────────────────────────────────────────────────────
// setCharTimeline
//
// Previously drove camera/character transforms via GSAP scrub.
// Those are now handled by the lerp system inside Scene.tsx's animate loop.
//
// This function now only manages HTML content animations:
//   • Landing text fade-out
//   • About text fade-in
//   • What I Do cards reveal
// ─────────────────────────────────────────────────────────────────────────────
export function setCharTimeline(
  _character: unknown,
  _camera: unknown,
  _cameraTarget?: unknown
) {
  // ── Landing text: fades out and drifts up as user scrolls away from hero ──
  gsap.timeline({
    scrollTrigger: {
      trigger: ".landing-section",
      start: "top top",
      end: "bottom top",
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
    .to(".landing-container", { opacity: 0, y: "30%", duration: 0.8 }, 0)
    .fromTo(
      ".about-me",
      { y: "-40%", opacity: 0 },
      { y: "0%", opacity: 1, duration: 0.8 },
      0
    );

  // ── About section: scrolls up and fades as WhatIDo comes in ──────────────
  gsap.timeline({
    scrollTrigger: {
      trigger: ".about-section",
      start: "center 55%",
      end: "bottom top",
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
    .to(".about-section", { y: "25%", duration: 4 }, 0)
    .to(".about-section", { opacity: 0, duration: 2 }, 2);

  // ── What I Do cards: reveal when section enters viewport ─────────────────
  if (window.innerWidth > 1024) {
    gsap.timeline({
      scrollTrigger: {
        trigger: ".whatIDO",
        start: "top 40%",
        end: "top 10%",
        scrub: true,
        invalidateOnRefresh: true,
      },
    }).fromTo(
      ".what-box-in",
      { display: "none", opacity: 0 },
      { display: "flex", opacity: 1, duration: 1 },
      0
    );
  } else {
    gsap.timeline({
      scrollTrigger: {
        trigger: ".what-box-in",
        start: "top 70%",
        end: "bottom top",
      },
    }).to(".what-box-in", { display: "flex", duration: 0.1 }, 0);
  }

  // ── Character rim: fade out when About begins transitioning ──────────────
  gsap.timeline({
    scrollTrigger: {
      trigger: ".about-section",
      start: "center 55%",
      end: "bottom top",
      scrub: true,
      invalidateOnRefresh: true,
    },
  }).fromTo(
    ".character-rim",
    { opacity: 1, scaleX: 1.4 },
    { opacity: 0, scale: 0, y: "-70%", duration: 4 },
    0.3
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// setAllTimeline — career section timeline (unchanged)
// ─────────────────────────────────────────────────────────────────────────────
export function setAllTimeline() {
  const careerTimeline = gsap.timeline({
    scrollTrigger: {
      trigger: ".career-section",
      start: "top 30%",
      end: "100% center",
      scrub: true,
      invalidateOnRefresh: true,
    },
  });
  careerTimeline
    .fromTo(
      ".career-timeline",
      { maxHeight: "10%" },
      { maxHeight: "100%", duration: 0.5 },
      0
    )
    .fromTo(
      ".career-timeline",
      { opacity: 0 },
      { opacity: 1, duration: 0.1 },
      0
    )
    .fromTo(
      ".career-info-box",
      { opacity: 0 },
      { opacity: 1, stagger: 0.1, duration: 0.5 },
      0
    )
    .fromTo(
      ".career-dot",
      { animationIterationCount: "infinite" },
      {
        animationIterationCount: "1",
        delay: 0.3,
        duration: 0.1,
      },
      0
    );

  if (window.innerWidth > 1024) {
    careerTimeline.fromTo(
      ".career-section",
      { y: 0 },
      { y: "20%", duration: 0.5, delay: 0.2 },
      0
    );
  } else {
    careerTimeline.fromTo(
      ".career-section",
      { y: 0 },
      { y: 0, duration: 0.5, delay: 0.2 },
      0
    );
  }
}
