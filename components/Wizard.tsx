"use client";
import { useMemo, useState } from "react";
import { CATALOG } from "../lib/models";
import { computeFairCar, annuityPayment } from "../lib/calc";
import jsPDF from "jspdf";

type Step = 1|2|3|4|5|6;

function eur(n:number){
  return new Intl.NumberFormat("es-ES",{style:"currency",currency:"EUR", maximumFractionDigits:0}).format(n);
}

function clamp(n:number, min:number, max:number){
  return Math.min(max, Math.max(min, n));
}

// Roughly infer monthly rate from PV, n, pmt (binary search). Returns nominal annual (TIN) percentage.
function inferTinFromPayment(principal:number, months:number, payment:number){
  if (principal <= 0 || months <= 0 || payment <= 0) return 0;
  // if payment is too small to ever amortize at any reasonable rate, return 0
  if (payment * months < principal) return 0;
  let lo = 0.0;      // 0% monthly
  let hi = 0.03;     // 3% monthly (~42% annual) upper bound for search
  for (let i=0;i<60;i++){
    const mid = (lo+hi)/2;
    const p = principal * mid / (1 - Math.pow(1+mid, -months));
    if (p > payment) hi = mid;
    else lo = mid;
  }
  const monthly = (lo+hi)/2;
  const tinAnnual = monthly * 12 * 100;
  return Math.round(tinAnnual*100)/100;
}

export default function Wizard(){
  const [step, setStep] = useState<Step>(1);

  // Usage
  const [city, setCity] = useState("Sevilla");
  const [hasHomeCharger, setHasHomeCharger] = useState(true);
  const [kmPerMonth, setKmPerMonth] = useState(1200);

  // Mix (auto-sum)
  const [pctCity, setPctCity] = useState(75);
  const [pctRoad, setPctRoad] = useState(15);
  const pctLong = useMemo(()=> clamp(100 - pctCity - pctRoad, 0, 100), [pctCity, pctRoad]);

  // Long trips
  const [hasLongTrips, setHasLongTrips] = useState(false);
  const [longTripsPerYearKm, setLongTripsPerYearKm] = useState(0);

  // Cars
  const [modelA, setModelA] = useState("tesla-model-3");
  const [modelB, setModelB] = useState("citroen-c3-ice");

  // Finance mode: either TIN or cuota
  const [modeA, setModeA] = useState<"TIN"|"PMT">("TIN");
  const [modeB, setModeB] = useState<"TIN"|"PMT">("TIN");

  // A inputs
  const [priceA, setPriceA] = useState(37900);
  const [monthsA, setMonthsA] = useState(84);
  const [tinA, setTinA] = useState(0.99);
  const [pmtA, setPmtA] = useState<number>(Math.round(annuityPayment(37900, 0.99, 84)*100)/100);
  const [autoA, setAutoA] = useState(true);
  const [autoANet, setAutoANet] = useState(5600);

  // B inputs (preset to your real example)
  const [priceB, setPriceB] = useState(24900);
  const [monthsB, setMonthsB] = useState(120);
  const [tinB, setTinB] = useState(7.8);
  const [pmtB, setPmtB] = useState(303.99);
  const [autoB, setAutoB] = useState(false);
  const [autoBNet, setAutoBNet] = useState(0);

  const usage = useMemo(()=>({
    city,
    kmPerMonth: Number(kmPerMonth),
    hasHomeCharger,
    pctCity: Number(pctCity),
    pctRoad: Number(pctRoad),
    pctLong: Number(pctLong),
    longTripsPerYearKm: hasLongTrips ? Number(longTripsPerYearKm) : 0,
  }), [city, kmPerMonth, hasHomeCharger, pctCity, pctRoad, pctLong, hasLongTrips, longTripsPerYearKm]);

  const modelObjA = useMemo(()=> CATALOG.find(m=>m.id===modelA)!, [modelA]);
  const modelObjB = useMemo(()=> CATALOG.find(m=>m.id===modelB)!, [modelB]);

  // Decide finance inputs based on mode
  const financeA = useMemo(()=>{
    const price = Number(priceA);
    const months = Number(monthsA);
    if (modeA === "PMT") {
      const payment = Number(pmtA);
      const inferredTin = inferTinFromPayment(price, months, payment);
      return { priceEur: price, months, tinPct: inferredTin, monthlyPaymentEur: payment };
    }
    const tin = Number(tinA);
    const payment = annuityPayment(price, tin, months);
    return { priceEur: price, months, tinPct: tin, monthlyPaymentEur: undefined };
  }, [modeA, priceA, monthsA, tinA, pmtA]);

  const financeB = useMemo(()=>{
    const price = Number(priceB);
    const months = Number(monthsB);
    if (modeB === "PMT") {
      const payment = Number(pmtB);
      const inferredTin = inferTinFromPayment(price, months, payment);
      return { priceEur: price, months, tinPct: inferredTin, monthlyPaymentEur: payment };
    }
    const tin = Number(tinB);
    const payment = annuityPayment(price, tin, months);
    return { priceEur: price, months, tinPct: tin, monthlyPaymentEur: undefined };
  }, [modeB, priceB, monthsB, tinB, pmtB]);

  const resultA = useMemo(()=> computeFairCar(usage, {
    model: modelObjA,
    condition: "NEW",
    finance: financeA,
    autoPlus: { enabled: autoA, netAidEur: Number(autoANet) },
  }), [usage, modelObjA, financeA, autoA, autoANet]);

  const resultB = useMemo(()=> computeFairCar(usage, {
    model: modelObjB,
    condition: "NEW",
    finance: financeB,
    autoPlus: { enabled: autoB, netAidEur: Number(autoBNet) },
  }), [usage, modelObjB, financeB, autoB, autoBNet]);

  const winner = useMemo(()=>{
    if (resultA.realCostMonthly < resultB.realCostMonthly) return "A";
    if (resultB.realCostMonthly < resultA.realCostMonthly) return "B";
    return "TIE";
  }, [resultA.realCostMonthly, resultB.realCostMonthly]);

  function next(){ setStep(s => (Math.min(6, (s+1)) as Step)); }
  function back(){ setStep(s => (Math.max(1, (s-1)) as Step)); }

  function downloadPdf(){
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text("Informe FairCar", 14, 18);
    doc.setFontSize(11);
    doc.text(`Ciudad: ${city} | Km/mes: ${kmPerMonth} | Carga en casa: ${hasHomeCharger ? "Sí" : "No"}`, 14, 28);
    doc.text(`Uso: ${pctCity}% ciudad / ${pctRoad}% carretera / ${pctLong}% viajes`, 14, 35);
    if (hasLongTrips) doc.text(`Viajes largos (km/año): ${longTripsPerYearKm}`, 14, 42);

    let y = 54;
    const block = (title:string, modelName:string, r:any, fin:any)=>{
      doc.setFontSize(13); doc.text(title, 14, y); y+=7;
      doc.setFontSize(11); doc.text(modelName, 14, y); y+=6;
      doc.text(`Coste real mensual: ${eur(r.realCostMonthly)}`, 14, y); y+=6;
      doc.text(`Total pagado/mes: ${eur(r.totalPaidMonthly)}`, 14, y); y+=6;
      doc.text(`Reventa estimada: ${eur(r.resaleEur)}`, 14, y); y+=6;
      doc.text(`Financiación: ${fin.months} meses | TIN aprox: ${fin.tinPct.toFixed(2)}%`, 14, y); y+=6;
      doc.text(`Desglose: Cuota ${eur(r.monthlyPayment)} · Energía ${eur(r.energyMonthly)} · Mant ${eur(r.maintenanceMonthly)} · Seguro ${eur(r.insuranceMonthly)} · Imp ${eur(r.taxMonthly)}`, 14, y); y+=10;
    };

    block("Coche A", `${modelObjA.brand} ${modelObjA.name}`, resultA, financeA);
    block("Coche B", `${modelObjB.brand} ${modelObjB.name}`, resultB, financeB);

    doc.setFontSize(13);
    doc.text("Conclusión", 14, y); y+=7;
    doc.setFontSize(12);
    const msg = winner === "A" ? `Te sale más a cuenta: ${modelObjA.brand} ${modelObjA.name}` :
                winner === "B" ? `Te sale más a cuenta: ${modelObjB.brand} ${modelObjB.name}` :
                "Empate técnico (mismo coste real mensual).";
    doc.text(msg, 14, y);

    doc.save("Informe_FairCar.pdf");
  }

  function StepBar(){
    return (
      <div className="stepper">
        {[1,2,3,4,5,6].map(n=>(
          <div key={n} className={"step " + (step===n ? "active":"")}>Paso {n}</div>
        ))}
      </div>
    );
  }

  function FinanceInputs({ kind }: { kind: "A" | "B" }) {
    const isA = kind==="A";
    const mode = isA ? modeA : modeB;
    const setMode = isA ? setModeA : setModeB;

    const price = isA ? priceA : priceB;
    const setPrice = isA ? setPriceA : setPriceB;

    const months = isA ? monthsA : monthsB;
    const setMonths = isA ? setMonthsA : setMonthsB;

    const tin = isA ? tinA : tinB;
    const setTin = isA ? setTinA : setTinB;

    const pmt = isA ? pmtA : pmtB;
    const setPmt = isA ? setPmtA : setPmtB;

    const auto = isA ? autoA : autoB;
    const setAuto = isA ? setAutoA : setAutoB;

    const autoNet = isA ? autoANet : autoBNet;
    const setAutoNet = isA ? setAutoANet : setAutoBNet;

    return (
      <>
        <div className="field">
          <label>Modelo</label>
          <select value={isA ? modelA : modelB} onChange={e=> (isA ? setModelA : setModelB)(e.target.value)}>
            {CATALOG.map(m => <option key={m.id} value={m.id}>{m.brand} {m.name} ({m.powertrain})</option>)}
          </select>
        </div>

        <div className="row">
          <div className="field">
            <label>Precio del coche (€)</label>
            <input type="number" value={price} onChange={e=>setPrice(Number(e.target.value))} />
          </div>
          <div className="field">
            <label>Meses</label>
            <input type="number" value={months} onChange={e=>setMonths(Number(e.target.value))} />
          </div>
        </div>

        <div className="toggle" style={{marginTop:6}}>
          <div>
            <div style={{fontWeight:900}}>¿Qué tienes?</div>
            <div className="small">Elige si te han dado TIN o solo la cuota.</div>
          </div>
          <select value={mode} onChange={e=>setMode(e.target.value as any)} style={{maxWidth:170}}>
            <option value="TIN">Tengo TIN</option>
            <option value="PMT">Tengo cuota</option>
          </select>
        </div>

        {mode==="TIN" ? (
          <div className="row">
            <div className="field">
              <label>TIN (%)</label>
              <input type="number" step="0.01" value={tin} onChange={e=>setTin(Number(e.target.value))} />
              <div className="small">Si no lo sabes, cambia a “Tengo cuota”.</div>
            </div>
            <div className="field">
              <label>Cuota estimada</label>
              <input value={eur(annuityPayment(Number(price), Number(tin), Number(months)))} readOnly />
              <div className="small">Calculada a partir del TIN.</div>
            </div>
          </div>
        ) : (
          <div className="row">
            <div className="field">
              <label>Cuota mensual (€)</label>
              <input type="number" step="0.01" value={pmt} onChange={e=>setPmt(Number(e.target.value))} />
              <div className="small">Introduce la letra exacta.</div>
            </div>
            <div className="field">
              <label>TIN aproximado</label>
              <input value={inferTinFromPayment(Number(price), Number(months), Number(pmt)).toFixed(2) + " %"} readOnly />
              <div className="small">Estimación a partir de cuota, precio y meses.</div>
            </div>
          </div>
        )}

        <div className="row">
          <div className="field">
            <label>Ayuda Auto+ neta (€)</label>
            <input type="number" value={autoNet} onChange={e=>setAutoNet(Number(e.target.value))} />
            <div className="small">Neto (tras impuestos). Editable.</div>
          </div>
          <div className="field">
            <label>Aplicar Auto+</label>
            <select value={auto ? "yes":"no"} onChange={e=>setAuto(e.target.value==="yes")}>
              <option value="no">No</option>
              <option value="yes">Sí</option>
            </select>
            <div className="small">Si no aplica, pon “No”.</div>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="card">
      <StepBar />

      {step===1 && (
        <>
          <h2 style={{margin:"0 0 6px"}}>¿Cómo usas el coche?</h2>
          <p className="sub">Si no lo sabes exacto, pon una estimación.</p>
          <div className="field">
            <label>Ciudad</label>
            <input value={city} onChange={e=>setCity(e.target.value)} placeholder="Sevilla" />
          </div>
          <div className="row">
            <div className="field">
              <label>Kilómetros al mes</label>
              <input type="number" value={kmPerMonth} onChange={e=>setKmPerMonth(Number(e.target.value))} />
            </div>
            <div className="field">
              <label>¿Cargas en casa?</label>
              <select value={hasHomeCharger ? "yes":"no"} onChange={e=>setHasHomeCharger(e.target.value==="yes")}>
                <option value="yes">Sí</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>

          <div style={{display:"flex", justifyContent:"space-between", marginTop:10}}>
            <span />
            <button className="btn" onClick={next}>Siguiente</button>
          </div>
        </>
      )}

      {step===2 && (
        <>
          <h2 style={{margin:"0 0 6px"}}>¿Dónde haces esos kilómetros?</h2>
          <p className="sub">La suma se ajusta sola.</p>

          <div className="grid">
            <div className="field">
              <label>Ciudad (%)</label>
              <input type="number" value={pctCity} onChange={e=>setPctCity(clamp(Number(e.target.value), 0, 100))} />
            </div>
            <div className="field">
              <label>Carretera (%)</label>
              <input type="number" value={pctRoad} onChange={e=>setPctRoad(clamp(Number(e.target.value), 0, 100))} />
            </div>
            <div className="kpi">
              <div className="muted">Viajes largos</div>
              <div className="v">{pctLong}%</div>
              <div className="small">Se calcula automáticamente (100 − ciudad − carretera).</div>
            </div>
            <div className="kpi">
              <div className="muted">Suma</div>
              <div className="v">{pctCity + pctRoad + pctLong}%</div>
              <div className="small">Si pasas de 100, baja ciudad o carretera.</div>
            </div>
          </div>

          <div style={{display:"flex", justifyContent:"space-between", marginTop:10}}>
            <button className="btn secondary" onClick={back}>Atrás</button>
            <button className="btn" onClick={next}>Siguiente</button>
          </div>
        </>
      )}

      {step===3 && (
        <>
          <h2 style={{margin:"0 0 6px"}}>¿Haces viajes largos al año?</h2>
          <p className="sub">Opcional. Si no lo sabes, déjalo en No.</p>

          <div className="row">
            <div className="field">
              <label>Viajes largos</label>
              <select value={hasLongTrips ? "yes":"no"} onChange={e=>setHasLongTrips(e.target.value==="yes")}>
                <option value="no">No</option>
                <option value="yes">Sí</option>
              </select>
            </div>
            <div className="field">
              <label>Km totales al año</label>
              <input type="number" value={longTripsPerYearKm} onChange={e=>setLongTripsPerYearKm(Number(e.target.value))} disabled={!hasLongTrips} />
              <div className="small">MVP: total anual. En v2: rutas por Google Maps.</div>
            </div>
          </div>

          <div style={{display:"flex", justifyContent:"space-between", marginTop:10}}>
            <button className="btn secondary" onClick={back}>Atrás</button>
            <button className="btn" onClick={next}>Siguiente</button>
          </div>
        </>
      )}

      {step===4 && (
        <>
          <h2 style={{margin:"0 0 6px"}}>Primer coche a comparar</h2>
          <p className="sub">Introduce la oferta del concesionario. Si solo tienes la letra, úsala.</p>
          <FinanceInputs kind="A" />
          <div style={{display:"flex", justifyContent:"space-between", marginTop:10}}>
            <button className="btn secondary" onClick={back}>Atrás</button>
            <button className="btn" onClick={next}>Siguiente coche</button>
          </div>
        </>
      )}

      {step===5 && (
        <>
          <h2 style={{margin:"0 0 6px"}}>Segundo coche a comparar</h2>
          <p className="sub">Mismos datos que el primero.</p>
          <FinanceInputs kind="B" />
          <div style={{display:"flex", justifyContent:"space-between", marginTop:10}}>
            <button className="btn secondary" onClick={back}>Atrás</button>
            <button className="btn" onClick={next}>Ver resultado</button>
          </div>
        </>
      )}

      {step===6 && (
        <>
          <h2 style={{margin:"0 0 6px"}}>Resultado real</h2>
          <p className="sub">Todo en euros. Estimaciones editables.</p>

          <div className="grid">
            <div className="kpi">
              <div className="muted">{modelObjA.brand} {modelObjA.name}</div>
              <div className="v">{eur(resultA.realCostMonthly)} / mes</div>
              <div className="small">Coste real mensual (todo incluido − reventa − Auto+)</div>
            </div>
            <div className="kpi">
              <div className="muted">{modelObjB.brand} {modelObjB.name}</div>
              <div className="v">{eur(resultB.realCostMonthly)} / mes</div>
              <div className="small">Coste real mensual (todo incluido − reventa − Auto+)</div>
            </div>
          </div>

          <div className="card" style={{padding:14, marginTop:14}}>
            <div className="muted" style={{fontWeight:900, marginBottom:6}}>Conclusión</div>
            <div style={{fontSize:18, fontWeight:900}}>
              {winner==="A" && <>Te sale más a cuenta: {modelObjA.brand} {modelObjA.name}</>}
              {winner==="B" && <>Te sale más a cuenta: {modelObjB.brand} {modelObjB.name}</>}
              {winner==="TIE" && <>Empate técnico (mismo coste real mensual)</>}
            </div>
            <div className="small" style={{marginTop:6}}>
              Diferencia: {eur(Math.abs(resultA.realCostMonthly - resultB.realCostMonthly))} / mes
            </div>
          </div>

          <div className="grid" style={{marginTop:14}}>
            <div className="card" style={{padding:14}}>
              <div className="muted" style={{fontWeight:900, marginBottom:8}}>Desglose Coche A</div>
              <table className="table"><tbody>
                <tr><td>Financiación (cuota)</td><td>{eur(resultA.monthlyPayment)}</td></tr>
                <tr><td>Energía / combustible</td><td>{eur(resultA.energyMonthly)}</td></tr>
                <tr><td>Mantenimiento</td><td>{eur(resultA.maintenanceMonthly)}</td></tr>
                <tr><td>Seguro</td><td>{eur(resultA.insuranceMonthly)}</td></tr>
                <tr><td>Impuestos</td><td>{eur(resultA.taxMonthly)}</td></tr>
                <tr><td><b>Total pagado/mes</b></td><td><b>{eur(resultA.totalPaidMonthly)}</b></td></tr>
                <tr><td>Reventa (crédito/mes)</td><td>-{eur(resultA.resaleCreditMonthly)}</td></tr>
                <tr><td>Auto+ (crédito/mes)</td><td>-{eur(resultA.autoPlusCreditMonthly)}</td></tr>
                <tr><td><b>Coste real/mes</b></td><td><b>{eur(resultA.realCostMonthly)}</b></td></tr>
              </tbody></table>
            </div>

            <div className="card" style={{padding:14}}>
              <div className="muted" style={{fontWeight:900, marginBottom:8}}>Desglose Coche B</div>
              <table className="table"><tbody>
                <tr><td>Financiación (cuota)</td><td>{eur(resultB.monthlyPayment)}</td></tr>
                <tr><td>Energía / combustible</td><td>{eur(resultB.energyMonthly)}</td></tr>
                <tr><td>Mantenimiento</td><td>{eur(resultB.maintenanceMonthly)}</td></tr>
                <tr><td>Seguro</td><td>{eur(resultB.insuranceMonthly)}</td></tr>
                <tr><td>Impuestos</td><td>{eur(resultB.taxMonthly)}</td></tr>
                <tr><td><b>Total pagado/mes</b></td><td><b>{eur(resultB.totalPaidMonthly)}</b></td></tr>
                <tr><td>Reventa (crédito/mes)</td><td>-{eur(resultB.resaleCreditMonthly)}</td></tr>
                <tr><td>Auto+ (crédito/mes)</td><td>-{eur(resultB.autoPlusCreditMonthly)}</td></tr>
                <tr><td><b>Coste real/mes</b></td><td><b>{eur(resultB.realCostMonthly)}</b></td></tr>
              </tbody></table>
            </div>
          </div>

          <div style={{display:"flex", justifyContent:"space-between", marginTop:14, gap:10, flexWrap:"wrap"}}>
            <button className="btn secondary" onClick={back}>Atrás</button>
            <button className="btn" onClick={downloadPdf}>Descargar PDF</button>
          </div>
        </>
      )}
    </div>
  );
}
