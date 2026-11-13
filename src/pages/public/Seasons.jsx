import Empty from "../../components/Empty.jsx";
import { seasonsFor } from "../../features/season/data.js";
import SeasonRibbon from "../../features/season/SeasonRibbon.jsx";
import { pathFor } from "../../features/tournaments/paths.js";

export default function Seasons({ category }) {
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
