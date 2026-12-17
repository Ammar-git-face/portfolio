"use client";

import Image from "next/image";
import type { ImageProps } from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import hackJosImage from "../images/hackjos.jpg.jpeg";

type Message = {
  id: number;
  role: "ai" | "user" | "thinking";
  text?: string;
};

type SpeechResult = {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
};

type SpeechRecognitionEventLike = {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechResult>;
};

type SpeechRecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type RecordEntry = {
  title: string;
  category: "Competition" | "Developer Competition" | "Hackathon" | "Technology Event" | "Professional Experience" | "Education";
  achievement?: "1st Place" | "2nd Place" | "Participant";
  dateLabel: string;
  detail?: string;
  role?: string;
  imageLabel: string;
  image?: {
    src: ImageProps["src"];
    alt: string;
  };
};

const recordEntries: RecordEntry[] = [
  {
    title: "Pitch It — Gombe",
    category: "Competition",
    achievement: "1st Place",
    dateLabel: "2022",
    imageLabel: "-",
  },
  {
    title: "Jos Dev 1.0",
    category: "Developer Competition",
    achievement: "2nd Place",
    dateLabel: "2022",
    imageLabel: "-",
  },
  {
    title: "HackJos",
    category: "Hackathon",
    achievement: "Participant",
    dateLabel: "2025",
    detail: "Participated in HackJos, where I worked on SabiBoss, a solution focused on helping small businesses manage their operations.",
    imageLabel: "Add event photo",
    image: {
      src: hackJosImage,
      alt: "A presenter speaking at the HackJos event.",
    },
  },
  {
    title: "Tech Ignite",
    category: "Technology Event",
    achievement: "Participant",
    dateLabel: "2024",
    imageLabel: "Add event photo",
  },
  {
    title: "GITEX",
    category: "Technology Event",
    achievement: "Participant",
    dateLabel: "2025",
    imageLabel: "Add event photo",
    image: {
      src: "/images/gitex.jpg",
      alt: "A group of attendees outside a modern event venue.",
    },
  },
  {
    title: "Mainstream Excellent Hub",
    category: "Professional Experience",
    role: "Tutor",
    dateLabel: "2022-till date",
    detail: "Teaching JavaScript and Next.js.",
    imageLabel: "-",
  },
  {
    title: "Gombe State University",
    category: "Education",
    role: "Computer Science",
    dateLabel: "2022-2026",
    imageLabel: "-",
  },
];

export default function Home() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);
  const assistantButtonRef = useRef<HTMLButtonElement>(null);
  const closeAssistantRef = useRef<HTMLButtonElement>(null);
  const assistantWasOpenRef = useRef(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [status, setStatus] = useState("Ready");
  const [transcript, setTranscript] = useState("Tap the mic and speak…");
  const [messages, setMessages] = useState<Message[]>([]);
  const [toastVisible, setToastVisible] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        });
      },
      { threshold: 0.12 },
    );
    document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let mx = 0;
    let my = 0;
    let rx = 0;
    let ry = 0;
    let frame = 0;

    const handleMouseMove = (event: MouseEvent) => {
      mx = event.clientX;
      my = event.clientY;
      if (cursorRef.current) {
        cursorRef.current.style.left = `${mx}px`;
        cursorRef.current.style.top = `${my}px`;
      }
      if (prefersReducedMotion && ringRef.current) {
        ringRef.current.style.left = `${mx}px`;
        ringRef.current.style.top = `${my}px`;
      }
    };

    const trackRing = () => {
      rx += (mx - rx) * 0.13;
      ry += (my - ry) * 0.13;
      if (ringRef.current) {
        ringRef.current.style.left = `${rx}px`;
        ringRef.current.style.top = `${ry}px`;
      }
      frame = requestAnimationFrame(trackRing);
    };

    document.addEventListener("mousemove", handleMouseMove);
    if (!prefersReducedMotion) frame = requestAnimationFrame(trackRing);
    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    if (panelOpen) {
      closeAssistantRef.current?.focus();
    } else if (assistantWasOpenRef.current) {
      assistantButtonRef.current?.focus();
    }
    assistantWasOpenRef.current = panelOpen;
  }, [panelOpen]);

  const speak = useCallback((text: string) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const voice =
      voices.find((item) => item.lang.startsWith("en") && item.name.includes("Google")) ||
      voices.find((item) => item.lang.startsWith("en")) ||
      voices[0];
    if (voice) utterance.voice = voice;
    utterance.onstart = () => {
      setSpeaking(true);
      setStatus("Speaking…");
    };
    utterance.onend = () => {
      setSpeaking(false);
      setStatus("Ready");
    };
    window.speechSynthesis.speak(utterance);
  }, []);

  const openWhatsApp = useCallback((userMessage: string) => {
    const text = encodeURIComponent(
      `Hi Amar Hussaini! I was just on your portfolio and I'd love to connect.\n\n"${userMessage}"`,
    );
    setToastVisible(true);
    window.setTimeout(() => setToastVisible(false), 4000);
    window.setTimeout(
      () =>
        window.open(
          `https://wa.me/2348137477803?text=${text}`,
          "_blank",
          "noopener,noreferrer",
        ),
      700,
    );
  }, []);

  const handleInput = useCallback(async (text: string) => {
    if (!text) return;
    setTranscript("…");
    setMessages((current) => [
      ...current,
      { id: Date.now(), role: "user", text },
    ]);

    const contactTerms = [
      "talk to you", "reach you", "contact you", "get in touch", "hire you",
      "work with you", "your services", "send a message", "message you",
      "reach out", "connect with you", "talk with you", "call you", "email you",
      "whatsapp", "collaborate", "your number", "schedule a call",
    ];
    if (contactTerms.some((term) => text.toLowerCase().includes(term))) {
      const reply =
        "Perfect! I'm opening WhatsApp right now so you can message Amar Hussaini directly.";
      setMessages((current) => [
        ...current,
        { id: Date.now() + 1, role: "thinking" },
      ]);
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      setMessages((current) =>
        current.filter((message) => message.role !== "thinking").concat({
          id: Date.now() + 2,
          role: "ai",
          text: reply,
        }),
      );
      speak(reply);
      openWhatsApp(text);
      return;
    }

    const thinkingId = Date.now() + 3;
    setMessages((current) => [
      ...current,
      { id: thinkingId, role: "thinking" },
    ]);
    setStatus("Thinking…");

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "The AI service could not respond.");

      const reply = data.reply || "Got an unexpected response — please try again.";
      setMessages((current) =>
        current.filter((message) => message.id !== thinkingId).concat({
          id: Date.now() + 4,
          role: "ai",
          text: reply,
        }),
      );
      speak(reply);
      setStatus("Ready");
    } catch (error) {
      const reply =
        error instanceof Error
          ? error.message
          : "Network error — check your internet connection and try again.";
      setMessages((current) =>
        current.filter((message) => message.id !== thinkingId).concat({
          id: Date.now() + 5,
          role: "ai",
          text: reply,
        }),
      );
      setStatus("Error");
    }
  }, [openWhatsApp, speak]);

  useEffect(() => {
    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Constructor =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Constructor) return;

    const recognition = new Constructor();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";
    recognition.onstart = () => {
      setListening(true);
      setStatus("Listening…");
    };
    recognition.onend = () => {
      setListening(false);
      setStatus("Ready");
    };
    recognition.onerror = () => {
      setListening(false);
      setStatus("Mic error");
    };
    recognition.onresult = (event) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcriptPart = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += transcriptPart;
        else interim += transcriptPart;
      }
      setTranscript(interim || final || "…");
      if (final) void handleInput(final.trim());
    };
    recognitionRef.current = recognition;

    return () => {
      recognition.onstart = null;
      recognition.onend = null;
      recognition.onerror = null;
      recognition.onresult = null;
      try {
        recognition.stop();
      } catch {
        // Recognition may not be actively listening during cleanup.
      }
      if (recognitionRef.current === recognition) recognitionRef.current = null;
    };
  }, [handleInput]);

  const startListening = () => {
    if (!recognitionRef.current) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
    }
    try {
      recognitionRef.current.start();
    } catch {
      // The browser may already be listening.
    }
  };

  const stopListening = () => {
    if (recognitionRef.current && listening) recognitionRef.current.stop();
  };

  const openPanel = () => {
    setPanelOpen(true);
    if (messages.length === 0) {
      const welcome =
        "Hi! I'm Amar Hussaini's AI assistant. Ask me anything, or say \"I'd like to get in touch\" to connect on WhatsApp instantly.";
      setMessages([{ id: Date.now(), role: "ai", text: welcome }]);
      speak(welcome);
    }
  };

  return (
    <>
      <div ref={cursorRef} className="cursor" />
      <div ref={ringRef} className="cursor-ring" />

      <nav className="site-nav" aria-label="Primary navigation">
        <a className="nav-logo" href="#" aria-label="Go to homepage">AH</a>
        <ul className="nav-links">
          <li><a href="#about">About</a></li>
          <li><a href="#work">Work</a></li>
          <li><a href="#record">The Record</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>
        <button
          className="nav-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
        </button>
        <div id="mobile-navigation" className={`nav-mobile${menuOpen ? " open" : ""}`}>
          <a href="#about" onClick={() => setMenuOpen(false)}>About</a>
          <a href="#work" onClick={() => setMenuOpen(false)}>Work</a>
          <a href="#record" onClick={() => setMenuOpen(false)}>The Record</a>
          <a href="#contact" onClick={() => setMenuOpen(false)}>Contact</a>
        </div>
      </nav>

      <main>
      <section className="hero">
        <div className="hero-grid" />
        <div className="glow-orb g1" />
        <div className="glow-orb g2" />
        <div className="hero-content">
          <h1 className="hero-name">AMAR<br />HUSSAINI</h1>
          <p className="hero-sub">React &amp; Full-Stack Developer</p>
          <p className="hero-desc">I build modern web applications using React, Next.js and TypeScript, with backend experience in NestJS and PHP. I enjoy turning ideas into practical, reliable software.</p>
          <div className="hero-btns">
            <a href="#work" className="btn-p">View Work →</a>
            <a href="#contact" className="btn-g">Contact Me</a>
          </div>
        </div>
      </section>

      <section id="about">
        <div className="wrap">
          <div className="divider" style={{ marginBottom: "4rem" }} />
          <div className="sec-lbl reveal">About</div>
          <h2 className="sec-title reveal">Who I Am</h2>
          <div className="about-grid">
            <div className="portrait reveal">
              <Image
                className="portrait-photo"
                src="/images/8CE16B60-D54B-41B1-9717-9A3E653C73C3.jpeg"
                alt="Amar Hussaini"
                fill
                sizes="(max-width: 860px) calc(100vw - 3rem), 340px"
              />
              <div className="portrait-overlay" />
              <div className="port-scan" />
              <div className="corner tl" /><div className="corner tr" />
              <div className="corner bl" /><div className="corner br" />
              <div className="port-name"><span>Portfolio</span>Amar Hussaini</div>
            </div>
            <div className="about-body reveal">
              <p>I&apos;m a software developer passionate about building useful digital products and solving real-world problems through technology. My work focuses on React and Next.js, alongside backend development with NestJS, PHP and databases.</p>
              <p>Beyond building software, I also teach JavaScript and Next.js, helping others develop practical programming skills. I&apos;m continuously exploring new technologies and working on projects that address real challenges.</p>
              <div className="skills">
                {[
                  ["Frontend", ["React", "Next.js", "JavaScript", "TypeScript"]],
                  ["Backend", ["NestJS", "Node.js", "PHP", "REST APIs"]],
                  ["Databases", ["MySQL", "MongoDB"]],
                  ["Backend services", ["Supabase", "Firebase"]],
                ].map(([category, skills]) => (
                  <div className="skill-category" key={category as string}>
                    <div className="skill-category-title">{category}</div>
                    {(skills as string[]).map((skill) => (
                      <div className="sk" key={skill}>{skill}</div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="work" className="work-bg">
        <div className="wrap">
          <div className="sec-lbl reveal">Selected Work</div>
          <h2 className="sec-title reveal">Projects</h2>
          <div className="pgrid reveal">
            <div className="pc">
              <div className="p-year">Full-Stack MSME Platform</div>
              <h3 className="p-name">SabiBoss</h3>
              <p className="p-desc">A business-management platform that helps small businesses track sales, expenses, inventory and customer records from one place.</p>
              <div className="p-stack">
                {["React", "TypeScript", "Vite", "Tailwind CSS", "Supabase", "TanStack Query"].map((tag) => (
                  <span className="stag" key={tag}>{tag}</span>
                ))}
              </div>
              <div className="p-links">
                <a href="https://sabiboss.vercel.app" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>
                <a href="https://github.com/Ammar-git-face/sabiboss" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              </div>
            </div>
            <div className="pc">
              <div className="p-year">Backend API</div>
              <h3 className="p-name">OctaLearn</h3>
              <p className="p-desc">A learning-platform API that provides authentication, course access, resources, messaging and AI-question endpoints.</p>
              <div className="p-stack">
                {["Node.js", "Express", "MongoDB", "Mongoose", "JWT", "Socket.IO"].map((tag) => (
                  <span className="stag" key={tag}>{tag}</span>
                ))}
              </div>
              <div className="p-links">
                <a href="https://octalearn-tau.vercel.app" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>
                <a href="https://github.com/Ammar-git-face/octaLearnApi" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              </div>
            </div>
            <div className="pc">
              <div className="p-year">Full-Stack Developer</div>
              <h3 className="p-name">Edvance</h3>
              <p className="p-desc">A school-management system connecting administrators, teachers and parents through attendance, results, fees and communication workflows.</p>
              <div className="p-stack">
                {["Next.js", "React", "TypeScript", "Tailwind CSS", "Node.js", "MongoDB"].map((tag) => (
                  <span className="stag" key={tag}>{tag}</span>
                ))}
              </div>
              <div className="p-links">
                <a href="https://edvance-plum.vercel.app" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>
                <a href="https://github.com/Ammar-git-face/SchoolManagment" target="_blank" rel="noopener noreferrer">Frontend ↗</a>
                <a href="https://github.com/Ammar-git-face/schoolmanagmentApi" target="_blank" rel="noopener noreferrer">Backend ↗</a>
              </div>
            </div>
            <div className="pc">
              <div className="p-year">Full-Stack Smart Meter Prototype</div>
              <h3 className="p-name">eMeterPay</h3>
              <div className="meter-preview" aria-label="Prototype meter dashboard preview">
                <div className="meter-preview-head">
                  <span>Meter Overview</span>
                  <span className="meter-preview-status">Prototype</span>
                </div>
                <div className="meter-preview-body">
                  <div className="meter-balance">
                    <span>Remaining units</span>
                    <strong>-- kWh</strong>
                  </div>
                  <div className="meter-bars" aria-hidden="true">
                    <span /><span /><span /><span /><span />
                  </div>
                </div>
              </div>
              <p className="p-desc">A prototype combining customer account management, electricity top-ups, transaction history and consumption monitoring for smart-meter use cases.</p>
              <div className="p-stack">
                {["React 19", "TypeScript", "TanStack Start", "Node.js", "Express", "MongoDB", "Flutterwave"].map((tag) => (
                  <span className="stag" key={tag}>{tag}</span>
                ))}
              </div>
              <div className="p-links">
              <a href="https://smart-meter-pay.vercel.app" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>
                <a href="https://github.com/Ammar-git-face/smart-meter-pay" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="record" className="record-section">
        <div className="wrap">
          <div className="divider" style={{ marginBottom: "4rem" }} />
          <div className="sec-lbl reveal">Chronological Track Record</div>
          <h2 className="sec-title reveal">The Record</h2>
          <div className="record-timeline">
            {recordEntries.map((entry, index) => (
              <RecordEntryCard entry={entry} index={index} key={entry.title} />
            ))}
          </div>
        </div>
      </section>

      <section id="contact">
        <div className="wrap">
          <div className="contact-inner reveal">
            <div className="sec-lbl">Contact</div>
            <h2 className="sec-title">Let&apos;s Build<br />Something Together</h2>
            <p>I&apos;m open to software development roles, collaborations and interesting projects.</p>
            <div className="contact-actions">
              <a href="mailto:amarhussaini72@gmail.com" className="contact-email">
                <span>Send me an email</span>
                <strong>amarhussaini72@gmail.com</strong>
              </a>
              <a
                href="https://github.com/Ammar-git-face"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-github"
              >
                View GitHub <span aria-hidden="true">↗</span>
              </a>
            </div>
          </div>
        </div>
      </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <a href="#" className="footer-name">Amar Hussaini</a>
            <span>React &amp; Full-Stack Developer</span>
            <p>Building modern web applications and full-stack solutions with React, Next.js, TypeScript and backend technologies.</p>
          </div>
          <nav className="footer-nav" aria-label="Footer navigation">
            <span>Explore</span>
            <a href="#about">About</a>
            <a href="#work">Projects</a>
            <a href="#record">The Record</a>
            <a href="#contact">Contact</a>
          </nav>
          <div className="footer-links">
            <span>Connect</span>
            <a href="mailto:amarhussaini72@gmail.com">Email</a>
            <a href="https://github.com/Ammar-git-face" target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
          <div className="footer-bottom">
            <span>© 2026 Amar Hussaini</span>
            <span>Jos, Plateau, Nigeria</span>
          </div>
        </div>
      </footer>

      <div id="ai-orb">
        <div
          id="ai-panel"
          className={panelOpen ? "open" : ""}
          role="dialog"
          aria-labelledby="ai-panel-title"
          aria-hidden={!panelOpen}
        >
          <div className="p-hdr">
            <div className="p-dot" />
            <span className="p-title" id="ai-panel-title">AI Assistant</span>
            <span className="p-stat" aria-live="polite" aria-atomic="true">{status}</span>
            <button
              id="btn-x"
              ref={closeAssistantRef}
              type="button"
              aria-label="Close AI assistant"
              onClick={(event) => {
                event.stopPropagation();
                stopListening();
                window.speechSynthesis?.cancel();
                setPanelOpen(false);
              }}
            >
              ×
            </button>
          </div>
          <div ref={chatRef} id="chat-log" role="log" aria-label="AI conversation">
            {messages.map((message) => (
              message.role === "thinking" ? (
                <div className="msg thinking" key={message.id}>
                  <div className="dots"><div className="dot" /><div className="dot" /><div className="dot" /></div>
                </div>
              ) : (
                <div className={`msg ${message.role}`} key={message.id}>{message.text}</div>
              )
            ))}
          </div>
          <div className="v-bar">
            <span id="trans">{transcript}</span>
            <div className={`waves${listening ? " active" : ""}`}>
              {[0, 1, 2, 3, 4].map((dot) => <div className="wb" key={dot} />)}
            </div>
          </div>
        </div>
        <button
          id="orb"
          ref={assistantButtonRef}
          type="button"
          aria-label={
            !panelOpen
              ? "Open AI assistant"
              : listening
                ? "Stop listening"
                : "Start listening"
          }
          aria-expanded={panelOpen}
          aria-controls="ai-panel"
          className={`${listening ? "listening" : ""}${speaking ? " speaking" : ""}`}
          onClick={() => {
            if (!panelOpen) {
              openPanel();
              window.setTimeout(startListening, 500);
            } else if (listening) {
              stopListening();
            } else {
              startListening();
            }
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" />
          </svg>
        </button>
      </div>

      <div id="wa-toast" className={toastVisible ? "show" : ""}>
        <span>📲</span>
        <span>Opening WhatsApp…</span>
      </div>
    </>
  );
}
function RecordEntryCard({
  entry,
  index,
}: {
  entry: RecordEntry;
  index: number;
}) {
  const achievementClass =
    entry.achievement === "1st Place"
      ? " record-badge-first"
      : entry.achievement === "2nd Place"
        ? " record-badge-second"
        : entry.achievement
          ? " record-badge-participant"
          : "";

  return (
    <article className="record-entry reveal" style={{ transitionDelay: `${Math.min(index * 0.08, 0.32)}s` }}>
      <div className="record-marker" aria-hidden="true">
        <span />
      </div>
      <div className="record-card">
        <div className="record-card-main">
          <div className="record-meta">
            <span className="record-category">{entry.category}</span>
            <span className="record-date">{entry.dateLabel}</span>
          </div>
          <h3 className="record-title">{entry.title}</h3>
          {entry.role && <p className="record-role">{entry.role}</p>}
          {entry.detail && <p className="record-detail">{entry.detail}</p>}
          {entry.achievement && (
            <span className={`record-badge${achievementClass}`}>
              {entry.achievement}
            </span>
          )}
        </div>
          <div className={`record-placeholder${entry.image ? " has-image" : ""}`}>
            {entry.image ? (
              <Image
                className="record-image"
                src={entry.image.src}
                alt={entry.image.alt}
                fill
                sizes="(max-width: 860px) calc(100vw - 3rem), 210px"
              />
            ) : (
              <>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="4" width="18" height="16" rx="2" />
                  <circle cx="8.5" cy="9" r="1.5" />
                  <path d="M21 15l-5-5L5 20" />
                </svg>
                <span>{entry.imageLabel}</span>
              </>
            )}
        </div>
      </div>
    </article>
  );
}
