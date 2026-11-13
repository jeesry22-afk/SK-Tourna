import { Arrow } from "../../components/icons.jsx";
import { pathFor } from "./paths.js";

export default function CategoryCard({ category }) {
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
