import { useEffect, useRef, useState } from "react";
import { registrationFor, validateRegistration } from "./registration.js";
import { useUnsavedChanges } from "../forms/useUnsavedChanges.js";

const emptyPlayer = () => ({
  name: "",
  gameId: "",
  zone: "",
  birthDate: "",
  jersey: "",
});

function TeamForm({ category, season, settings, onSubmit, onReset }) {
  const [players, setPlayers] = useState(() =>
    Array.from({ length: settings.minPlayers }, emptyPlayer),
  );
  const [email, setEmail] = useState("");
  const [teamName, setTeamName] = useState("");
  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  useUnsavedChanges(!submitted && (!!email || !!teamName || !!logo || players.some(player => Object.values(player).some(Boolean))), busy);
  const outcome = useRef(null);
  useEffect(() => {
    if (!logo) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(logo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [logo]);
  useEffect(() => {
    if (submitted || error) outcome.current?.focus();
  }, [submitted, error]);
  const updatePlayer = (index, field, value) =>
    setPlayers((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [field]: value } : row)),
    );
  const chooseLogo = (event) => {
    const file = event.target.files[0];
    setLogo(null);
    setError("");
    if (!file) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      event.target.value = "";
      setError("Choose a PNG, JPG or WebP logo no larger than 2 MB.");
      return;
    }
    setLogo(file);
  };
  if (submitted)
    return (
      <div
        className="registration-outcome"
        ref={outcome}
        tabIndex={-1}
        role="status"
      >
        <h3>Pending Organizer Review</h3>
        <p>
          {onSubmit ? <><strong>Saved in this browser only.</strong> Your demo registration is pending organizer review and holds one local slot. No server submission or email was sent.</> : <><strong>Preview only.</strong> No registration was sent and no slot was reserved.</>}
        </p>
        <p>
          {onSubmit ? "The assigned demo organizer or Admin can review this record in this same browser. No team or public lineup is created by submission or approval." : "In the live system, the organizer will review complete submissions in order of receipt. Only approved teams will receive a qualification email at the Gmail address provided."}
        </p>
        <p>
          For status inquiries, lineup corrections or withdrawal requests,
          please contact the organizers directly.
        </p>
        <button
          className="button outline"
          onClick={() => {
            setSubmitted(false);
            setPlayers(
              Array.from({ length: settings.minPlayers }, emptyPlayer),
            );
            setEmail("");
            setTeamName("");
            setLogo(null);
            onReset?.();
          }}
        >
          {onSubmit ? "Register another demo team" : "Start another preview"}
        </button>
      </div>
    );
  return (
    <form
      className="registration-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        const issue = validateRegistration({
          email,
          teamName,
          players,
          category: category.id,
          ...settings,
        });
        if (issue || !logo) {
          setError(issue || "Choose a team logo before continuing.");
          return;
        }
        setError(""); setBusy(true);
        try {
          if (onSubmit) await onSubmit({ email, teamName, players, logo: { name: logo.name, type: logo.type, size: logo.size } });
          setSubmitted(true);
        } catch (error) { setError(error.message); }
        finally { setBusy(false); }
      }}
    >
      <p className="registration-preview">
        {onSubmit ? "Temporary demo: invented data only. Saved in this browser, never submitted to a server or emailed. Frontend restrictions are not production security." : "UI preview. Nothing is uploaded, saved or emailed."}
      </p>
      {error && (
        <p
          className="registration-error"
          role="alert"
          ref={outcome}
          tabIndex={-1}
        >
          {error}
        </p>
      )}
      <fieldset disabled={busy}>
        <legend>Team information</legend>
        <div className="registration-fields">
          <label>
            Team name
            <input
              required
              maxLength={80}
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              autoComplete="off"
            />
          </label>
          <label>
            Representative’s Gmail
            <input
              required
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teamcaptain@gmail.com"
              autoComplete="off"
              aria-describedby="gmail-note"
            />
          </label>
        </div>
        <p className="registration-help" id="gmail-note">
          {onSubmit ? "Use an invented Gmail address for demo testing. No qualification email will be sent." : "Qualification notices are sent only to approved teams. Please ensure this address is correct."}
        </p>
        <label className="logo-field">
          Team logo
          <input
            required
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={chooseLogo}
            aria-describedby="logo-note"
          />
        </label>
        <p className="registration-help" id="logo-note">
          PNG, JPG or WebP, up to 2 MB. Preview stays on this page.{onSubmit && " Only file name, type and size are saved; the image is not stored."}
        </p>
        {preview && (
          <img
            className="registration-logo"
            src={preview}
            alt="Selected team logo preview"
          />
        )}
      </fieldset>
      <fieldset disabled={busy}>
        <legend>Team lineup</legend>
        <p className="registration-help">
          {settings.minPlayers}–{settings.maxPlayers} players including
          substitutes. A player may join only one pending or confirmed team in
          {onSubmit ? "this competition." : "this season."}
        </p>
        {players.map((player, i) => (
          <fieldset className="player-entry" key={i}>
            <legend>
              Player {i + 1}
              {i >= settings.minPlayers ? " · Substitute" : ""}
            </legend>
            <div className="registration-fields">
              <label>
                {category.id === "basketball"
                  ? "Full name"
                  : "Player name / IGN"}
                <input
                  required
                  maxLength={80}
                  value={player.name}
                  onChange={(e) => updatePlayer(i, "name", e.target.value)}
                  autoComplete="off"
                />
              </label>
              {category.id === "basketball" ? (
                <>
                  <label>
                    Date of birth
                    <input
                      required
                      type="date"
                      value={player.birthDate}
                      onChange={(e) =>
                        updatePlayer(i, "birthDate", e.target.value)
                      }
                    />
                  </label>
                  <label>
                    Jersey number
                    <input
                      required
                      inputMode="numeric"
                      pattern="[0-9]{1,3}"
                      maxLength={3}
                      value={player.jersey}
                      onChange={(e) =>
                        updatePlayer(i, "jersey", e.target.value)
                      }
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    In-game ID
                    <input
                      required
                      maxLength={80}
                      value={player.gameId}
                      onChange={(e) =>
                        updatePlayer(i, "gameId", e.target.value)
                      }
                      autoComplete="off"
                    />
                  </label>
                  {category.id === "mlbb" && (
                    <label>
                      Server / zone ID
                      <input
                        required
                        maxLength={20}
                        value={player.zone}
                        onChange={(e) =>
                          updatePlayer(i, "zone", e.target.value)
                        }
                        autoComplete="off"
                      />
                    </label>
                  )}
                </>
              )}
            </div>
            {i >= settings.minPlayers && (
              <button
                type="button"
                className="registration-text-button"
                onClick={() =>
                  setPlayers((rows) => rows.filter((_, index) => index !== i))
                }
              >
                Remove substitute
              </button>
            )}
          </fieldset>
        ))}
        {players.length < settings.maxPlayers && (
          <button
            className="button outline"
            type="button"
            onClick={() => setPlayers((rows) => [...rows, emptyPlayer()])}
          >
            Add substitute
          </button>
        )}
        {category.id === "basketball" && (
          <p className="registration-help">
            Birth dates remain private and help organizers review possible
            duplicate players. Public lineups show approved names and jersey
            numbers only.
          </p>
        )}
      </fieldset>
      <label className="registration-agreement">
        <input type="checkbox" required />{" "}
        <span>
          I confirm that these details are complete and that lineup concerns
          must be directed to the organizers.
        </span>
      </label>
      <button className="button primary" type="submit" disabled={busy}>
        {busy ? "Saving demo registration…" : onSubmit ? "Submit demo registration" : "Preview submission"}
      </button>
    </form>
  );
}

function PaidInstructions({ season }) {
  return (
    <div className="paid-instructions">
      <p className="no-online-registration"><strong>No online registration</strong><br />Register in person following the organizer’s official instructions below.</p>
      <h3>Official Registration Instructions</h3>
      <p>
        Teams wishing to participate in {season.name} must complete registration
        and payment in person at the venue designated by the organizers. Online
        registration is not available for this event.
      </p>
      <dl className="registration-details">
        {[
          "Registration fee",
          "Fee inclusions",
          "Payment venue and address",
          "Payment dates and office hours",
          "Authorized receiving officer",
          "Registration deadline",
          "Organizer contact",
        ].map((label) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>To be announced</dd>
          </div>
        ))}
      </dl>
      <h4>Registration procedure</h4>
      <ol>
        <li>
          Wait for the official fee, payment location and schedule to be
          announced before proceeding.
        </li>
        <li>
          Prepare the team name, team logo, complete lineup and the
          representative’s Gmail address. Any additional documentary
          requirements will be stated in the official announcement.
        </li>
        <li>
          Visit the announced venue during the specified schedule. Submit the
          required team details and pay only to the authorized receiving
          officer.
        </li>
        <li>
          Request an official payment acknowledgment. Participation is confirmed
          only after the organizer verifies the requirements and payment.
        </li>
        <li>
          Direct lineup corrections and other inquiries to the organizers.
        </li>
      </ol>
      <p className="registration-preview">
        The fee, venue, schedule and official contact
        details have not yet been supplied. No payments are accepted on this
        website.
      </p>
    </div>
  );
}

export default function Registration({ category, season, formPage = false, demoGame, onSubmit, returnUrl }) {
  const [receipt, setReceipt] = useState(false);
  const settings = demoGame?.settings || registrationFor(season);
  const full = settings.state === "full";
  const closed = settings.state === "closed";
  const seasonUrl = returnUrl || `#/tournaments/${category.id}/${season.id}`;
  if (!receipt && (closed || (formPage && (settings.mode !== "free" || full))))
    return formPage ? (
      <div className="container page">
        <h1>Online registration unavailable</h1>
        <p>This competition is not accepting online registrations.</p>
        {full && <p>All available team slots are held or approved. A rejected registration releases its local slot.</p>}
        <a className="button outline" href={seasonUrl}>Back to competition</a>
      </div>
    ) : null;
  if (formPage) return (
    <div className="container page">
      <a className="button outline" href={seasonUrl}>Back to competition rules</a>
      <div className="section-title"><h1>Register your team</h1></div>
      <p>{demoGame?.name || season.name}</p>
      {demoGame && <p>{settings.remaining} demo slots available</p>}
      <TeamForm key={`${category.id}-${season.id}`} category={category} season={season} settings={settings} onSubmit={onSubmit ? async input => { await onSubmit(input); setReceipt(true); } : undefined} onReset={() => setReceipt(false)} />
    </div>
  );
  return (
    <section className="registration-section" aria-label="Competition rules and registration">
      {demoGame && <p className="registration-preview">Temporary browser-local demo. Slots reflect local pending and approved submissions only. Use invented details; no email or server submission occurs.</p>}
      <div className="registration-panel">
        <div className="section-title"><h2>Rules</h2></div>
        <div className="registration-rules competition-rules">
          <ol>
            <li>{demoGame ? `Each team must register ${settings.minPlayers}–${settings.maxPlayers} players including substitutes.` : "Each team must register five starting players and may include one substitute."}</li>
            <li>A player may represent only one team in this competition. All player details must be complete before submission.</li>
            <li>Teams must check in at least 30 minutes before their scheduled match. The team captain is responsible for communicating with the organizers.</li>
            <li>{category.id === "basketball" ? "Players must wear matching team jerseys and appropriate court shoes. Jewelry must be removed before entering the court." : "Players must use their registered game accounts and prepare their own devices, internet connection and required game updates."}</li>
            <li>Cheating, abusive language and unsportsmanlike conduct may result in disqualification.</li>
            <li>Report match concerns to the organizers immediately. Organizer decisions on disputes and competition conduct are final.</li>
          </ol>
        </div>
      </div>
        <div className="registration-panel">
          <div className="section-title">
            <h2>
              {full
                ? "Registration Full"
                : settings.mode === "paid"
                  ? "Registration"
                  : "Register your team"}
            </h2>
          </div>
          {full ? (
            <div className="registration-outcome">
              <p>
                We regret to inform you that your registration cannot be
                accepted because all available team slots for {season.name} are
                currently held or confirmed. Thank you for your interest and
                understanding.
              </p>
              <p>
                Please refer to future announcements from the organizers should
                a slot become available.
              </p>
              <p className="registration-preview">
                No request has been sent.
              </p>
            </div>
          ) : settings.mode === "paid" ? (
            <PaidInstructions season={season} />
          ) : (
            <>
              <div className="registration-rules">
                <h3>Before you register</h3>
                <p>
                  Complete submissions are reviewed in order of receipt and
                  temporarily hold one team slot. Approval is subject to the
                  organizer’s verification. Rejected submissions release their
                  slot.
                </p>
                <p>
                  {demoGame ? "No qualification email is sent in this demo. For status" : "Only approved teams receive a qualification email. For status"}
                  inquiries, corrections or withdrawals, please contact the
                  organizers. Official contact and registration deadline: to be
                  announced.
                </p>
                <p>
                  Confirmed teams and lineups will be published by the organizer
                  after all slots are confirmed.
                </p>
              </div>
              <a className="button primary" href={`${seasonUrl}/register`}>Register Now</a>
            </>
          )}
        </div>
    </section>
  );
}
