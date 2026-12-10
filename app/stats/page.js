"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import "./stats.css";

const severityLevels = ["Critical", "Serious", "Moderate", "Minor"];

export default function StatsPage() {
  const [scan, setScan] = useState(null);
  const [loaded, setLoaded] = useState(false);

  // The latest scan is kept in this browser tab; no database is needed.
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("accesslens-latest-scan") || "null");
      if (saved && Array.isArray(saved.findings) && Array.isArray(saved.incomplete)) setScan(saved);
    } catch {
      // A blocked or unavailable browser store is treated like an empty scan.
    }
    setLoaded(true);
  }, []);

  const findings = scan?.findings || [];
  const needsReview = scan?.incomplete?.length || 0;
  const ruleCount = new Set(findings.map((finding) => finding.ruleId).filter(Boolean)).size;
  const severityCounts = severityLevels.map((name) => ({
    name,
    count: findings.filter((finding) => finding.severity === name).length,
  }));
  const scanDate = scan?.scannedAt ? new Date(scan.scannedAt) : null;
  const dateLabel = scanDate && !Number.isNaN(scanDate.getTime()) ? scanDate.toLocaleString() : null;

  return (
    <section className="stats-page" aria-labelledby="stats-title">
      <p className="eyebrow">Scan statistics</p>
      <h1 id="stats-title">Your scan overview.</h1>
      {!loaded ? <p>Loading statistics…</p> : !scan ? (
        <div className="stats-empty">
          <h2>No scan to show yet</h2>
          <p>Run a scan first, then return here for its overview.</p>
          <Link className="stats-action" href="/">Start a scan <span aria-hidden="true">↗</span></Link>
        </div>
      ) : (
        <>
          <p className="stats-target">Results for <strong>{scan.url}</strong>{dateLabel && <> · Scanned {dateLabel}</>}</p>
          <div className="stats-grid" aria-label="Scan totals">
            <div className="stats-card"><span>Detected findings</span><strong>{findings.length}</strong><p>Rule and element combinations</p></div>
            <div className="stats-card"><span>Rules triggered</span><strong>{ruleCount}</strong><p>Different axe-core rules</p></div>
            <div className="stats-card"><span>Needs review</span><strong>{needsReview}</strong><p>Not confirmed violations</p></div>
          </div>
          <section className="stats-panel" aria-labelledby="severity-title">
            <h2 id="severity-title">Findings by severity</h2>
            <p>Each finding is counted once, according to axe-core’s impact rating.</p>
            <ul className="stats-bars">
              {severityCounts.map(({ name, count }) => (
                <li key={name}>
                  <div className="stats-bar-label"><strong>{name}</strong><span>{count}</span></div>
                  <div className="stats-bar-track" aria-hidden="true"><div className="stats-bar-fill" style={{ width: `${findings.length ? count / findings.length * 100 : 0}%` }} /></div>
                </li>
              ))}
            </ul>
            {findings.length === 0 && <p className="stats-zero">No automated violations were found in this scan.</p>}
          </section>
          <p className="stats-note">Automated checks cannot detect every accessibility issue. Items needing review are shown separately and are not included in the severity counts.</p>
          <Link className="stats-action" href="/">← Back to scan</Link>
        </>
      )}
    </section>
  );
}
