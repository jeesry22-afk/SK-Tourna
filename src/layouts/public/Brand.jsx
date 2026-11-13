import logo from "../../assets/sk-logo.png";

export default function Brand({ footer = false }) {
  return (
    <a
      href="#/"
      className={`brand ${footer ? "footer-brand" : ""}`}
      aria-label="SK Manga home"
    >
      <img src={logo} alt="SK Barangay Manga seal" width="56" height="56" />
      <span>
        <strong>
          {footer ? "Sangguniang Kabataan Brgy. Manga" : "SK MANGA"}
        </strong>
        {!footer && <small>MATANAO, DAVAO DEL SUR</small>}
      </span>
    </a>
  );
}
