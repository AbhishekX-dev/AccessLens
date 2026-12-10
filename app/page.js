"use client";

import { useState } from "react";

// Each finding represents one affected element, so its location can be shown.
function Finding({ finding, index, needsReview = false }) {
  const wcag = Array.isArray(finding.wcag) ? finding.wcag : [];
  return (
    <article className="finding">
      <div className="finding-heading">
        <div><p className="finding-number">{needsReview ? "Manual review" : "Finding"} {String(index + 1).padStart(2, "0")}</p><h3>{finding.title}</h3></div>
        <span className="severity">{needsReview ? "Needs review" : finding.severity || "Unknown"}</span>
      </div>
      <p>{finding.description}</p>
      <dl className="details">
        <div><dt>Rule</dt><dd>{finding.ruleId || "—"}</dd></div>
        <div><dt>WCAG</dt><dd>{wcag.length ? wcag.join(", ") : "Not specified by this rule"}</dd></div>
        <div><dt>Element</dt><dd><code>{finding.selector || "Not available"}</code></dd></div>
      </dl>
      {finding.html && <><h4>HTML</h4><pre><code>{finding.html}</code></pre></>}
      {finding.evidence && <><h4>What axe reported</h4><p className="evidence">{finding.evidence}</p></>}
      {finding.helpUrl && <a className="finding-link" href={finding.helpUrl} target="_blank" rel="noreferrer">Read the axe rule guidance <span aria-hidden="true">↗</span></a>}
    </article>
  );
}

export default function Home() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);

  // Send the URL to our server. The server opens the page and runs axe-core.
  async function runScan(event) {
    event.preventDefault();
    setScanning(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.error || "The scan could not be completed.");
      setResult(data);
    } catch (scanError) {
      setError(scanError.message || "The scan could not be completed. Please try again.");
    } finally {
      setScanning(false);
    }
  }

  const findings = result?.findings || [];
  return (
    <>
      <section className="intro" aria-labelledby="page-title">
        <p className="eyebrow">Website accessibility checker</p>
        <h1 id="page-title">Make the web easier for everyone.</h1>
        <p className="intro-text">Check a public webpage for common accessibility issues using automated static analysis.</p>
      </section>

      <section className="scan-card" aria-labelledby="scan-title">
        <div className="section-heading">
          <div><p className="eyebrow">01 / Start here</p><h2 id="scan-title">Scan a webpage</h2></div>
          <span className="engine-label">Powered by axe-core</span>
        </div>
        <form onSubmit={runScan}>
          <label htmlFor="url">Website URL</label>
          <div className="form-row">
            <input id="url" type="url" placeholder="https://example.com" value={url} onChange={(event) => setUrl(event.target.value)} required disabled={scanning} />
            <button type="submit" disabled={scanning}>{scanning ? "Scanning…" : "Run static scan"} <span aria-hidden="true">↗</span></button>
          </div>
          <p className="hint">Enter the full address, including https://. Public webpages only.</p>
        </form>
      </section>

      <div className="status" role="status" aria-live="polite">{scanning && "Opening the page and checking it for accessibility issues. This may take a little while."}</div>
      {error && <div className="error" role="alert"><strong>Scan unsuccessful.</strong> {error}</div>}

      {result && <section className="results" aria-labelledby="results-title">
        <div className="results-heading">
          <div><p className="eyebrow">02 / Scan results</p><h2 id="results-title">Your findings</h2><p className="scanned-url">{result.url}</p></div>
          <div className="result-count"><strong>{findings.length}</strong><span>affected {findings.length === 1 ? "element" : "elements"}</span></div>
        </div>
        <p className="results-note">These are automated checks, not a full accessibility audit. Review the findings and test your webpage manually as well.</p>
        {findings.length === 0 ? <div className="empty"><h3>No automated violations found</h3><p>This does not guarantee that the page is fully accessible; some issues need manual testing.</p></div> :
          <div className="finding-list">{findings.map((finding, index) => <Finding key={`${finding.ruleId || "finding"}-${index}`} finding={finding} index={index} />)}</div>}
        {Array.isArray(result.incomplete) && result.incomplete.length > 0 && <section className="manual-review" aria-labelledby="review-title">
          <h3 id="review-title">Checks needing manual review ({result.incomplete.length})</h3>
          <p className="results-note">These items could not be decided automatically. They are not confirmed violations.</p>
          <div className="finding-list">{result.incomplete.map((finding, index) => <Finding key={`${finding.ruleId || "review"}-${index}`} finding={finding} index={index} needsReview />)}</div>
        </section>}
      </section>}

      <section className="scope" aria-labelledby="scope-title">
        <h2 id="scope-title">What this checks</h2>
        <p>AccessLens opens the page in a browser and runs axe-core rules on the rendered HTML. It can flag issues such as missing labels, missing alternative text, and some contrast problems.</p>
        <p>Dynamic interaction testing and AI-assisted fixes are planned for a later phase.</p>
      </section>
    </>
  );
}
