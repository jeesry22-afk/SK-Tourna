import NewsArt from "../../features/news/NewsArt.jsx";

export default function Article({ article }) {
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
