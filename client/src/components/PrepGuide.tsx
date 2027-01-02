import {
  CalendarClock,
  Check,
  PackageCheck,
  Refrigerator,
  Repeat,
  RotateCcw,
  Snowflake
} from "lucide-react";
import type { WeeklyMenu } from "../../../shared/types";
import {
  buildWeeklyPrepGuide,
  extractFridgeNameFromBogo
} from "../../../server/services/prepGuideService";

interface PrepGuideProps {
  menu: WeeklyMenu;
  prepChecks?: Record<string, boolean>;
  fridgeItems?: string[];
  onTogglePrepCheck?: (id: string) => void;
  onClearPrepChecks?: () => void;
  onSavePackToFridge?: (bogoName: string) => void;
}

export function PrepGuide({
  menu,
  prepChecks = {},
  fridgeItems = [],
  onTogglePrepCheck,
  onClearPrepChecks,
  onSavePackToFridge
}: PrepGuideProps) {
  const guide = buildWeeklyPrepGuide(menu);
  const fridgeSet = new Set(fridgeItems.map((i) => i.trim().toLowerCase()));
  const doneCount = guide.prepTasks.filter((t) => Boolean(prepChecks[t.id])).length;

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
      {guide.batchCookItems.length > 0 && (
        <section className="shopping-section bogo-section">
          <h3>
            <span>Cook-Once Batch &amp; Leftovers</span>
            <span className="badge badge-green">{guide.batchCookItems.length}</span>
          </h3>
          <p className="shopping-sub">
            Scaled-up dinners that cover later leftover nights automatically.
          </p>
          <ul className="prep-list">
            {guide.batchCookItems.map((item) => (
              <li key={`${item.day}-${item.title}`} className="prep-item">
                <div className="prep-item-head">
                  <strong>{item.title}</strong>
                  <span className="bogo-tag deal">
                    <Repeat size={11} style={{ marginRight: 3, verticalAlign: "-1px" }} />
                    {item.day.slice(0, 3)} · {item.batchMultiplier}×
                  </span>
                </div>
                <p className="prep-item-text">
                  Portion extra right after dinner to feed {item.feedsDays.join(" & ")} leftovers ($0.00 extra groceries).
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {guide.fridgeUseItems.length > 0 && (
        <section className="shopping-section">
          <h3>
            <span>Fridge Clearance Priority</span>
            <span className="badge badge-accent">{guide.fridgeUseItems.length}</span>
          </h3>
          <p className="shopping-sub">
            Perishables you already own — scheduled into this week&apos;s dinners at $0.00.
          </p>
          <ul className="prep-list">
            {guide.fridgeUseItems.map((item) => (
              <li key={item.name} className="prep-item">
                <div className="prep-item-head">
                  <strong>
                    <Refrigerator size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
                    {item.name}
                  </strong>
                  <span className="bogo-tag">
                    {item.usedInDays.map((d) => d.slice(0, 3)).join(", ")}
                  </span>
                </div>
                <p className="prep-item-text">
                  Excluded from the buy list so you use it up before it spoils.
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="shopping-section">
        <h3>
          <span>Make-Ahead Prep Timeline</span>
          <span className="badge badge-accent">
            {guide.prepTasks.length > 0 ? `${doneCount}/${guide.prepTasks.length}` : 0}
          </span>
        </h3>
        <p className="shopping-sub">
          Check off freeze, thaw, batch-cook, and fridge cues as you knock them out through the week.
        </p>
        {guide.prepTasks.length === 0 ? (
          <p className="prep-empty-note">
            All meals are ready to cook straight from the fridge or pantry.
          </p>
        ) : (
          <>
            <div className="prep-progress-row no-print">
              <progress
                className="cart-progress"
                max={Math.max(1, guide.prepTasks.length)}
                value={doneCount}
                aria-label="Prep guide task completion"
              />
              {doneCount > 0 && onClearPrepChecks && (
                <button type="button" className="btn btn-sm" onClick={onClearPrepChecks}>
                  <RotateCcw size={13} />
                  Clear
                </button>
              )}
            </div>
            <ul className="prep-list">
              {guide.prepTasks.map((task) => {
                const checked = Boolean(prepChecks[task.id]);
                return (
                  <li key={task.id} className={`prep-item ${checked ? "is-done" : ""}`}>
                    <label className="prep-check-row">
                      <input
                        type="checkbox"
                        name="prepTask"
                        checked={checked}
                        onChange={() => onTogglePrepCheck?.(task.id)}
                        aria-label={task.label}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="prep-item-head">
                          <strong className={checked ? "prep-task-done" : ""}>{task.label}</strong>
                          <span className={`bogo-tag ${task.kind === "thaw" || task.kind === "batch" ? "deal" : ""}`}>
                            <CalendarClock size={11} style={{ marginRight: 3, verticalAlign: "-1px" }} />
                            {task.day}
                          </span>
                        </div>
                        <p className="prep-item-text">{task.detail}</p>
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          </>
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
            : "Single-night BOGO deals where you still get a free 2nd package — send it straight to next week's fridge list."}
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
            {guide.bonusPacks.map((item) => {
              const fridgeToken = extractFridgeNameFromBogo(item.name);
              const savedInFridge = fridgeSet.has(fridgeToken);
              return (
                <li key={item.name} className="prep-item">
                  <div className="prep-item-head">
                    <strong>{item.name}</strong>
                    <span className="bogo-tag">{item.usedInDay.slice(0, 3)}</span>
                  </div>
                  <p className="prep-item-text">
                    <PackageCheck size={13} style={{ verticalAlign: "-2px", marginRight: 5 }} />
                    {item.storageTip}
                  </p>
                  {onSavePackToFridge && (
                    <div style={{ marginTop: 8 }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${savedInFridge ? "btn-primary" : ""}`}
                        disabled={savedInFridge}
                        onClick={() => onSavePackToFridge(item.name)}
                      >
                        {savedInFridge ? (
                          <>
                            <Check size={13} />
                            Saved in Fridge
                          </>
                        ) : (
                          <>
                            <Refrigerator size={13} />
                            Save 2nd Pack → Next Week&apos;s Fridge
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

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
    </div>
  );
}
