import { seasonStatus } from "./season-status.js";

export default function SeasonRibbon({ status }) {
  const { label, tone } = seasonStatus(status);
  return (
    <span className={`status season-ribbon ribbon-${tone}`}>
      <span>{label}</span>
    </span>
  );
}
