import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";
const SEED = [
  { id: 1, category: "Internship", text: "Pay ?999 registration fee via UPI to confirm your SDE offer.", link: "https://intern-offer.xyz/pay", flags: ["Upfront payment", "Suspicious domain"], score: 65, status: "scam" },
  { id: 2, category: "Scholarship", text: "Urgent! Submit OTP and bank KYC to release scholarship today.", link: "http://bit.ly/claim-grant", flags: ["OTP / Credential lure", "Artificial urgency", "Shortened link"], score: 90, status: "scam" },
];
const scan = (txt) => {
  const f = []; let s = 10;
  if (/fee|upi|deposit|?|pay|refund/i.test(txt)) { f.push("Upfront payment"); s += 35; }
  if (/otp|password|kyc|login|pin/i.test(txt)) { f.push("OTP / Credential lure"); s += 35; }
  if (/urgent|last chance|blocked|today|immediately/i.test(txt)) { f.push("Artificial urgency"); s += 20; }
  if (/\.xyz|\.top|\.click/i.test(txt)) { f.push("Suspicious domain"); s += 25; }
  if (/bit\.ly|tinyurl|t\.co/i.test(txt)) { f.push("Shortened link"); s += 20; }
  return { flags: f, score: Math.min(100, s) };
};
export default function App() {
  const [reports, setReports] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [cat, setCat] = useState("Internship");
  const [link, setLink] = useState("");
  const [text, setText] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports)); } catch {} }, [reports]);
  const add = (e) => {
    e.preventDefault(); if (!text.trim()) return;
    const { flags, score } = scan(`${text} ${link}`);
    setReports([{ id: Date.now(), category: cat, text: text.trim(), link: link.trim() || "?", flags, score, status: score >= 60 ? "suspicious" : "pending" }, ...reports]);
    setText(""); setLink("");
  };
  const setStatus = (id, status) => setReports(reports.map((r) => r.id === id ? { ...r, status } : r));
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">PD</div><div><h1>PhishDesk</h1><div className="muted">Campus Scam Intake, Risk Scoring &amp; Moderation Board</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("phishdesk.csv", reports)}>Export CSV</button><button className="btn" onClick={()=>setReports(SEED)}>Reset</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    <section className="kpis">
      <div className="kpi"><div className="label">Total Reports</div><h2>{reports.length}</h2></div>
      <div className="kpi"><div className="label">Confirmed Scams</div><h2>{reports.filter((r)=>r.status==="scam").length}</h2></div>
      <div className="kpi"><div className="label">Avg Risk Score</div><h2>{reports.length ? Math.round(reports.reduce((a,b)=>a+b.score,0)/reports.length) : 0}%</h2></div>
    </section>
    <form className="card" onSubmit={add}><h3>Scan Suspicious Message or Link</h3><div className="two">
      <select className="input" value={cat} onChange={(e)=>setCat(e.target.value)}><option>Internship</option><option>Scholarship</option><option>Exam Portal</option><option>Giveaway</option></select>
      <input className="input" placeholder="Suspicious URL (optional)" value={link} onChange={(e)=>setLink(e.target.value)} />
    </div><textarea className="input" rows="3" style={{width:"100%",marginTop:8}} placeholder="Paste message text to scan for phishing heuristics..." value={text} onChange={(e)=>setText(e.target.value)} /><button className="btn primary" style={{marginTop:10}} type="submit">Scan &amp; Submit Report</button></form>
    {reports.map((r)=>(<div key={r.id} className="card"><div className="between"><div><span className={`pill ${r.status==="scam"?"bad":r.status==="safe"?"ok":"warn"}`}>{r.status.toUpperCase()}</span> <strong>{r.category}</strong> ? Risk <strong>{r.score}%</strong></div>
      <div className="row"><button className="btn" onClick={()=>setStatus(r.id,"safe")}>Safe</button><button className="btn" onClick={()=>setStatus(r.id,"suspicious")}>Suspicious</button><button className="btn danger" onClick={()=>setStatus(r.id,"scam")}>Confirm Scam</button></div></div>
      <p style={{margin:"10px 0 6px"}}>{r.text}</p><div className="muted">URL: {r.link} ? Flags: {r.flags.length ? r.flags.join(" ? ") : "None detected"}</div><div className="bar"><div style={{width:`${r.score}%`}} /></div>
    </div>))}
    <footer className="footer"><span>PhishDesk ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}