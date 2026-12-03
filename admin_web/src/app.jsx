import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
const API = "http://localhost:8000";
function Harita(p) {
  useEffect(() => { const L = window.L; if (!L) return; const m = L.map("harita").setView([39, 35], 6); L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(m); (p.araclar || []).forEach(a => L.marker([a.lat, a.lng]).addTo(m).bindPopup(a.plaka)); return () => m.remove(); }, [p.araclar]);
  return React.createElement("div", { id: "harita", style: { height: 380 } });
}
function App() {
  const [tok, setTok] = useState(""); const [tel, setTel] = useState(""); const [sifre, setSifre] = useState(""); const [kod, setKod] = useState(""); const [ozet, setOzet] = useState(null);
  async function giris() { const r = await fetch(API + "/api/giris", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ telefon: tel, sifre: sifre, kod: kod }) }); const j = await r.json(); if (j.token) { setTok(j.token); const o = await fetch(API + "/api/admin/ozet", { headers: { Authorization: "Bearer " + j.token } }); setOzet(await o.json()); } else alert("giris basarisiz"); }
  if (!tok) return React.createElement("div", { style: { padding: 24 } }, React.createElement("h2", null, "Super Admin Girisi (sifre + 2FA)"), React.createElement("input", { placeholder: "telefon", value: tel, onChange: e => setTel(e.target.value) }), React.createElement("br"), React.createElement("input", { placeholder: "sifre", type: "password", value: sifre, onChange: e => setSifre(e.target.value) }), React.createElement("br"), React.createElement("input", { placeholder: "2FA kodu", value: kod, onChange: e => setKod(e.target.value) }), React.createElement("br"), React.createElement("button", { onClick: giris }, "Giris"));
  return React.createElement("div", { style: { padding: 24 } }, React.createElement("h2", null, "Super Admin Paneli"), React.createElement("p", null, "Kullanicilar: " + (ozet ? ozet.kullanicilar : "-") + " Seferler: " + (ozet ? ozet.seferler : "-")), React.createElement(Harita, { araclar: [{ lat: 39.9, lng: 32.8, plaka: "ornek arac 1" }, { lat: 41, lng: 29, plaka: "ornek arac 2" }] }), React.createElement("h3", null, "Denetim Loglari"), React.createElement("ul", null, ((ozet && ozet.loglar) || []).map((l, i) => React.createElement("li", { key: i }, l.zaman + " - " + l.islem))));
}
createRoot(document.getElementById("root")).render(React.createElement(App));