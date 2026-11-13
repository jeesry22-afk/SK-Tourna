import Empty from "../../components/Empty.jsx";

export default function NotFound() {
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
