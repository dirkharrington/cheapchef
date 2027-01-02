import { useState, type FormEvent } from "react";
import { AlertTriangle, ClipboardPaste, Loader2, MapPin, Newspaper, RefreshCw, Sparkles } from "lucide-react";
import type { PublixFlyerSummary } from "../../../shared/types";

type LoaderTab = "zip" | "paste" | "sample";

interface BogoLoaderProps {
  zipCode: string;
  loading: boolean;
  storeName?: string;
  validRange?: string;
  availableFlyers?: PublixFlyerSummary[];
  activeFlyerId?: string;
  notice?: string;
  error?: string;
  onFetchZip: (zip: string, refresh?: boolean, flyerId?: string) => void;
  onParsePaste: (rawText: string) => void;
  onLoadSample: () => void;
}

const EXAMPLE_ZIPS = [
  { zip: "33101", label: "Miami 33101" },
  { zip: "32801", label: "Orlando 32801" },
  { zip: "33602", label: "Tampa 33602" },
  { zip: "30309", label: "Atlanta 30309" }
];

export function BogoLoader({
  zipCode,
  loading,
  storeName,
  validRange,
  availableFlyers = [],
  activeFlyerId,
  notice,
  error,
  onFetchZip,
  onParsePaste,
  onLoadSample
}: BogoLoaderProps) {
  const [activeTab, setActiveTab] = useState<LoaderTab>("zip");
  const [zipInput, setZipInput] = useState(zipCode);
  const [pasteText, setPasteText] = useState("");

  const handleZipSubmit = (e: FormEvent) => {
    e.preventDefault();
    onFetchZip(zipInput, false);
  };

  const handlePasteSubmit = (e: FormEvent) => {
    e.preventDefault();
    onParsePaste(pasteText);
  };

  return (
    <section className="card no-print">
      <div className="section-header">
        <div className="section-title">
          <span className="step-pill">1</span>
          <h2>Load This Week&apos;s Publix BOGOs</h2>
        </div>
        <div className="header-status">
          {storeName && <span className="badge badge-green">{storeName}</span>}
          {validRange && <span className="badge">{validRange}</span>}
        </div>
      </div>

      <div className="tab-row" role="tablist" aria-label="BOGO source">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "zip"}
          className={`tab-btn ${activeTab === "zip" ? "active" : ""}`}
          onClick={() => setActiveTab("zip")}
        >
          <MapPin size={16} />
          ZIP Code (Live)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "paste"}
          className={`tab-btn ${activeTab === "paste" ? "active" : ""}`}
          onClick={() => setActiveTab("paste")}
        >
          <ClipboardPaste size={16} />
          Paste BOGO List
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "sample"}
          className={`tab-btn ${activeTab === "sample" ? "active" : ""}`}
          onClick={() => setActiveTab("sample")}
        >
          <Sparkles size={16} />
          Sample Deals
        </button>
      </div>

      {activeTab === "zip" && (
        <div>
          <form className="zip-form" onSubmit={handleZipSubmit}>
            <input
              type="text"
              name="zipCode"
              inputMode="numeric"
              pattern="\d{5}"
              maxLength={5}
              className="input zip-input"
              placeholder="ZIP (e.g. 33101)"
              value={zipInput}
              onChange={(e) => setZipInput(e.target.value.replace(/[^\d]/g, ""))}
              aria-label="5-digit Publix ZIP code"
            />
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || zipInput.length !== 5}
            >
              {loading ? <Loader2 size={16} className="spin" /> : <MapPin size={16} />}
              Fetch Publix BOGOs
            </button>
            <button
              type="button"
              className="btn"
              disabled={loading || zipInput.length !== 5}
              onClick={() => onFetchZip(zipInput, true, activeFlyerId)}
              title="Bypass cache and fetch fresh deals"
            >
              <RefreshCw size={15} />
              Refresh
            </button>
          </form>

          <div className="quick-zips">
            <span>Southeast Publix ZIPs:</span>
            {EXAMPLE_ZIPS.map((preset) => (
              <button
                key={preset.zip}
                type="button"
                className="chip-btn"
                onClick={() => {
                  setZipInput(preset.zip);
                  onFetchZip(preset.zip, false);
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {availableFlyers.length > 1 && (
            <div className="flyer-switcher" role="group" aria-label="Publix circulars">
              <span className="flyer-switcher-label">
                <Newspaper size={14} />
                Circular:
              </span>
              {availableFlyers.map((flyer) => {
                const isActive = flyer.id === activeFlyerId;
                return (
                  <button
                    key={flyer.id}
                    type="button"
                    className={`chip-btn ${isActive ? "active" : ""}`}
                    aria-pressed={isActive}
                    disabled={loading}
                    onClick={() => onFetchZip(zipInput || zipCode, false, flyer.id)}
                  >
                    {flyer.name}
                    {flyer.isSneakPeek ? " · Sneak Peek" : ""}
                    {flyer.validRange ? ` (${flyer.validRange})` : ""}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "paste" && (
        <form onSubmit={handlePasteSubmit} className="stack" style={{ gap: 12 }}>
          <textarea
            className="textarea"
            placeholder={
              "Copy & paste deals directly from publix.com/savings/weekly-ad/bogo or type one item per line:\n\nGreenWise Boneless Skinless Chicken Breasts\nRao's Homemade Marinara Sauce\nBarilla Pasta\nSweet Bell Peppers\nSargento Shredded Mozzarella"
            }
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            aria-label="Paste Publix BOGO deals"
          />
          <div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || pasteText.trim().length < 2}
            >
              <ClipboardPaste size={16} />
              Parse Pasted BOGOs
            </button>
          </div>
        </form>
      )}

      {activeTab === "sample" && (
        <div className="zip-form">
          <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "0.92rem" }}>
            Load 30+ realistic Publix weekly BOGO deals (proteins, produce, pasta, dairy, and pantry staples) to try the menu planner immediately.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            disabled={loading}
            onClick={onLoadSample}
          >
            <Sparkles size={16} />
            Load Sample Publix BOGOs
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <div className="alert-content">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
          <div className="alert-actions">
            <button type="button" className="btn btn-sm" onClick={onLoadSample}>
              Use Sample Deals
            </button>
          </div>
        </div>
      )}

      {notice && !error && (
        <div className="alert alert-warning" role="status">
          <div className="alert-content">
            <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{notice}</span>
          </div>
          <div className="alert-actions">
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setActiveTab("paste")}
            >
              Paste List
            </button>
            <button type="button" className="btn btn-sm btn-primary" onClick={onLoadSample}>
              Load Sample Deals
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
