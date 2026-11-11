import { useEffect, useRef, useState } from "react";
import { highlights } from "./highlights.js";

export default function Highlights() {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const [watching, setWatching] = useState(false);
  const video = useRef(null);
  const viewer = useRef(null);
  const dialog = useRef(null);
  const opener = useRef(null);
  const clip = highlights[index];
  useEffect(() => {
    const preview = video.current;
    if (!preview) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !watching) preview.play().catch(() => {});
      else preview.pause();
    }, { threshold: 0.15 });
    observer.observe(preview);
    return () => { observer.disconnect(); preview.pause(); };
  }, [index, watching]);
  if (!clip) return null;
  const change = (direction) => {
    video.current?.pause();
    setFailed(false);
    setIndex((current) => (current + direction + highlights.length) % highlights.length);
  };
  const open = () => {
    video.current.pause();
    setWatching(true);
    viewer.current.muted = false;
    viewer.current.currentTime = video.current.currentTime;
    dialog.current.showModal();
    viewer.current.play().catch(() => {});
  };
  return (
    <section className="container section highlights-section" aria-label="Highlights">
      <div className="section-title"><h2>Highlights</h2></div>
      <div className={`highlights-player ${highlights.length > 1 ? "has-navigation" : ""}`}>
        {highlights.length > 1 && (
          <button className="highlight-nav highlight-previous" aria-label="Previous highlight" onClick={() => change(-1)}>‹</button>
        )}
        <button className="highlight-open" ref={opener} aria-label={`Watch ${clip.title} with sound`} aria-haspopup="dialog" onClick={open}>
          <video className="highlight-preview" key={clip.id} ref={video} autoPlay muted loop playsInline preload="metadata" src={clip.src} aria-label={clip.title} onError={() => setFailed(true)} />
        </button>
        {highlights.length > 1 && (
          <button className="highlight-nav highlight-next" aria-label="Next highlight" onClick={() => change(1)}>›</button>
        )}
      </div>
      {failed && <p role="status">This video could not be played. <a href={clip.src} download>Download the video</a> to watch it on your device.</p>}
      <dialog ref={dialog} className="highlight-dialog" aria-label={clip.title} onClose={() => {
        viewer.current.pause();
        setWatching(false);
        opener.current?.focus();
      }} onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
        <button className="highlight-close" aria-label="Close highlight" onClick={() => dialog.current.close()}>×</button>
        <video key={clip.id} ref={viewer} playsInline preload="none" src={clip.src} />
      </dialog>
    </section>
  );
}
