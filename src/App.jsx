import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const SEED = [
  { id: 1, link: "bit.ly/fee-portal", message: "Urgent fee OTP required before account block", verdict: "scam", status: "published" },
  { id: 2, link: "bit.ly/fee-portal", message: "Pay scholarship processing fee via UPI link", verdict: "scam", status: "published" },
  { id: 3, link: "acet.ac.in/notices", message: "Exam timetable circular", verdict: "safe", status: "reviewed" },
];
function analyze(text, link) {
  const s = (text + " " + link).toLowerCase(); const reasons = [];
  if (/otp|pin|password|cvv/.test(s)) reasons.push("Requests OTP/credentials");
  if (/urgent|immediately|block|expire/.test(s)) reasons.push("High-pressure urgency language");
  if (/upi|fee|kyc|refund|lottery/.test(s)) reasons.push("Financial/lure trigger");
  if (/bit.ly|tinyurl|t.co/.test(s)) reasons.push("Shortened redirect URL");
  if (!reasons.length) reasons.push("No high-risk phishing rules triggered");
  return reasons;
}
export default function App() {
  const [reports, setReports] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [link, setLink] = useState(""); const [message, setMessage] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports)); } catch {} }, [reports]);
  const submit = (e) => { e.preventDefault(); if (!message.trim()) return;
    const reasons = analyze(message, link);
    const verdict = reasons.length >= 2 ? "scam" : reasons[0].startsWith("No ") ? "safe" : "suspicious";
    setReports([{ id: Date.now(), link: (link.trim()||"no-link").toLowerCase(), message: message.trim(), verdict, status: verdict==="scam"?"published":"pending" }, ...reports]);
    setLink(""); setMessage("");
  };
  const setVerdict = (id, verdict) => setReports(reports.map((r)=>r.id===id?{...r,verdict,status:verdict==="scam"?"published":"reviewed"}:r));
  const grouped = useMemo(() => {
    const map = new Map();
    for (const r of reports) { const k = r.link || "no-link"; if (!map.has(k)) map.set(k, []); map.get(k).push(r); }
    return [...map.entries()];
  }, [reports]);
  const alerts = reports.filter((r)=>r.verdict==="scam" && r.status==="published");
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">PD</div><div><h1>PhishDesk</h1><div className="muted">Campus Scam Reporting · Rule Checks, Grouping &amp; Alert Board</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("phishdesk.csv", reports)}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <form className="card" onSubmit={submit}><h3>Report Suspicious Message / Link</h3><div className="grid">
      <input className="input" placeholder="Link / domain" value={link} onChange={(e)=>setLink(e.target.value)} />
      <input className="input" placeholder="Suspicious message text" value={message} onChange={(e)=>setMessage(e.target.value)} />
      <button className="btn primary" type="submit">+ Analyze &amp; Report</button>
    </div></form>
    <div className="card"><h3>Public Alert Board (Confirmed Scams)</h3>
      {alerts.length===0 ? <div className="muted">No confirmed scams published.</div> : alerts.map((a)=><div key={a.id} className="item"><span className="pill bad">SCAM ALERT</span> <strong>{a.link}</strong> — {a.message}</div>)}</div>
    <div className="card"><h3>Grouped Reports &amp; Reviewer Verdicts</h3>
      {grouped.map(([k, list])=><div key={k} className="item">
        <div className="between"><strong>Link Group: {k}</strong><span className="pill warn">{list.length} reports</span></div>
        {list.map((r)=>{ const reasons = analyze(r.message, r.link); return (
          <div key={r.id} className="item between"><div><div>{r.message}</div><div className="muted">Rules: {reasons.join(" · ")} · Status: {r.status}</div></div>
            <div className="row">
              {["safe","suspicious","scam"].map((v)=><button key={v} className={"btn " + (r.verdict===v?"primary":"")} onClick={()=>setVerdict(r.id,v)}>{v.toUpperCase()}</button>)}
            </div></div>
        ); })}
      </div>)}</div>
    <footer className="footer"><span>PhishDesk · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}