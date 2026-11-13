import { news } from "../../features/news/data.js";
import NewsCard from "../../features/news/NewsCard.jsx";

export default function News() {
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
