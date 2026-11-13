import { Trophy } from "./icons.jsx";

export default function Empty({ title, text, action }) {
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
