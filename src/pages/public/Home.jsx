import logo from "../../assets/sk-logo.png";
import { categories } from "../../features/tournaments/data.js";
import CategoryCard from "../../features/tournaments/CategoryCard.jsx";
import { news } from "../../features/news/data.js";
import NewsCard from "../../features/news/NewsCard.jsx";
import Highlights from "../../features/highlights/Highlights.jsx";
import IntroductionArt from "../../features/home/IntroductionArt.jsx";
import useScrollReveal from "../../features/home/useScrollReveal.js";

function SectionTitle({ title }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
    </div>
  );
}
export default function Home() {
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
