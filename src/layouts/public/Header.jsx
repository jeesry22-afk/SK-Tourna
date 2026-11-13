import { useEffect, useRef, useState } from "react";
import Brand from "./Brand.jsx";

export default function Header({ route }) {
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(
    () => window.matchMedia("(max-width: 699px)").matches,
  );
  const toggle = useRef(null);
  const header = useRef(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 699px)");
    const resize = () => {
      setMobile(media.matches);
      setOpen(false);
    };
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);
  useEffect(() => {
    setOpen(false);
  }, [route]);
  useEffect(() => {
    const esc = (e) => {
      if (e.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open]);
  useEffect(() => {
    const dismiss = (event) => {
      if (open && !header.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main")?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="header" ref={header}>
        <div className="container header-inner">
          <Brand />
          <button
            ref={toggle}
            className="menu-toggle"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen(!open)}
          >
            <span />
            <span />
            <span />
          </button>
          <nav
            id="main-nav"
            aria-label="Main navigation"
            aria-hidden={mobile && !open ? true : undefined}
            inert={mobile && !open ? true : undefined}
            className={`main-nav ${open ? "is-open" : ""}`}
          >
            {[
              ["Home", "#/"],
              ["Tournaments", "#/tournaments"],
              ["News", "#/news"],
            ].map(([name, href]) => (
              <a
                key={name}
                href={href}
                onClick={() => {
                  setOpen(false);
                  if (mobile) toggle.current?.focus();
                }}
                aria-current={
                  (
                    href === "#/"
                      ? route === "/"
                      : route.startsWith(href.slice(1))
                  )
                    ? "page"
                    : undefined
                }
              >
                {name}
              </a>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}
