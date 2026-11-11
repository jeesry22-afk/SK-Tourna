import { useEffect, useRef } from "react";

export default function useScrollReveal() {
  const root = useRef(null);
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches || !("IntersectionObserver" in window)) return;
    const cards = root.current.querySelectorAll(".category-card, .news-card");
    const reveal = (card) => {
      card.classList.add("is-revealed");
      observer.unobserve(card);
    };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) reveal(entry.target); });
    }, { threshold: 0.08 });
    cards.forEach((card, index) => {
      card.classList.add("reveal-pending");
      card.style.setProperty("--reveal-delay", `${(index % 4) * 65}ms`);
      observer.observe(card);
    });
    // Keyboard navigation must never land on an invisible card.
    const focus = (event) => {
      const card = event.target.closest(".reveal-pending");
      if (card) reveal(card);
    };
    const showAll = () => { if (motion.matches) cards.forEach(reveal); };
    const element = root.current;
    element.addEventListener("focusin", focus);
    motion.addEventListener("change", showAll);
    return () => {
      observer.disconnect();
      element.removeEventListener("focusin", focus);
      motion.removeEventListener("change", showAll);
      cards.forEach((card) => {
        card.classList.remove("reveal-pending", "is-revealed");
        card.style.removeProperty("--reveal-delay");
      });
    };
  }, []);
  return root;
}
