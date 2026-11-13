import Brand from "./Brand.jsx";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-art" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className="container footer-top">
        <Brand footer />
        <nav aria-label="Footer navigation">
          <a href="#/">Home</a>
          <a href="#/tournaments">Tournaments</a>
          <a href="#/news">News</a>
        </nav>
      </div>
      <div className="container footer-bottom">
        <span>Barangay Manga · Matanao, Davao del Sur</span>
        <button
          className="back-to-top"
          onClick={() => {
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
                .matches
                ? "instant"
                : "smooth",
            });
            document
              .querySelector("header .brand")
              ?.focus({ preventScroll: true });
          }}
        >
          Back to top
        </button>
      </div>
    </footer>
  );
}
