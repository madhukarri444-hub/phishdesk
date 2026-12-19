import React, { useMemo, useState } from "react";
import { Badge, BarChart, Shell, Stat, downloadCsv, nowTime, readSmallImage, uid, useStore } from "./ui.jsx";

function extractUrl(text, explicit) {
  if (explicit && explicit.trim()) return explicit.trim();
  const m = String(text || "").match(/((?:https?:\/\/)?(?:www\.)?[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s),;]*)?)/i);
  return m ? m[1] : "";
}
function normalizeUrl(raw) {
  if (!raw) return "no-link";
  return raw.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[),;.?#].*$/, "").replace(/\/+$/, "");
}
function analyze(message, link) {
  const txt = `${message} ${link}`.toLowerCase();
  const flags = [];
  if (/urgent|immediately|24\s*hour|final warning|act now|limited seats/.test(txt)) flags.push({ label: "Urgency pressure", reason: "Creates panic to skip verification.", w: 2 });
  if (/fee|upi|pay\s*rs|deposit|processing charge|registration charge/.test(txt)) flags.push({ label: "Upfront payment ask", reason: "Real scholarships/internships rarely ask for UPI fees.", w: 3 });
  if (/otp|password|cvv|bank account|verify account|pin/.test(txt)) flags.push({ label: "Credential/OTP request", reason: "Targets banking or login secrets.", w: 4 });
  if (/bit\.ly|tinyurl|rb\.gy|is\.gd|t\.co/.test(txt)) flags.push({ label: "Shortened link", reason: "Masks the real destination domain.", w: 2 });
  if (/\.(xyz|top|click|tk|ml|zip)(\/|$|\s)/.test(txt)) flags.push({ label: "High-risk TLD", reason: "Domain ending frequently abused for phishing.", w: 2 });
  if (/guaranteed job|work from home.*5000|congratulations you won|selected without interview/.test(txt)) flags.push({ label: "Too-good-to-be-true claim", reason: "Classic bait pattern used in campus scams.", w: 3 });
  const score = flags.reduce((s, f) => s + f.w, 0);
  const risk = score >= 6 ? "HIGH" : score >= 3 ? "MEDIUM" : "LOW";
  const advice = risk === "HIGH" ? "Do not click or pay. Escalate to placement/admin cell and publish alert." : risk === "MEDIUM" ? "Verify sender email domain directly through the official campus portal." : "No strong heuristic flags detected, still verify sender identity manually.";
  return { flags, score, risk, advice };
}

const SEED = [
  { id: "PD-101", reporter: "Student A", category: "Internship", message: "Urgent! Pay Rs 499 registration fee via UPI at bit.ly/intern-seat within 24 hours.", rawLink: "bit.ly/intern-seat", normLink: "bit.ly/intern-seat", shot: "", flags: analyze("Urgent! Pay Rs 499 registration fee via UPI at bit.ly/intern-seat within 24 hours.", "bit.ly/intern-seat").flags, verdict: "scam", note: "Confirmed impersonation link.", day: "Day 1", time: "09:10" },
  { id: "PD-102", reporter: "Student B", category: "Internship", message: "Same UPI fee offer bit.ly/intern-seat", rawLink: "bit.ly/intern-seat", normLink: "bit.ly/intern-seat", shot: "", flags: analyze("Same UPI fee offer bit.ly/intern-seat", "bit.ly/intern-seat").flags, verdict: "scam", note: "Grouped with PD-101.", day: "Day 1", time: "09:42" },
  { id: "PD-103", reporter: "Student C", category: "Scholarship", message: "Verify your bank account OTP on merit-award.xyz", rawLink: "merit-award.xyz", normLink: "merit-award.xyz", shot: "", flags: analyze("Verify your bank account OTP on merit-award.xyz", "merit-award.xyz").flags, verdict: "pending", note: "", day: "Day 2", time: "10:15" }
];
const QUIZ = [
  { q: "An internship WhatsApp asks for Rs 500 refundable UPI deposit before interview.", opts: ["Pay quickly", "Verify via placement cell & report"], ans: 1, exp: "Legitimate recruiters generally do not charge UPI deposits for interviews." },
  { q: "A scholarship mail gives a shortened bit.ly link asking for your bank OTP.", opts: ["Share OTP once", "Flag as phishing / never share OTP"], ans: 1, exp: "No official scholarship team needs your bank OTP." },
  { q: "Circular appears on the official university portal from your HOD.", opts: ["Cross-check portal if unsure", "Always pay fee first"], ans: 0, exp: "Official portals and department contacts are reliable verification paths." },
  { q: "Message claims 'selected without interview, reply in 1 hour'.", opts: ["Treat as bait & check domain", "Send ID proofs immediately"], ans: 0, exp: "Urgency plus unrealistic promises are standard phishing cues." }
];

export default function App() {
  const [reports, setReports] = useStore("shore_phishdesk_v3", SEED);
  const [tab, setTab] = useState("alerts");
  const [repName, setRepName] = useState("");
  const [cat, setCat] = useState("Internship");
  const [msg, setMsg] = useState("");
  const [link, setLink] = useState("");
  const [shot, setShot] = useState("");
  const [trackId, setTrackId] = useState("");
  const [notes, setNotes] = useState({});
  const [quizAns, setQuizAns] = useState({});

  // Linkless reports get their own unique groupKey so verdicts never leak across unrelated reports
  const groups = useMemo(() => {
    const map = {};
    reports.forEach((r) => {
      const k = r.normLink === "no-link" ? `no-link:${r.id}` : r.normLink;
      if (!map[k]) map[k] = { key: k, display: r.normLink === "no-link" ? `No link (${r.id})` : r.normLink, items: [], verdict: r.verdict };
      map[k].items.push(r);
      if (r.verdict === "scam") map[k].verdict = "scam";
    });
    return Object.values(map).sort((a, b) => b.items.length - a.items.length);
  }, [reports]);

  const ai = analyze(msg, extractUrl(msg, link));

  const submit = (e) => {
    e.preventDefault();
    if (!msg.trim()) return;
    const rawLink = extractUrl(msg, link);
    const id = `PD-${101 + reports.length}`;
    const res = analyze(msg, rawLink);
    setReports((all) => [{ id, reporter: repName.trim() || "Anonymous", category: cat, message: msg.trim(), rawLink, normLink: normalizeUrl(rawLink), shot, flags: res.flags, verdict: "pending", note: "", day: "Today", time: nowTime() }, ...all]);
    setRepName(""); setMsg(""); setLink(""); setShot(""); setTrackId(id); setTab("track");
  };

  const setGroupVerdict = (groupKey, verdict) => {
    const note = (notes[groupKey] || "").trim();
    setReports((all) => all.map((r) => {
      const rk = r.normLink === "no-link" ? `no-link:${r.id}` : r.normLink;
      return rk === groupKey ? { ...r, verdict, note: note || r.note } : r;
    }));
  };

  const tracked = trackId.trim() ? reports.find((r) => r.id.toLowerCase() === trackId.trim().toLowerCase()) : null;
  const catData = ["Internship", "Fee", "Scholarship", "Other"].map((c) => ({ label: c, value: reports.filter((r) => r.category === c).length }));
  const verdictData = ["pending", "safe", "suspicious", "scam"].map((v) => ({ label: v, value: reports.filter((r) => r.verdict === v).length, color: v === "scam" ? "#dc2626" : v === "safe" ? "#059669" : "#d97706" }));
  const dayData = [...new Set(reports.map((r) => r.day || "Today"))].map((d) => ({ label: d, value: reports.filter((r) => (r.day || "Today") === d).length }));
  const quizScore = QUIZ.reduce((s, q, i) => s + (quizAns[i] === q.ans ? 1 : 0), 0);

  return (
    <Shell title="PhishDesk" subtitle="Campus Scam Reporting & Public Alert Board" repo="phishdesk" live="phishdesk-six.vercel.app">
      <div className="grid g4" style={{ marginBottom: 14 }}>
        <Stat label="Reports" value={reports.length} />
        <Stat label="Clusters" value={groups.length} tone="info" />
        <Stat label="Confirmed Scams" value={reports.filter((r) => r.verdict === "scam").length} tone="bad" />
        <Stat label="Pending Review" value={reports.filter((r) => r.verdict === "pending").length} tone="warn" />
      </div>

      <div className="row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          {[["alerts", "Public Alert Board"], ["submit", "Submit & Analysis"], ["review", "Reviewer Queue"], ["track", "Track & Quiz"]].map(([k, l]) => (
            <button key={k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>
          ))}
        </div>
        <button onClick={() => downloadCsv("phishdesk-reports.csv", reports.map((r) => ({ id: r.id, category: r.category, link: r.normLink, verdict: r.verdict, flags: r.flags.map((f) => f.label).join("; ") })))}>Export CSV</button>
      </div>

      {tab === "alerts" && (
        <div className="col" style={{ gap: 14 }}>
          <div className="card col">
            <h2>Confirmed Scam Alert Board (Scam Verdicts Only)</h2>
            {groups.filter((g) => g.verdict === "scam").map((g) => (
              <div key={g.key} className="alert bad" style={{ marginBottom: 4 }}>
                <div className="row" style={{ justifyContent: "space-between" }}><strong>{g.display}</strong><Badge text={`${g.items.length} report(s)`} tone="bad" /></div>
                <div style={{ fontSize: "0.83rem", marginTop: 4 }}>{g.items[0].message}</div>
                <div className="muted" style={{ marginTop: 4 }}>Note: {g.items[0].note || "Confirmed scam - avoid clicking or paying."}</div>
              </div>
            ))}
            {!groups.some((g) => g.verdict === "scam") && <span className="muted">No confirmed scams published.</span>}
          </div>
          <div className="grid g3">
            <div className="card"><h2>By Category</h2><BarChart data={catData} /></div>
            <div className="card"><h2>By Verdict</h2><BarChart data={verdictData} /></div>
            <div className="card"><h2>By Day</h2><BarChart data={dayData} /></div>
          </div>
        </div>
      )}

      {tab === "submit" && (
        <form className="card col" onSubmit={submit}>
          <h2>Submit Suspicious Message, Link or Screenshot</h2>
          <div className="row">
            <label>Alias (optional)<input value={repName} onChange={(e) => setRepName(e.target.value)} placeholder="Anonymous" /></label>
            <label style={{ maxWidth: 180 }}>Category<select value={cat} onChange={(e) => setCat(e.target.value)}><option>Internship</option><option>Fee</option><option>Scholarship</option><option>Other</option></select></label>
          </div>
          <label>Message Text<textarea required value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Paste WhatsApp / SMS / email content" /></label>
          <div className="row">
            <label>Suspicious Link (auto-detected)<input value={link} onChange={(e) => setLink(e.target.value)} placeholder="bit.ly/example" /></label>
            <label>Screenshot Upload (optional)<input type="file" accept="image/*" onChange={async (e) => setShot(await readSmallImage(e.target.files?.[0]))} /></label>
          </div>
          {shot && <img src={shot} alt="Screenshot preview" className="thumb" />}
          {msg.trim() && (
            <div className={`alert ${ai.risk === "HIGH" ? "bad" : ai.risk === "MEDIUM" ? "warn" : "ok"}`} style={{ marginBottom: 0 }}>
              <strong>Local Heuristic Analysis (simulated AI-assisted check - no API key): Risk {ai.risk} (Score {ai.score})</strong>
              <div style={{ marginTop: 4 }}>{ai.advice}</div>
              {ai.flags.length > 0 && <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>{ai.flags.map((f, i) => <li key={i}><strong>{f.label}:</strong> {f.reason}</li>)}</ul>}
            </div>
          )}
          <button className="pri" type="submit">Submit Report</button>
        </form>
      )}

      {tab === "review" && (
        <div className="card col">
          <h2>Grouped Link Clusters (Linkless Reports Isolated)</h2>
          {groups.map((g) => (
            <div key={g.key} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12 }}>
              <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                <strong>{g.display} ({g.items.length} report{g.items.length > 1 ? "s" : ""})</strong>
                <Badge text={g.verdict} tone={g.verdict === "scam" ? "bad" : g.verdict === "safe" ? "ok" : "warn"} />
              </div>
              <div style={{ fontSize: "0.84rem", marginBottom: 6 }}>{g.items.map((x) => x.id).join(", ")} - {g.items[0].message}</div>
              {g.items.find((x) => x.shot)?.shot && <img src={g.items.find((x) => x.shot).shot} alt="Evidence" className="thumb" />}
              <div className="row" style={{ margin: "8px 0" }}>{g.items[0].flags.map((f, i) => <Badge key={i} text={f.label} tone="warn" />)}</div>
              <div className="row">
                <input placeholder="Reviewer verdict note" value={notes[g.key] || ""} onChange={(e) => setNotes({ ...notes, [g.key]: e.target.value })} />
                <button className="sm ok" onClick={() => setGroupVerdict(g.key, "safe")}>Safe</button>
                <button className="sm warn" onClick={() => setGroupVerdict(g.key, "suspicious")}>Suspicious</button>
                <button className="sm bad" onClick={() => setGroupVerdict(g.key, "scam")}>Scam (Alert Board)</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "track" && (
        <div className="grid g2">
          <div className="card col">
            <h2>Track Report Status</h2>
            <input placeholder="Enter Report ID (e.g. PD-101)" value={trackId} onChange={(e) => setTrackId(e.target.value)} />
            {tracked ? (
              <div className="alert info" style={{ marginBottom: 0 }}>
                <strong>{tracked.id}</strong> | Verdict: <Badge text={tracked.verdict} tone={tracked.verdict === "scam" ? "bad" : tracked.verdict === "safe" ? "ok" : "warn"} />
                <div className="muted" style={{ marginTop: 4 }}>Link: {tracked.normLink} | Note: {tracked.note || "Pending review"}</div>
              </div>
            ) : <span className="muted">IDs: {reports.slice(0, 6).map((r) => r.id).join(", ")}</span>}
          </div>
          <div className="card col">
            <div className="row" style={{ justifyContent: "space-between" }}><h2 style={{ margin: 0 }}>Scam Awareness Quiz</h2><Badge text={`Score ${quizScore}/${QUIZ.length}`} tone="info" /></div>
            {QUIZ.map((q, qi) => (
              <div key={qi} style={{ borderBottom: "1px solid #e2e8f0", paddingBottom: 8 }}>
                <div style={{ fontSize: "0.84rem", fontWeight: 600, marginBottom: 4 }}>{qi + 1}. {q.q}</div>
                <div className="row">{q.opts.map((op, oi) => <button key={oi} className="sm" onClick={() => setQuizAns({ ...quizAns, [qi]: oi })}>{op}</button>)}</div>
                {quizAns[qi] !== undefined && (
                  <div className="muted" style={{ marginTop: 4 }}>
                    <Badge text={quizAns[qi] === q.ans ? "Correct" : "Try again"} tone={quizAns[qi] === q.ans ? "ok" : "bad"} /> {q.exp}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </Shell>
  );
}