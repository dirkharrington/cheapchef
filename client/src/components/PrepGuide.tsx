import { CalendarClock, PackageCheck, Snowflake } from "lucide-react";
import type { WeeklyMenu } from "../../../shared/types";
import { buildWeeklyPrepGuide } from "../../../server/services/prepGuideService";

interface PrepGuideProps {
  menu: WeeklyMenu;
}

export function PrepGuide({ menu }: PrepGuideProps) {
  const guide = buildWeeklyPrepGuide(menu);

  if (guide.activeDinnerCount === 0) {
    return (
      <div className="card empty-state">
        <h3 style={{ fontSize: "1.15rem", marginBottom: 6 }}>No Active Dinners Yet</h3>
        <p style={{ margin: 0 }}>
          Restore at least one skipped night on the Weekly Menu tab to generate your 2-for-1 prep and freezer guide.
        </p>
      </div>
    );
  }

  return (
    <div className="prep-grid">
      <section className="shopping-section bogo-section">
        <h3>
          <span>2-for-1 Pack Split Plan</span>
          <span className="badge badge-green">{guide.splitItems.length}</span>
        </h3>
        <p className="shopping-sub">
          BOGO deals used across 2+ dinners — follow these split tips so nothing spoils.
        </p>
        {guide.splitItems.length === 0 ? (
          <p className="prep-empty-note">
            No BOGO items are split across multiple nights in this menu.
          </p>
        ) : (
          <ul className="prep-list">
            {guide.splitItems.map((item) => (
              <li key={item.name} className="prep-item">
                <div className="prep-item-head">
                  <strong>{item.name}</strong>
                  <span className="bogo-tag deal">
                    {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                  </span>
                </div>
                <p className="prep-item-text">{item.strategy}</p>
                {item.needsThaw && item.thawDay && (
                  <span className="prep-callout">
                    <Snowflake size={12} />
                    Thaw cue: {item.thawDay} night
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="shopping-section">
        <h3>
          <span>
            {guide.bogoRule === "half-price-singles"
              ? "Half-Off Singles Active"
              : "Bonus Free Pack Stockpile"}
          </span>
          <span className="badge">{guide.bonusPacks.length}</span>
        </h3>
        <p className="shopping-sub">
          {guide.bogoRule === "half-price-singles"
            ? "Outside Florida, Publix rings single BOGO items at 50% off — no extra 2nd pack required."
            : "Single-night BOGO deals where you still get a free 2nd package to save."}
        </p>
        {guide.bogoRule === "half-price-singles" ? (
          <p className="prep-empty-note">
            Buy just 1 pack for single-night deals at half price (or grab a 2nd anytime you want to stock your freezer).
          </p>
        ) : guide.bonusPacks.length === 0 ? (
          <p className="prep-empty-note">
            Every BOGO deal in this plan is already doubled up across the week!
          </p>
        ) : (
          <ul className="prep-list">
            {guide.bonusPacks.map((item) => (
              <li key={item.name} className="prep-item">
                <div className="prep-item-head">
                  <strong>{item.name}</strong>
                  <span className="bogo-tag">{item.usedInDay.slice(0, 3)}</span>
                </div>
                <p className="prep-item-text">
                  <PackageCheck size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                  {item.storageTip}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="shopping-section">
        <h3>
          <span>Make-Ahead Prep Timeline</span>
          <span className="badge badge-accent">{guide.prepTasks.length}</span>
        </h3>
        <p className="shopping-sub">
          Quick freeze, thaw, and batch-chop reminders ordered through the week.
        </p>
        {guide.prepTasks.length === 0 ? (
          <p className="prep-empty-note">
            All meals are ready to cook straight from the fridge or pantry.
          </p>
        ) : (
          <ul className="prep-list">
            {guide.prepTasks.map((task, idx) => (
              <li key={`${task.day}-${task.label}-${idx}`} className="prep-item">
                <div className="prep-item-head">
                  <strong>{task.label}</strong>
                  <span className={`bogo-tag ${task.kind === "thaw" ? "deal" : ""}`}>
                    <CalendarClock size={11} style={{ marginRight: 3, verticalAlign: "-1px" }} />
                    {task.day}
                  </span>
                </div>
                <p className="prep-item-text">{task.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
