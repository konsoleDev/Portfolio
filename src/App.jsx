import { useLayoutEffect } from "react";
import { gsap } from "gsap";
import { FaGithub, FaLinkedinIn, FaEnvelope } from "react-icons/fa6";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { me, skills, projects, experience } from "./data.js";
import { useSmoothAnimations } from "./animations.js";
import { motionOn, toggleMotion } from "./motion.js";

gsap.registerPlugin(ScrollTrigger);

const statement =
  "I am learning by building, paying attention to detail and solving problems one project at a time.";
const colors = ["#8243c6", "#72e2a8", "#e8b84a"];

// All scroll animation lives here. "scrub" ties progress to the scroll bar.
function useScrollAnimation() {
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    mm.add(motionOn ? "all" : "not all", () => {
      gsap.from(".title span", {
        y: 120,
        opacity: 0,
        stagger: 0.2,
        duration: 1,
        ease: "power4.out",
      });
      gsap.to(".title span:first-child", {
        xPercent: -15,
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
      gsap.to(".title span:last-child", {
        xPercent: 12,
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
      gsap.from(".banner", {
        scale: 0.8,
        scrollTrigger: {
          trigger: ".banner",
          start: "top bottom",
          end: "top 20%",
          scrub: true,
        },
      });
      // Statement lights up letter by letter
      gsap.fromTo(
        ".statement i",
        { opacity: 0.2 },
        {
          opacity: 1,
          stagger: 0.1,
          ease: "none",
          scrollTrigger: {
            trigger: ".statement",
            start: "top 85%",
            end: "bottom 55%",
            scrub: true,
          },
        },
      );
      gsap.utils
        .toArray(".reveal")
        .forEach((el) =>
          gsap.from(el, {
            y: 90,
            opacity: 0,
            duration: 0.8,
            ease: "power3.out",
            scrollTrigger: { trigger: el, start: "top 90%" },
          }),
        );
    });
    // Red dot that follows a mouse
    const move = (e) => {
      document.documentElement.classList.add("dot-on"); // hide the arrow only once the dot works
      gsap.to(".dot", {
        x: e.clientX,
        y: e.clientY,
        opacity: 1,
        duration: 0.3,
      });
    };
    if (matchMedia("(pointer: fine)").matches)
      addEventListener("pointermove", move);
    return () => {
      mm.revert();
      removeEventListener("pointermove", move);
    };
  }, []);
}

function send(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  location.href = `mailto:${me.email}?subject=${encodeURIComponent("Hello from " + f.get("name"))}&body=${encodeURIComponent(f.get("message") + "\n\nReply to: " + f.get("email"))}`;
}

const Heading = ({ n, children }) => (
  <div className="heading reveal">
    <small>{n}</small>
    <h2>{children}</h2>
  </div>
);

export default function App() {
  useScrollAnimation();
  useSmoothAnimations();
  const socials = [
    [FaGithub, "GitHub", me.github],
    [FaLinkedinIn, "LinkedIn", me.linkedin],
    [FaEnvelope, "Email", `mailto:${me.email}`],
  ];
  return (
    <>
      <div className="dot" aria-hidden="true" />
      <nav aria-label="Main">
        <a className="logo" href="#top">
          {me.name
            .split(" ")
            .map((w) => w[0])
            .join("")}
        </a>
        <div>
          <a href="#about">About</a>
          <a href="#projects">Projects</a>
          <a href="#stack">Tech Stacks</a>
        </div>
        <button className="pill motion" onClick={toggleMotion}>
          Motion: {motionOn ? "on" : "off"}
        </button>
        <a className="pill" href="#contact">
          Hire Me →
        </a>
      </nav>
      <main id="top">
        <header className="hero">
          <p className="pills">
            {projects.map((p) => (
              <a className="pill" key={p.title} href="#projects">
                {p.title} →
              </a>
            ))}
          </p>
          <ul className="socials">
            {socials
              .filter((s) => s[2])
              .map(([Icon, label, url]) => (
                <li key={label}>
                  <a href={url} aria-label={label}>
                    <Icon aria-hidden="true" />
                  </a>
                </li>
              ))}
          </ul>
          <h1 className="title">
            <span>{me.role[0]}</span>
            <span>| {me.role[1]}</span>
          </h1>
        </header>
        <section id="about">
          <div className="banner">
            <img
              src={me.photo}
              alt=""
              onError={(e) => {
                e.currentTarget.hidden = true;
              }}
            />
          </div>
          <p className="statement" aria-label={statement}>
            {statement.split(" ").map((word, w) => (
              <span aria-hidden="true" key={w}>
                <span className="word">
                  {[...word].map((c, i) => (
                    <i key={i}>{c}</i>
                  ))}
                </span>{" "}
              </span>
            ))}
          </p>
          <p>{me.bio}</p>
          {me.resume && (
            <a className="pill" href={me.resume} download>
              Download resume
            </a>
          )}
        </section>
        <section id="projects">
          <Heading n="01">Projects</Heading>
          <div className="grid">
            {projects.map((p, i) => (
              <article
                className="card reveal"
                key={p.title}
                style={{ background: colors[i % colors.length] }}
              >
                {p.image ? (
                  <img src={p.image} alt={`Screenshot of the ${p.title} website`} />
                ) : (
                  <b aria-hidden="true">{p.title}</b>
                )}
                <div>
                  <h3>{p.link ? <a href={p.link}>{p.title}</a> : p.title}</h3>
                  <p>{p.text}</p>
                  <small>
                    {p.tech} · {p.status}
                  </small>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section id="stack">
          <Heading n="02">Tech Stacks</Heading>
          <ul className="tiles">
            {skills.map((s) => (
              <li className="reveal" key={s}>
                {s}
              </li>
            ))}
          </ul>
        </section>
        <section id="experience">
          <Heading n="03">Experience</Heading>
          <ol>
            {experience.map((x) => (
              <li className="reveal" key={x.title}>
                <time>{x.when}</time>
                <h3>{x.title}</h3>
                <p>{x.text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section id="contact">
          <form className="reveal" onSubmit={send}>
            <h2>Need a developer for your next project?</h2>
            <label>
              Your name *
              <input name="name" placeholder="Enter your name" required />
            </label>
            <label>
              Your email *
              <input
                name="email"
                type="email"
                placeholder="Enter your email"
                required
              />
            </label>
            <label>
              Message *
              <textarea
                name="message"
                rows="4"
                placeholder="Enter your message"
                required
              />
            </label>
            <button className="send">Send →</button>
          </form>
          <div className="talk reveal">
            <h2>Let’s talk</h2>
            <p className="outline">© {me.name}</p>
            <p>
              Have a project or an internship in mind? I’d love to hear about
              it.
            </p>
            {me.phone && (
              <p>
                Or call me
                <br />
                <a className="phone" href={`tel:${me.phone}`}>
                  {me.phone}
                </a>
              </p>
            )}
          </div>
        </section>
      </main>
      <footer>
        <span>
          © {new Date().getFullYear()} {me.name}
        </span>
        <span>Portfolio · Developer</span>
      </footer>
      <a className="up" href="#top" aria-label="Back to top">
        ↑
      </a>
    </>
  );
}
