import React from "react";

export default function NewsArt({ article, large = false }) {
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
