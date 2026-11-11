import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import logo from "../assets/sk-logo.png";
import {
  categories,
  seasonsFor,
  teams,
  teamById,
  matchesFor,
  standings,
  news,
} from "./data.js";
import "./styles.css";
import IntroductionArt from "./IntroductionArt.jsx";
import Lineups from "./Lineups.jsx";
import Registration from "./Registration.jsx";
import { seasonStatus } from "./season-status.js";
import { registrationFor } from "./registration.js";
import Highlights from "./Highlights.jsx";
import useScrollReveal from "./useScrollReveal.js";

const Arrow = ({ diagonal = false }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d={diagonal ? "M6 18 18 6M6 6h12v12" : "M4 12h15m-6-6 6 6-6 6"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
const Trophy = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v3a4 4 0 0 0 5 4m9-7h4v3a4 4 0 0 1-5 4m-4 2v5m-4 2h8"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
  </svg>
);
const pathFor = (category, year) =>
  `#/tournaments/${category.id}${year ? `/${year}` : ""}`;
const dateText = (value) =>
  new Date(`${value}T12:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });

function Brand({ footer = false }) {
  return (
    <a
      href="#/"
      className={`brand ${footer ? "footer-brand" : ""}`}
      aria-label="SK Manga home"
    >
      <img src={logo} alt="SK Barangay Manga seal" width="56" height="56" />
      <span>
        <strong>
          {footer ? "Sangguniang Kabataan Brgy. Manga" : "SK MANGA"}
        </strong>
        {!footer && <small>MATANAO, DAVAO DEL SUR</small>}
      </span>
    </a>
  );
}
function Header({ route }) {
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
function Footer() {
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
function SectionTitle({ title }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
    </div>
  );
}
function CategoryCard({ category }) {
  return (
    <a
      className={`category-card art-${category.color}`}
      href={pathFor(category)}
      aria-label={`${category.name} Browse seasons`}
    >
      <div className="game-art" aria-hidden="true">
        {category.mark.map((word, i) => (
          <span key={i}>{word}</span>
        ))}
        <div className="art-lines" />
      </div>
      <div className="category-bottom">
        <div>
          <h3>{category.name}</h3>
        </div>
        <span className="card-arrow">
          <Arrow diagonal />
        </span>
      </div>
    </a>
  );
}
function NewsArt({ article, large = false }) {
  return (
    <div
      className={`news-art news-${article.theme} ${large ? "large" : ""}`}
      aria-hidden="true"
    >
      <strong>
        {article.label.split("\n").map((line, i) => (
          <React.Fragment key={i}>
            {line}
            <br />
          </React.Fragment>
        ))}
      </strong>
      <span className="news-art-mark">M.</span>
      <div className="color-stripes">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
function NewsCard({ article }) {
  return (
    <article className={`news-card news-card-${article.theme}`}>
      <a href={`#/news/${article.id}`}>
        <NewsArt article={article} />
        <div className="news-card-body">
          <div className="article-meta">
            <time>{article.date}</time>
          </div>
          <div className="news-card-title">
            <h3>{article.title}</h3>
            <span className="card-arrow" aria-hidden="true">
              <Arrow diagonal />
            </span>
          </div>
        </div>
      </a>
    </article>
  );
}

function Home() {
  const revealRoot = useScrollReveal();
  return (
    <div className="home-page" ref={revealRoot}>
      <section
        className="container introduction"
        aria-label="SK Manga introduction"
      >
        <div className="introduction-copy">
          <h1>
            Manga,
            <br />
            <span>game on.</span>
          </h1>
        </div>
        <div className="introduction-seal">
          <img src={logo} alt="SK Barangay Manga" width="150" height="150" />
        </div>
        <IntroductionArt />
      </section>
      <section className="container section">
        <SectionTitle title="Tournaments & Competitions" />
        <div className="category-grid">
          {categories.map((c) => (
            <CategoryCard key={c.id} category={c} />
          ))}
        </div>
        <div className="section-actions">
          <a
            className="see-more"
            href="#/tournaments"
            aria-label="See more tournaments"
          >
            <span>See more</span>
          </a>
        </div>
      </section>
      <Highlights />
      <section className="news-section">
        <div className="container section">
          <SectionTitle title="News" />
          <div className="news-grid">
            {news.map((article) => (
              <NewsCard key={article.id} article={article} />
            ))}
          </div>
          <div className="section-actions">
            <a className="see-more" href="#/news" aria-label="See more news">
              <span>See more</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
function Tournaments() {
  return (
    <div className="container page">
      <div className="page-heading centered-heading">
        <h1>Tournament</h1>
      </div>
      <div className="category-grid tournament-grid">
        {categories.map((c) => (
          <CategoryCard key={c.id} category={c} />
        ))}
      </div>
    </div>
  );
}
function SeasonRibbon({ status }) {
  const { label, tone } = seasonStatus(status);
  return (
    <span className={`status season-ribbon ribbon-${tone}`}>
      <span>{label}</span>
    </span>
  );
}
function Seasons({ category }) {
  const items = seasonsFor(category);
  return (
    <div className="container page">
      <div className="category-heading centered-heading">
        <div>
          <h1>{category.name}</h1>
        </div>
      </div>
      <div className="section-title season-title">
        <div>
          <h2>Seasons</h2>
        </div>
      </div>
      {items.length ? (
        <div className="season-grid">
          {items.map((s) => (
            <a
              key={s.id}
              className={`season-card season-${category.color} art-${category.color}`}
              href={pathFor(category, s.id)}
              aria-label={`Open ${s.name}`}
            >
              <div className="season-card-top">
                <SeasonRibbon status={s.status} />
              </div>
              <span className="season-year" aria-hidden="true">
                {s.year}
              </span>
              <div className="season-card-bottom">
                <h3>
                  <span className="season-name-full">{s.name}</span>
                  <span className="season-name-short" aria-hidden="true">
                    SK {s.year}
                  </span>
                </h3>
              </div>
            </a>
          ))}
        </div>
      ) : (
        <Empty
          title="No seasons found"
          text="Seasons will appear here when announced."
        />
      )}
    </div>
  );
}
function Empty({ title, text, action }) {
  return (
    <div className="empty-state">
      <Trophy />
      <h2>{title}</h2>
      <p>{text}</p>
      {action && (
        <button className="button outline" onClick={action}>
          Clear filters
        </button>
      )}
    </div>
  );
}
function Team({ id, compact = false }) {
  const team = teamById(id);
  return (
    <span className={`team ${compact ? "compact" : ""}`}>
      <span className="team-avatar" style={{ "--team-color": team.color }}>
        {team.tag}
      </span>
      <strong>{team.name}</strong>
    </span>
  );
}
function MatchCard({ match }) {
  return (
    <article className="match-card">
      <div className="match-meta">
        <span>
          {match.round} <span className="meta-dot">·</span>{" "}
          {dateText(match.date)} <span className="meta-dot">·</span>{" "}
          {match.time}
        </span>
        <span
          className={`match-state ${match.status === "Upcoming" ? "upcoming" : ""}`}
        >
          {match.status}
        </span>
      </div>
      <div className="match-teams">
        <Team id={match.home} />
        <div className="match-score">
          <strong>
            {match.score
              ? match.score.map((score, i) => (
                  <React.Fragment key={i}>
                    {i === 1 && " : "}
                    <span
                      className={
                        score < match.score[1 - i]
                          ? "score-loser"
                          : score > match.score[1 - i]
                            ? "score-winner"
                            : ""
                      }
                    >
                      {score}
                    </span>
                  </React.Fragment>
                ))
              : "VS"}
          </strong>
          <small>{match.series}</small>
        </div>
        <Team id={match.away} />
      </div>
    </article>
  );
}
function BracketMatch({ match, highlight = false }) {
  return (
    <div className={`bracket-match ${highlight ? "final-match" : ""}`}>
      <div className="bracket-match-label">
        {match.round}
        <small>{dateText(match.date)}</small>
      </div>
      {[match.home, match.away].map((id, i) => (
        <div
          key={id}
          className={`bracket-team ${match.score && match.score[i] > match.score[1 - i] ? "winner" : ""}`}
        >
          <Team id={id} compact />
          <strong
            className={
              match.score && match.score[i] < match.score[1 - i]
                ? "score-loser"
                : ""
            }
          >
            {match.score ? match.score[i] : "–"}
          </strong>
        </div>
      ))}
      <span className="bracket-series">
        {match.series} · {match.status}
      </span>
    </div>
  );
}
function Bracket({ season, matches }) {
  const single = season.format === "Single elimination";
  const canvasRef = useRef(null);
  const [finalPath, setFinalPath] = useState("");
  useEffect(() => {
    if (single) return;
    const canvas = canvasRef.current;
    const update = () => {
      const origin = canvas.getBoundingClientRect();
      const lower = canvas
        .querySelector(".lower-entry:last-child")
        .getBoundingClientRect();
      const final = canvas
        .querySelector(".grand-final .bracket-match")
        .getBoundingClientRect();
      const x = final.left - origin.left;
      const y = final.top + final.height / 2 - origin.top;
      setFinalPath(
        `M ${lower.right - origin.left} ${lower.top + lower.height / 2 - origin.top} H ${x - 32} V ${y} H ${x}`,
      );
    };
    const observer = new ResizeObserver(update);
    observer.observe(canvas);
    update();
    return () => observer.disconnect();
  }, [single, season.id]);
  const get = (id) => matches.find((m) => m.id === id);
  return (
    <>
      <div className="section-title">
        <div>
          <h2>Bracket</h2>
        </div>
      </div>
      <div
        className="bracket-scroll"
        tabIndex="0"
        role="region"
        aria-label="Tournament bracket, scroll horizontally"
      >
        <div
          ref={canvasRef}
          className={`bracket-canvas ${single ? "single-bracket" : ""}`}
        >
          {!single && (
            <svg className="final-connector" aria-hidden="true">
              <path d={finalPath} />
            </svg>
          )}
          <section className="upper-bracket">
            <h3>{single ? "Semifinals" : "Upper bracket"}</h3>
            <div className="bracket-flow">
              <div className="bracket-column">
                <BracketMatch match={get("u1")} />
                <BracketMatch match={get("u2")} />
              </div>
              {!single && (
                <div className="bracket-column converged">
                  <BracketMatch match={get("uf")} />
                </div>
              )}
              <div className="bracket-column grand-final">
                <span className="final-trophy">
                  <Trophy />
                </span>
                <h3>Grand final</h3>
                <BracketMatch match={get("gf")} highlight />
              </div>
            </div>
          </section>
          {!single && (
            <section className="lower-bracket">
              <h3>Lower bracket</h3>
              <div className="lower-flow">
                <div className="lower-entry">
                  <BracketMatch match={get("l1")} />
                </div>
                <div className="lower-entry">
                  <BracketMatch match={get("lf")} />
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
      <p className="section-note">
        Grand-final reset and tie-break rules follow the organizer's published season rules.
      </p>
    </>
  );
}
function Standings({ matches }) {
  return (
    <>
      <div className="bracket-intro">
        <div>
          <h2>Standings</h2>
          <p>Round-robin standings</p>
        </div>
      </div>
      <div
        className="table-scroll"
        tabIndex="0"
        role="region"
        aria-label="Standings table, scroll horizontally"
      >
        <table aria-label="Round-robin standings">
          <thead>
            <tr>
              <th scope="col">Rank</th>
              <th scope="col">Team</th>
              <th scope="col">Played</th>
              <th scope="col">Won</th>
              <th scope="col">Lost</th>
              <th scope="col">Points</th>
            </tr>
          </thead>
          <tbody>
            {standings(teams, matches).map((team, i) => (
              <tr key={team.id}>
                <td>
                  <span className={`rank ${i === 0 ? "first" : ""}`}>
                    {i + 1}
                  </span>
                </td>
                <th scope="row">
                  <Team id={team.id} compact />
                </th>
                <td>{team.played}</td>
                <td>{team.wins}</td>
                <td>{team.losses}</td>
                <td>
                  <strong>{team.points}</strong>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="section-note">
        Prototype ranking: 3 points per win, 1 per draw, then wins and team
        name. Actual season tie-break rules are not configured.
      </p>
    </>
  );
}
function Season({ category, season }) {
  const [tab, setTab] = useState("Matches & results");
  const registration = registrationFor(season);
  const matches = matchesFor(season),
    second = season.format === "Round robin" ? "Standings" : "Bracket";
  return (
    <div className="container page">
      <div className={`season-hero art-${category.color} ${season.status === "Registration open" ? "has-slots" : ""}`}>
        {season.status === "Registration open" && (
          <div className="slots-badge" aria-label={`${registration.remaining} slots available`}>
            <strong>{registration.remaining}</strong>
            <span>slots available</span>
          </div>
        )}
        <div>
          <div className="season-eyebrow">
            <SeasonRibbon status={season.status} />
          </div>
          <h1>{season.name}</h1>
          <p>{season.date}</p>
        </div>
        <span className="season-hero-year" aria-hidden="true">
          {season.year.slice(2)}
        </span>
      </div>
      <Registration
        key={`${category.id}-${season.id}`}
        category={category}
        season={season}
      />
      {season.status !== "Registration open" && <>
      <div className="season-tabs" role="group" aria-label="Season view">
        {["Matches & results", second, "Lineups"].map((name) => (
          <button
            key={name}
            aria-pressed={tab === name}
            className={tab === name ? "active" : ""}
            onClick={() => setTab(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {tab === "Matches & results" ? (
        <section aria-label="Match results">
          <div className="section-title">
            <div>
              <h2>Matches & results</h2>
            </div>
          </div>
          {matches.length ? (
            <div className="match-list">
              {matches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </div>
          ) : (
            <Empty
              title="No matches yet"
              text="Matches will appear here when scheduled."
            />
          )}
        </section>
      ) : tab === "Lineups" ? (
        <Lineups
          category={category}
          season={season}
          teams={teams.filter((team) =>
            matches.some(
              (match) => match.home === team.id || match.away === team.id,
            ),
          )}
        />
      ) : second === "Standings" ? (
        <Standings matches={matches} />
      ) : (
        <Bracket season={season} matches={matches} />
      )}
      </>}
    </div>
  );
}
function News() {
  return (
    <div className="container page">
      <div className="page-heading centered-heading">
        <h1>News</h1>
      </div>
      <div className="news-grid">
        {news.map((article) => (
          <NewsCard key={article.id} article={article} />
        ))}
      </div>
    </div>
  );
}
function Article({ article }) {
  return (
    <article className="container page article-page">
      <div className="article-heading">
        <h1>{article.title}</h1>
        <p>{article.summary}</p>
        <div className="article-meta">
          <span>SK Manga</span>
          <time>{article.date}</time>
        </div>
      </div>
      <NewsArt article={article} large />
      <div className="article-body">
        {article.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
        {article.id === "new-season" && (
          <div className="news-registration-link">
            <a className="button primary" href="#/tournaments/mlbb/2026">
              View season registration
            </a>
          </div>
        )}
        <a className="button outline" href="#/news">
          Back to news
        </a>
      </div>
    </article>
  );
}
function NotFound() {
  return (
    <div className="container page">
      <Empty
        title="Page not found"
        text="This page or season is not available in the prototype."
      />
      <a className="button primary" href="#/tournaments">
        Explore tournaments
      </a>
    </div>
  );
}
function Route({ route }) {
  const segments = route.split("/").filter(Boolean);
  if (!segments.length) return <Home />;
  if (segments[0] === "tournaments") {
    if (segments.length === 1) return <Tournaments />;
    const category = categories.find((c) => c.id === segments[1]);
    if (!category) return <NotFound />;
    if (segments.length === 2) return <Seasons category={category} />;
    const season = seasonsFor(category).find((s) => s.id === segments[2]);
    if (season && segments.length === 4 && segments[3] === "register")
      return <Registration key={`${category.id}-${season.id}`} category={category} season={season} formPage />;
    return season && segments.length === 3 ? (
      <Season category={category} season={season} />
    ) : (
      <NotFound />
    );
  }
  if (segments[0] === "news") {
    if (segments.length === 1) return <News />;
    const article = news.find((a) => a.id === segments[1]);
    return article && segments.length === 2 ? (
      <Article article={article} />
    ) : (
      <NotFound />
    );
  }
  return <NotFound />;
}
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="container page">
        <h1>Something went wrong.</h1>
        <p>Reload the page to try again.</p>
        <button
          className="button primary"
          onClick={() => window.location.reload()}
        >
          Reload page
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function App() {
  const readRoute = () => window.location.hash.slice(1) || "/";
  const [route, setRoute] = useState(readRoute);
  const main = useRef(null);
  useEffect(() => {
    const navigate = () => {
      setRoute(readRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  useEffect(() => {
    document.title = `${route.startsWith("/tournaments") ? "Tournaments" : route.startsWith("/news") ? "News" : "Home"} | SK Manga`;
    main.current?.focus({ preventScroll: true });
  }, [route]);
  return (
    <>
      <Header route={route} />
      <main id="main" ref={main} tabIndex="-1">
        <ErrorBoundary key={route}>
          <Route route={route} />
        </ErrorBoundary>
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
