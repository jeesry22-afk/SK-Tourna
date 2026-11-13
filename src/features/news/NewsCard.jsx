import { Arrow } from "../../components/icons.jsx";
import NewsArt from "./NewsArt.jsx";

export default function NewsCard({ article }) {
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

