"use client";

import { useMemo, useState } from "react";
import { CopyButton, LengthMeter, Panel, SerpPreview, pixelWidth } from "./shared";

const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** Template-based generator (no AI/API needed). */
export function MetaTitleTool() {
  const [keyword, setKeyword] = useState("");
  const [brand, setBrand] = useState("");
  const [location, setLocation] = useState("");
  const [selected, setSelected] = useState("");

  const titles = useMemo(() => {
    const k = cap(keyword.trim());
    if (!k) return [];
    const b = brand.trim();
    const loc = location.trim() ? ` in ${cap(location.trim())}` : "";
    const year = new Date().getFullYear();
    const list = [
      `${k}${loc} | ${b || "Expert Team"}`,
      `Best ${k}${loc} — Get Results Fast`,
      `${k}: The Complete Guide (${year})`,
      `Affordable ${k}${loc} | Free Quote`,
      `Top-Rated ${k}${loc}${b ? ` – ${b}` : ""}`,
      `${k} That Grow Your Business${b ? ` | ${b}` : ""}`,
      `How to Choose ${k}${loc}: ${year} Checklist`,
      `${k}${loc} — Book a Free Consultation`,
    ];
    return [...new Set(list)];
  }, [keyword, brand, location]);

  const current = selected || titles[0] || "";
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] [&>*]:min-w-0">
      <Panel className="space-y-4">
        <div><label htmlFor="mt-k" className="label">Primary keyword *</label><input id="mt-k" value={keyword} onChange={(e) => { setKeyword(e.target.value); setSelected(""); }} className="input" placeholder="e.g. seo services" /></div>
        <div><label htmlFor="mt-b" className="label">Brand name</label><input id="mt-b" value={brand} onChange={(e) => setBrand(e.target.value)} className="input" placeholder="e.g. bestseoserviceprovider" /></div>
        <div><label htmlFor="mt-l" className="label">Location (optional)</label><input id="mt-l" value={location} onChange={(e) => setLocation(e.target.value)} className="input" placeholder="e.g. Mumbai" /></div>
        <div>
          <label htmlFor="mt-edit" className="label">Edit selected title</label>
          <input id="mt-edit" value={current} onChange={(e) => setSelected(e.target.value)} className="input" />
          <div className="mt-2"><LengthMeter value={pixelWidth(current, 20)} min={300} max={580} unit="px" /></div>
        </div>
      </Panel>
      <div className="space-y-4">
        <SerpPreview title={current} description="Your meta description appears here. Keep it compelling and under about 155 characters." url="https://www.example.com › page" />
        <Panel className="p-0">
          {titles.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">Enter a keyword to generate title ideas.</p>
          ) : (
            <ul className="divide-y divide-line">
              {titles.map((t) => (
                <li key={t} className="flex items-center gap-3 p-4">
                  <button type="button" onClick={() => setSelected(t)} className="flex-1 text-left text-[0.95rem] text-ink hover:text-primary-dark">{t}</button>
                  <span className={`text-xs ${t.length > 60 ? "text-red-600" : "text-muted"}`}>{t.length}</span>
                  <CopyButton text={t} label="" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function MetaDescriptionTool() {
  const [keyword, setKeyword] = useState("");
  const [benefit, setBenefit] = useState("");
  const [cta, setCta] = useState("Get a free quote today");
  const [edited, setEdited] = useState("");

  const options = useMemo(() => {
    const k = keyword.trim();
    if (!k) return [];
    const b = benefit.trim() || "proven results and transparent pricing";
    const c = cta.trim().replace(/\.$/, "");
    return [
      `Looking for ${k}? We deliver ${b}. ${c}.`,
      `Expert ${k} with ${b}. Trusted by growing businesses. ${c}.`,
      `Grow faster with professional ${k}. ${cap(b)}. ${c}!`,
      `${cap(k)} made simple: ${b}, clear reporting and no lock-in. ${c}.`,
    ];
  }, [keyword, benefit, cta]);
  const current = edited || options[0] || "";

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] [&>*]:min-w-0">
      <Panel className="space-y-4">
        <div><label htmlFor="md-k" className="label">Primary keyword *</label><input id="md-k" value={keyword} onChange={(e) => { setKeyword(e.target.value); setEdited(""); }} className="input" placeholder="e.g. local seo services" /></div>
        <div><label htmlFor="md-b" className="label">Key benefit</label><input id="md-b" value={benefit} onChange={(e) => { setBenefit(e.target.value); setEdited(""); }} className="input" placeholder="e.g. more calls from Google Maps" /></div>
        <div><label htmlFor="md-c" className="label">Call to action</label><input id="md-c" value={cta} onChange={(e) => { setCta(e.target.value); setEdited(""); }} className="input" /></div>
        <div>
          <label htmlFor="md-edit" className="label">Edit description</label>
          <textarea id="md-edit" rows={3} value={current} onChange={(e) => setEdited(e.target.value)} className="input" />
          <div className="mt-2"><LengthMeter value={current.length} min={120} max={160} /></div>
        </div>
      </Panel>
      <div className="space-y-4">
        <SerpPreview title="Your Page Title | Brand" description={current} url="https://www.example.com › page" />
        <Panel className="p-0">
          {options.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">Enter a keyword to generate descriptions.</p>
          ) : (
            <ul className="divide-y divide-line">
              {options.map((d) => (
                <li key={d} className="flex items-start gap-3 p-4">
                  <button type="button" onClick={() => setEdited(d)} className="flex-1 text-left text-[0.93rem] text-ink hover:text-primary-dark">{d}</button>
                  <span className={`text-xs ${d.length > 160 ? "text-red-600" : "text-muted"}`}>{d.length}</span>
                  <CopyButton text={d} label="" />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
