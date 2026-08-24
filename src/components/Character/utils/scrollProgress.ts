import { smoother } from "../../Navbar";

/**
 * Current smoothed scroll position, in ScrollSmoother's coordinate space.
 * Falls back to window.scrollY before the smoother has initialized.
 */
export function getScrollTop(): number {
    if (smoother && typeof smoother.scrollTop === "function") {
        return smoother.scrollTop();
    }
    return window.scrollY || window.pageYOffset || 0;
}

export interface SectionBoundaries {
    aboutStart: number;
    whatIdoStart: number;
    careerStart: number;
}

function measureOffset(selector: string): number {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return 0;
    if (smoother && typeof smoother.offset === "function") {
        try {
            return smoother.offset(el, "top top");
        } catch {
            // fall through to DOM fallback
        }
    }
    return el.offsetTop;
}

/** Measures real section start positions from the live DOM (not assumed 100vh). */
export function measureSectionBoundaries(): SectionBoundaries {
    return {
        aboutStart: measureOffset(".about-section"),
        whatIdoStart: measureOffset(".whatIDO"),
        careerStart: measureOffset(".career-section"),
    };
}