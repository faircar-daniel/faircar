import Link from "next/link";
import { TopNav } from "../components/TopNav";

export default function Page(){
  return (
    <>
      <TopNav />
      <div className="hero">
        <div className="card">
          <div className="pill">Gratis · Sin marcas · Todo en euros</div>
          <h1 className="h1" style={{marginTop:12}}>
            No compares coches por la letra.<br/>Compáralos por lo que te cuestan de verdad.
          </h1>
          <p className="sub">
            FairCar calcula el <b>coste real mensual</b> según tu uso y la financiación que te ofrecen.
          </p>
          <div style={{display:"flex", gap:10, flexWrap:"wrap"}}>
            <Link className="btn" href="/wizard">Comparar coches</Link>
            <a className="btn secondary" href="#ejemplo">Ver ejemplo real</a>
          </div>
          <div style={{marginTop:14}} className="small">
            Incluye: financiación, energía/combustible, mantenimiento, seguro, impuesto municipal, Auto+ y reventa (estimados y editables).
          </div>
        </div>

        <div className="card">
          <div className="muted" style={{fontWeight:900, marginBottom:8}}>Cómo funciona (3 pasos)</div>
          <ol className="small" style={{margin:0, paddingLeft:18, lineHeight:1.7}}>
            <li>Dinos tu ciudad, km/mes y si cargas en casa.</li>
            <li>Introduce la oferta: precio, meses y TIN o la cuota.</li>
            <li>FairCar te da el coste real mensual y un PDF.</li>
          </ol>
          <div className="toggle" style={{marginTop:14}}>
            <div>
              <div style={{fontWeight:900}}>Transparencia</div>
              <div className="small">Todos los valores son estimaciones <b>editables</b>.</div>
            </div>
            <span className="pill">OK</span>
          </div>
        </div>
      </div>

      <div id="ejemplo" className="card" style={{marginTop:18}}>
        <div className="muted" style={{fontWeight:900, marginBottom:6}}>Ejemplo real</div>
        <div style={{fontSize:18, fontWeight:900, marginBottom:8}}>El coche “barato” no lo era</div>

        <div className="grid">
          <div className="card" style={{padding:14}}>
            <div className="muted" style={{fontWeight:900, marginBottom:8}}>Oferta concesionario</div>
            <div className="small" style={{lineHeight:1.7}}>
              Skoda Scala Montecarlo (gasolina)<br/>
              Precio financiado: <b>24.900 €</b><br/>
              Plazo: <b>120 meses</b><br/>
              Cuota: <b>303,99 € / mes</b>
            </div>
          </div>
          <div className="card" style={{padding:14}}>
            <div className="muted" style={{fontWeight:900, marginBottom:8}}>Resultado FairCar (ejemplo)</div>
            <div className="small" style={{lineHeight:1.7}}>
              Coste real mensual Skoda: <b>~514 € / mes</b><br/>
              Eléctrico equivalente: <b>~257 € / mes</b><br/><br/>
              <b>Conclusión:</b> la cuota no importa. El coste real sí.
            </div>
          </div>
        </div>

        <div className="small" style={{marginTop:10}}>
          Aviso: es una estimación editable. Los precios pueden variar; la lógica económica no.
        </div>
      </div>
    </>
  );
}
