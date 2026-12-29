import { useEffect } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "./animations.css";
import { motionOn } from "./motion.js";

gsap.registerPlugin(ScrollTrigger);

export function useSmoothAnimations() {
  useEffect(() => {
    const mm = gsap.matchMedia();

    // Highlight the tab for the section on screen
    mm.add("all", () => {
      gsap.utils.toArray("nav div a").forEach((link) => {
        ScrollTrigger.create({
          trigger: link.getAttribute("href"),
          start: "top 50%",
          end: "bottom 50%",
          toggleClass: { targets: link, className: "active" },
        });
      });
    });

    mm.add(motionOn ? "all" : "not all", () => {
      // GSAP handles click scrolling, so switch off the CSS version
      document.documentElement.style.scrollBehavior = "auto";

      // Lenis eases mouse-wheel scrolling and stays in step with GSAP
      const lenis = new Lenis();
      lenis.on("scroll", ScrollTrigger.update);
      const raf = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);

      const onClick = (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (!link) return;
        const id = link.getAttribute("href");
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        history.pushState(null, "", id);
        lenis.scrollTo(target, {
          duration: 1.2,
          offset: -document.querySelector("nav").offsetHeight,
          onComplete: () => {
            target.setAttribute("tabindex", "-1"); // keep keyboard users in place
            target.focus({ preventScroll: true });
          },
        });
      };
      document.addEventListener("click", onClick);

      // Big headings slide in as you scroll
      gsap.utils
        .toArray(".heading h2")
        .forEach((h) =>
          gsap.from(h, {
            x: -120,
            ease: "none",
            scrollTrigger: {
              trigger: h,
              start: "top bottom",
              end: "top 55%",
              scrub: 1,
            },
          }),
        );

      // Project names drift inside their cards
      gsap.utils
        .toArray(".card > b")
        .forEach((b) =>
          gsap.fromTo(
            b,
            { y: -40 },
            {
              y: 40,
              ease: "none",
              scrollTrigger: { trigger: b.parentElement, scrub: 1 },
            },
          ),
        );

      // Progress line at the top of the screen
      gsap.to("nav", {
        "--progress": 1,
        ease: "none",
        scrollTrigger: { start: 0, end: "max", scrub: 0.3 },
      });

      return () => {
        document.removeEventListener("click", onClick);
        gsap.ticker.remove(raf);
        lenis.destroy();
        document.documentElement.style.scrollBehavior = "";
      };
    });

    return () => mm.revert();
  }, []);
}
