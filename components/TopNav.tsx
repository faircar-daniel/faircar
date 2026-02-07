import Link from "next/link";

export function TopNav() {
  return (
    <div className="nav">
      <div className="brand">
        <span style={{display:"inline-flex", width:28, height:28, borderRadius:10, background:"linear-gradient(180deg,#4da3ff,#3685ff)"}} />
        <span>FairCar</span>
        <span className="pill">MVP</span>
      </div>
      <div style={{display:"flex", gap:10}}>
        <Link className="pill" href="/wizard">Comparar</Link>
        <Link className="pill" href="/#como">Cómo funciona</Link>
      </div>
    </div>
  );
}
