import React, { useEffect, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
const SEED = [
  { id: 1, category: "Internship", text: "Pay ?999 registration fee via UPI for SDE Intern.", link: "https://intern-offer.xyz/pay", flags: ["Upfront payment", "Suspicious domain"], status: "scam" },
];
const scan = (txt) => {
  const f = [];
  if (/fee|upi|deposit|?|pay/i.test(txt)) f.push("Upfront payment");
  if (/otp|password|kyc|login/i.test(txt)) f.push("Credential/OTP lure");
  if (/urgent|last chance|blocked/i.test(txt)) f.push("Artificial urgency");
  if (/\.xyz|bit\.ly|tinyurl/i.test(txt)) f.push("Suspicious domain");
  return f;
};
export default function App() {
  const [reports, setReports] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [category, setCategory] = useState("Internship");
  const [text, setText] = useState("");
  const [link, setLink] = useState("");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports)); } catch {} }, [reports]);
  const add = (e) => {
    e.preventDefault(); if (!text.trim()) return;
    setReports([{ id: Date.now(), category, text: text.trim(), link: link.trim() || "?", flags: scan(`${text} ${link}`), status: "pending" }, ...reports]);
    setText(""); setLink("");
  };
  const setStatus = (id, status) => setReports(reports.map((r) => r.id === id ? { ...r, status } : r));
  return (<div className="wrap">
    <header className="between"><div className="row"><div className="logo">PD</div><div><h1 style={{margin:0}}>PhishDesk</h1><div className="muted">Campus Scam Reporting &amp; Alert Board</div></div></div>
      <div className="row"><button className="btn" onClick={()=>setReports(SEED)}>Reset</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ?</a></div></header>
    <form className="card" onSubmit={add}><div className="row">
      <select className="input" style={{maxWidth:160}} value={category} onChange={(e)=>setCategory(e.target.value)}><option>Internship</option><option>Scholarship</option><option>Exam / Portal</option><option>Giveaway</option></select>
      <input className="input" placeholder="Suspicious URL" value={link} onChange={(e)=>setLink(e.target.value)} />
    </div><div className="row" style={{marginTop:8}}><input className="input" placeholder="Paste suspicious message..." value={text} onChange={(e)=>setText(e.target.value)} /><button className="btn primary" type="submit">Scan &amp; Report</button></div></form>
    <section>{reports.map((r)=>(<div key={r.id} className="card">
      <div className="between"><div><span className="pill">{r.status.toUpperCase()}</span> <strong>{r.category}</strong></div><div className="row"><button className="btn" onClick={()=>setStatus(r.id,"safe")}>Safe</button><button className="btn" onClick={()=>setStatus(r.id,"suspicious")}>Suspicious</button><button className="btn primary" onClick={()=>setStatus(r.id,"scam")}>Confirm Scam</button></div></div>
      <p>{r.text}</p><div className="muted">Link: {r.link} ? Flags: {r.flags.length ? r.flags.join(", ") : "None"}</div>
    </div>))}</section>
    <footer className="footer between"><span>PhishDesk ? SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}