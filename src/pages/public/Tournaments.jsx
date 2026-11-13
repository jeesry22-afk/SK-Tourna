import { categories } from "../../features/tournaments/data.js";
import CategoryCard from "../../features/tournaments/CategoryCard.jsx";

export default function Tournaments() {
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
      <p className="demo-registration-link"><a className="button outline" href="#/registrations">Demo registrations</a></p>
    </div>
  );
}
