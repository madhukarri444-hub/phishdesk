import React, { useEffect, useMemo, useState } from "react";
import { GITHUB_URL, REPO_URL, STORAGE_KEY } from "./config/constants";
import { downloadCsv } from "./utils/exportCsv";

const SEED = [
  { id: 1, title: "Fake Scholarship KYC Link", text: "Urgent OTP verify at bit.ly/kyc-pay", status: "open" },
  { id: 2, title: "Scholarship KYC OTP Alert", text: "Urgent OTP verify bit.ly/kyc-pay today", status: "open" },
  { id: 3, title: "Hostel Mess Fee QR", text: "Pay UPI immediately to avoid fine", status: "escalated" },
];
const scoreText = (t) => {
  const s = t.toLowerCase(); let sc = 15;
  if (/otp|pin|cvv|password/.test(s)) sc += 35; if (/urgent|immediately|blocked|expire/.test(s)) sc += 20;
  if (/upi|qr|kyc|refund/.test(s)) sc += 15; if (/bit.ly|tinyurl|t.co/.test(s)) sc += 15;
  return Math.min(100, sc);
};
export default function App() {
  const [reports, setReports] = useState(() => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || SEED; } catch { return SEED; } });
  const [title, setTitle] = useState(""); const [text, setText] = useState(""); const [search, setSearch] = useState(""); const [filter, setFilter] = useState("all");
  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(reports)); } catch {} }, [reports]);
  const clustered = useMemo(() => {
    const groups = new Map();
    for (const r of reports) {
      const key = (r.title.toLowerCase().match(/[a-z]{4,}/g) || ["misc"]).slice(0,2).join("-");
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ ...r, score: scoreText(r.title + " " + r.text) });
    }
    return [...groups.entries()];
  }, [reports]);
  const add = (e) => { e.preventDefault(); if (!title.trim()||!text.trim()) return; setReports([{ id: Date.now(), title: title.trim(), text: text.trim(), status: "open" }, ...reports]); setTitle(""); setText(""); };
  const setStatus = (id, status) => setReports(reports.map((r) => r.id === id ? { ...r, status } : r));
  const remove = (id) => setReports(reports.filter((r) => r.id !== id));
  const q = search.trim().toLowerCase();
  return (<div className="wrap">
    <header className="header"><div className="brand"><div className="logo">PD</div><div><h1>PhishDesk</h1><div className="muted">Scam Intake, Cluster Grouping, Search &amp; Moderation Board</div></div></div>
      <div className="row"><button className="btn" onClick={()=>downloadCsv("phishdesk.csv", reports)}>Export CSV</button><a className="btn primary" href={REPO_URL} target="_blank" rel="noreferrer">GitHub ↗</a></div></header>
    <form className="card" onSubmit={add}><h3>Submit Scam Report</h3><div className="grid">
      <input className="input" placeholder="Report title" value={title} onChange={(e)=>setTitle(e.target.value)} />
      <input className="input" placeholder="Message / URL / UPI details" value={text} onChange={(e)=>setText(e.target.value)} />
      <button className="btn primary" type="submit">+ Submit</button>
    </div></form>
    <div className="card"><div className="between"><h3>Clustered Reports</h3><div className="row"><input className="input" placeholder="Search" value={search} onChange={(e)=>setSearch(e.target.value)} />{["all","open","escalated","resolved"].map((f)=><button key={f} className={"btn " + (filter===f?"primary":"")} onClick={()=>setFilter(f)}>{f.toUpperCase()}</button>)}</div></div>
      {clustered.map(([key, list])=>{
        const vis = list.filter((r)=>(filter==="all"||r.status===filter)&&(!q||(r.title+" "+r.text).toLowerCase().includes(q)));
        if (!vis.length) return null;
        return (<div key={key} className="item"><div className="between"><strong>Cluster: {key}</strong><span className="pill warn">{vis.length} reports</span></div>
          {vis.map((r)=><div key={r.id} className="item between"><div><strong>{r.title}</strong> · <span className={"pill " + (r.score>=70?"bad":"warn")}>Risk {r.score}</span> <span className="pill">{r.status}</span><div className="muted">{r.text}</div></div>
            <div className="row"><button className="btn" onClick={()=>setStatus(r.id,"escalated")}>Escalate</button><button className="btn primary" onClick={()=>setStatus(r.id,"resolved")}>Resolve</button><button className="btn danger" onClick={()=>remove(r.id)}>Delete</button></div></div>)}
        </div>);
      })}</div>
    <footer className="footer"><span>PhishDesk · SHORE 5th Edition</span><a href={GITHUB_URL} target="_blank" rel="noreferrer">{GITHUB_URL}</a></footer>
  </div>);
}
