import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { FaGithub, FaLinkedinIn, FaEnvelope } from "react-icons/fa6";
import { FaHtml5, FaCss3Alt, FaJs, FaReact, FaCode } from "react-icons/fa6";
import { SiVite, SiCanva } from "react-icons/si";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { me, skills, projects, experience, now } from "./data.js";
import { useSmoothAnimations } from "./animations.js";
import { motionOn } from "./motion.js";

gsap.registerPlugin(ScrollTrigger);
const Hero3D = lazy(() => import("./Hero3D.jsx"));
const filters = ["All", "Completed", "In progress", "Planned"];

const statement =
  "I am learning by building, paying attention to detail and solving problems one project at a time.";
// The names must match the ones in data.js
const skillIcons = {
  HTML: FaHtml5,
  CSS: FaCss3Alt,
  JavaScript: FaJs,
  React: FaReact,
  Vite: SiVite,
  Canva: SiCanva,
};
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


const Heading = ({ n, children }) => (
  <div className="heading reveal">
    <small>{n}</small>
    <h2>{children}</h2>
  </div>
);

export default function App() {
  useScrollAnimation();
  useSmoothAnimations();
  const [filter, setFilter] = useState("All");
  const [open, setOpen] = useState(null);
  const dialog = useRef();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("theme", theme); } catch {}
  }, [theme]);
  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));
  const [status, setStatus] = useState({ kind: "", text: "" });
  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const name = (f.get("name") || "").trim();
    const email = (f.get("email") || "").trim();
    const message = (f.get("message") || "").trim();
    const missing = [!name && "your name", !email && "your email", !message && "a message"].filter(Boolean);
    if (missing.length) {
      const list = missing.length > 1 ? `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}` : missing[0];
      setStatus({ kind: "error", text: `Please enter ${list} before sending.` });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus({ kind: "error", text: "Please enter a valid email address." });
      return;
    }
    if (!me.formKey) {
      setStatus({ kind: "error", text: "The contact form is not connected yet. Add your Web3Forms key as formKey in src/data.js." });
      return;
    }
    setStatus({ kind: "sending", text: "Sending…" });
    try {
      const res = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: me.formKey,
          subject: `New portfolio message from ${name}`,
          from_name: name,
          name,
          email,
          replyto: email,
          message,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      form.reset();
      setStatus({ kind: "ok", text: "Thanks! Your message has been sent. I'll reply soon." });
    } catch {
      setStatus({ kind: "error", text: `Something went wrong. Please try again, or email me at ${me.email}.` });
    }
  }
  useEffect(() => { ScrollTrigger.refresh(); }, [filter]);
  useEffect(() => { if (open) dialog.current.showModal(); }, [open]);
  const socials = [
    [FaGithub, "GitHub", me.github],
    [FaLinkedinIn, "LinkedIn", me.linkedin],
    [FaEnvelope, "Email", `mailto:${me.email}`],
  ];
  return (
    <>
      <div className="dot" aria-hidden="true" />
      <nav aria-label="Main">
        <a className="logo" href="#top" onClick={closeMenu}>
          {me.name.split(" ").map((w) => w[0]).join("")}
        </a>
        <div className={`links ${menuOpen ? "open" : ""}`} id="menu">
          <a href="#about" onClick={closeMenu}>About</a>
          <a href="#projects" onClick={closeMenu}>Projects</a>
          <a href="#stack" onClick={closeMenu}>Tech Stacks</a>
          <a className="hire-m" href="#contact" onClick={closeMenu}>Hire Me →</a>
        </div>
        <div className="actions">
          <button className="theme" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? "☀" : "☾"}
          </button>
          <a className="pill hire" href="#contact">Hire Me →</a>
          <button className="burger" aria-expanded={menuOpen} aria-controls="menu" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)}>
            <span /><span /><span />
          </button>
        </div>
      </nav>
      <main id="top">
        <div className="morph">
        <Suspense fallback={null}><Hero3D /></Suspense>
        <header className="hero">
          <p className="pills">
            {projects.map((p) => (
              <a className="pill" key={p.title} href="#projects">
                {p.title} →
              </a>
            ))}
          </p>
          <p><a className="pill explore" href="#projects">Explore Work ↓</a></p>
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
        <div className="morph-space" />
        </div>
        <section id="about">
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
          <div className="now">
            {now.map(([title, text]) => (
              <div className="reveal" key={title}><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
          {me.resume && (
            <a className="pill" href={me.resume} download>
              Download resume
            </a>
          )}
        </section>
        <section id="projects">
          <Heading n="01">Projects</Heading>
          <div className="filters" role="group" aria-label="Filter projects">
            {filters.map((f) => (
              <button className="pill" key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>{f}</button>
            ))}
          </div>
          <div className="grid">
            {projects.map((p, i) => (
              <article
                className="card reveal"
                key={p.title}
                hidden={filter !== "All" && p.status !== filter}
                onClick={() => setOpen(p)}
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
                  <p><button className="pill">View details</button></p>
                </div>
              </article>
            ))}
          </div>
        </section>
        <section id="stack">
          <Heading n="02">Tech Stacks</Heading>
          <ul className="tiles">
            {skills.map((s) => {
              const Icon = skillIcons[s] ?? FaCode;
              return (
                <li className="reveal" key={s}>
                  <Icon aria-hidden="true" />
                  <span>{s}</span>
                </li>
              );
            })}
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
          <form className="reveal" onSubmit={send} noValidate>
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
            <p className={`formMsg ${status.kind}`} role="status" aria-live="polite">{status.text}</p>
            <button className="send" disabled={status.kind === "sending"}>
              {status.kind === "sending" ? "Sending…" : "Send →"}
            </button>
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
      <dialog ref={dialog} onClose={() => setOpen(null)} data-lenis-prevent aria-label="Project details">
        {open && (
          <>
            <button className="pill" onClick={() => dialog.current.close()}>Close ✕</button>
            <h2>{open.title}</h2>
            {open.image && <img src={open.image} alt={`Screenshot of the ${open.title} website`} />}
            <p>{open.text}</p>
            <p><b>Built with:</b> {open.tech}<br /><b>Status:</b> {open.status}</p>
            {open.link && <a className="pill" href={open.link}>Visit project →</a>}
          </>
        )}
      </dialog>
      <footer>
        <span>
          © {new Date().getFullYear()} {me.name}
        </span>
        <span>Portfolio · Full-stack Developer</span>
      </footer>
      <a className="up" href="#top" aria-label="Back to top">
        ↑
      </a>
    </>
  );
}
