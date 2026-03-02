import { useState, useRef, useEffect } from "react";

/* ── Contracts ── */
const CONTRACTS = {
  Delhivery:      { zones:{A:35,B:42,C:55,D:68,E:85}, extra:18, codPct:1.5,  codMin:30, rtoPct:60, fuel:12.5, oda:50 },
  BlueDart:       { zones:{A:40,B:50,C:65,D:80,E:100},extra:22, codPct:1.75, codMin:35, rtoPct:65, fuel:14,   oda:60 },
  "Ecom Express": { zones:{A:32,B:38,C:48,D:60,E:75}, extra:15, codPct:1.25, codMin:25, rtoPct:55, fuel:11,   oda:45 },
  Shadowfax:      { zones:{A:28,B:35,C:45,D:58,E:70}, extra:12, codPct:1.0,  codMin:20, rtoPct:50, fuel:10,   oda:40 },
};
const PROVIDERS = Object.keys(CONTRACTS);
const ZONES = ["A","B","C","D","E"];
const ORIGINS = ["110001","400001","560001","600001","500001"];
const DESTS   = ["302001","700001","380001","641001","226001"];
const rand = arr => arr[Math.floor(Math.random()*arr.length)];

/* ── Voice Announcer ── */
function speak(text, { rate=0.95, pitch=1.05, volume=1 }={}){
  if(!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utt = new SpeechSynthesisUtterance(text);
  utt.rate = rate; utt.pitch = pitch; utt.volume = volume;
  const fire = () => {
    const voices = window.speechSynthesis.getVoices();
    const pick = voices.find(v=>/google|samantha|karen|victoria|daniel|moira|zira|aria/i.test(v.name))
              || voices.find(v=>v.lang && v.lang.startsWith("en"))
              || voices[0];
    if(pick) utt.voice = pick;
    window.speechSynthesis.speak(utt);
  };
  if(window.speechSynthesis.getVoices().length > 0) fire();
  else { window.speechSynthesis.onvoiceschanged = ()=>{ fire(); window.speechSynthesis.onvoiceschanged=null; }; }
}

/* ── Data generation ── */
function generateData(){
  const rows=[];
  for(let i=0;i<847;i++){
    const provider=rand(PROVIDERS), c=CONTRACTS[provider];
    const zone=rand(ZONES), weight=Math.floor(Math.random()*4000)+200;
    const isRTO=Math.random()<0.12, hasCOD=Math.random()<0.4, hasODA=Math.random()<0.15;
    const orderVal=hasCOD?Math.floor(Math.random()*3000)+300:0;
    const awb="AWB"+String(100000+i).padStart(8,"0");
    const extraSlabs=Math.max(0,Math.ceil((weight-500)/500));
    const cBase=c.zones[zone]+extraSlabs*c.extra;
    const cFuel=parseFloat((cBase*c.fuel/100).toFixed(2));
    const cCOD=hasCOD?Math.max(c.codMin,parseFloat((orderVal*c.codPct/100).toFixed(2))):0;
    const cRTO=isRTO?parseFloat((cBase*c.rtoPct/100).toFixed(2)):0;
    const cODA=hasODA?c.oda:0;
    let bBase=cBase,bFuel=cFuel,bCOD=cCOD,bRTO=cRTO,bODA=cODA;
    let bZone=zone,bWeight=weight,extraChg=0,error=null;
    const roll=Math.random();
    if(roll<0.07){bBase=c.zones[zone]+(extraSlabs+1)*c.extra;bWeight=weight+500;error={type:"Weight Overcharge",overcharge:parseFloat((bBase-cBase).toFixed(2))};}
    else if(roll<0.12){const wz=ZONES[(ZONES.indexOf(zone)+1)%5];bZone=wz;bBase=c.zones[wz]+extraSlabs*c.extra;error={type:"Zone Mismatch",overcharge:parseFloat((bBase-cBase).toFixed(2))};}
    else if(roll<0.16){bBase=parseFloat((cBase*1.05).toFixed(2));error={type:"Rate Deviation",overcharge:parseFloat((bBase-cBase).toFixed(2))};}
    else if(roll<0.18&&i>10){error={type:"Duplicate AWB",overcharge:parseFloat((bBase+bFuel+bCOD).toFixed(2))};}
    else if(roll<0.21&&hasCOD){bCOD=parseFloat((orderVal*(c.codPct+0.5)/100).toFixed(2));error={type:"Incorrect COD Fee",overcharge:parseFloat((bCOD-cCOD).toFixed(2))};}
    else if(roll<0.24&&isRTO){bRTO=parseFloat((cBase*(c.rtoPct/100+0.15)).toFixed(2));error={type:"RTO Overcharge",overcharge:parseFloat((bRTO-cRTO).toFixed(2))};}
    else if(roll<0.27){extraChg=75;error={type:"Non-contracted Surcharge",overcharge:75};}
    const billedTotal=parseFloat((bBase+bFuel+bCOD+bRTO+bODA+extraChg).toFixed(2));
    const correctTotal=parseFloat((cBase+cFuel+cCOD+cRTO+cODA).toFixed(2));
    rows.push({id:i+1,awb,provider,date:new Date(2025,0,(i%28)+1).toLocaleDateString("en-IN"),
      origin:rand(ORIGINS),destination:rand(DESTS),weight,bWeight,zone,bZone,orderVal,hasCOD,isRTO,hasODA,
      bBase,bFuel,bCOD,bRTO,bODA,extraChg,cBase,cFuel,cCOD,cRTO,cODA,billedTotal,correctTotal,error});
  }
  return rows;
}

/* ── Icons ── */
const PATHS={
  check:"M20 6L9 17l-5-5",download:"M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3",
  file:"M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zM14 2v6h6",
  package:"M16.5 9.4l-9-5.19M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z",
  play:"M5 3l14 9-14 9V3z",
  map:"M1 6v16l7-4 8 4 7-4V2l-7 4-8-4-7 4zM8 2v16M16 6v16",
  locate:"M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z",
  truck:"M1 3h15v13H1zM16 8h4l3 3v5h-7V8zM5.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM18.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  refresh:"M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15",
  search:"M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.35-4.35",
  chat:"M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z",
  send:"M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z",
  close:"M18 6L6 18M6 6l12 12",
  bot:"M12 2a2 2 0 012 2v1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1v7a2 2 0 01-2 2H8a2 2 0 01-2-2V10H5a1 1 0 01-1-1V6a1 1 0 011-1h3V4a2 2 0 012-2zm0 2H10v1h4V4zM7 7v2h10V7H7z",
};
function Ico({n,s=16}){return(<svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={PATHS[n]}/></svg>);}

const INR=n=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",minimumFractionDigits:0,maximumFractionDigits:0}).format(n);
const EC={"Weight Overcharge":"#f0a500","Zone Mismatch":"#e74c3c","Rate Deviation":"#9b59b6","Duplicate AWB":"#e67e22","Incorrect COD Fee":"#3498db","RTO Overcharge":"#1abc9c","Non-contracted Surcharge":"#e91e63"};

/* ── CSS ── */
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=DM+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
::-webkit-scrollbar{width:4px;height:4px;}
::-webkit-scrollbar-track{background:#0f0f1a;}
::-webkit-scrollbar-thumb{background:#333;border-radius:2px;}
.syne{font-family:'Plus Jakarta Sans',sans-serif;letter-spacing:-0.02em;}
.mono{font-family:'JetBrains Mono',monospace;}
.uz{border:1.5px dashed #2a2a3a;border-radius:12px;padding:28px 20px;cursor:pointer;transition:all .2s;background:#0c0c18;text-align:center;}
.uz:hover,.uz.has{border-color:#f0a500;background:#140f00;}
.tab{padding:8px 18px;border-radius:6px;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:12px;font-weight:600;border:1px solid transparent;transition:all .15s;background:transparent;letter-spacing:0.01em;}
.tab.on{background:#f0a500;color:#080810;font-weight:700;}
.tab:not(.on){color:#666;}.tab:not(.on):hover{color:#e8e4dc;border-color:#333;}
.card{background:#0f0f1a;border:1px solid #1a1a2e;border-radius:10px;padding:20px;}
.badge{display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:600;font-family:'DM Sans',sans-serif;letter-spacing:0.04em;}
.sel{background:#0f0f1a;border:1px solid #222;color:#e8e4dc;padding:6px 10px;border-radius:6px;font-family:'DM Sans',sans-serif;font-size:12px;outline:none;cursor:pointer;}
.sel:focus{border-color:#f0a500;}
.si{background:#0f0f1a;border:1px solid #1a1a2e;color:#e8e4dc;padding:7px 12px;border-radius:6px;font-family:'DM Sans',sans-serif;font-size:12px;outline:none;width:220px;}
.si:focus{border-color:#f0a500;}
.btn{padding:8px 16px;border-radius:6px;font-family:'DM Sans',sans-serif;font-size:12px;cursor:pointer;font-weight:600;transition:all .15s;display:inline-flex;align-items:center;gap:6px;border:none;letter-spacing:0.02em;}
.bo{background:transparent;border:1px solid #333;color:#e8e4dc;}.bo:hover{border-color:#f0a500;color:#f0a500;}
.bg{background:#f0a500;color:#080810;}.bg:hover{background:#ffb800;}
.tr:hover{background:#0d0d1c;}.tre{background:#0f0808 !important;}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.3}}
@keyframes scan{0%{top:0}100%{top:100%}}
@keyframes fi{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes slidein{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:none}}
@keyframes glow{0%,100%{box-shadow:0 0 20px #f0a50033}50%{box-shadow:0 0 40px #f0a50066}}
.pulse{animation:pulse 1.2s ease-in-out infinite;}
.sl{position:absolute;left:0;right:0;height:2px;background:linear-gradient(90deg,transparent,#f0a500,transparent);animation:scan 1.8s linear infinite;}
.fi{animation:fi .4s ease forwards;}
.sli{animation:slidein .5s ease forwards;}
.glow{animation:glow 2s ease-in-out infinite;}
.chat-bubble-user{background:#1a1500;border:1px solid #f0a50033;border-radius:12px 12px 2px 12px;padding:10px 14px;max-width:85%;font-size:13px;color:#e8e4dc;align-self:flex-end;font-family:'DM Sans',sans-serif;line-height:1.55;}
.chat-bubble-ai{background:#0f0f1a;border:1px solid #1a1a2e;border-radius:12px 12px 12px 2px;padding:10px 14px;max-width:85%;font-size:13px;color:#e8e4dc;align-self:flex-start;font-family:'DM Sans',sans-serif;line-height:1.6;}
.chat-bubble-ai strong{color:#f0a500;}
.chat-input{background:#0a0a12;border:1px solid #1a1a2e;color:#e8e4dc;padding:10px 14px;border-radius:8px;font-family:'DM Sans',sans-serif;font-size:13px;outline:none;flex:1;resize:none;min-height:42px;max-height:100px;}
.chat-input:focus{border-color:#f0a500;}
@keyframes chatopen{from{opacity:0;transform:translateY(20px) scale(0.95)}to{opacity:1;transform:none}}
.chatopen{animation:chatopen .25s ease forwards;}
@keyframes blink{0%,80%,100%{opacity:0}40%{opacity:1}}
.typing-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#f0a500;animation:blink 1.2s infinite;margin:0 2px;}
.typing-dot:nth-child(2){animation-delay:.2s;}
.typing-dot:nth-child(3){animation-delay:.4s;}
.trk-step{display:flex;gap:14px;align-items:flex-start;padding-bottom:24px;position:relative;}
.trk-step:not(:last-child)::before{content:'';position:absolute;left:15px;top:32px;width:2px;bottom:0;background:#1a1a2e;}
.trk-step.done::before{background:linear-gradient(to bottom,#f0a500,#1a1a2e);}
.trk-step.active::before{background:linear-gradient(to bottom,#f0a500 30%,#1a1a2e);}
.trk-dot{width:32px;height:32px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:14px;position:relative;z-index:1;}
.trk-dot.done{background:#f0a500;color:#080810;}
.trk-dot.active{background:#1a1200;border:2px solid #f0a500;color:#f0a500;animation:glow 2s ease-in-out infinite;}
.trk-dot.pending{background:#111;border:2px solid #222;color:#333;}
.trk-card{background:#0f0f1a;border:1px solid #1a1a2e;border-radius:8px;padding:10px 14px;cursor:pointer;transition:all .15s;}
.trk-card:hover,.trk-card.sel{border-color:#f0a500;background:#120f00;}
@keyframes routeAnim{from{stroke-dashoffset:800}to{stroke-dashoffset:0}}
.route-line{stroke-dasharray:8 4;stroke-dashoffset:800;animation:routeAnim 2s ease forwards;}
@keyframes pulsePin{0%,100%{transform:scale(1)}50%{transform:scale(1.3)}}
.live-pin{animation:pulsePin 1.5s ease-in-out infinite;}
`;

/* ── Animated counter ── */
function Counter({target,duration=1200,prefix="",suffix="",color="#f0a500"}){
  const [val,setVal]=useState(0);
  useEffect(()=>{
    let start=null,raf;
    const step=ts=>{
      if(!start)start=ts;
      const p=Math.min((ts-start)/duration,1);
      setVal(Math.floor(p*target));
      if(p<1)raf=requestAnimationFrame(step);
      else setVal(target);
    };
    raf=requestAnimationFrame(step);
    return()=>cancelAnimationFrame(raf);
  },[target,duration]);
  return <span style={{color,fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:800}}>{prefix}{val.toLocaleString("en-IN")}{suffix}</span>;
}

/* ── Extraction animation ── */
function ExtractionAnim({onDone}){
  const fields=["AWB Number","Shipment Date","Origin Pincode","Destination Pincode","Actual Weight","Billed Weight","Zone","Base Freight","Fuel Surcharge","COD Charges","RTO Charges","ODA Charges"];
  const [revealed,setRevealed]=useState(0);
  const [done,setDone]=useState(false);
  useEffect(()=>{
    if(revealed<fields.length){
      const t=setTimeout(()=>setRevealed(r=>r+1),90);
      return()=>clearTimeout(t);
    } else { setTimeout(()=>setDone(true),400); }
  },[revealed]);
  return(
    <div style={{maxWidth:600,margin:"0 auto"}}>
      <div className="syne" style={{fontSize:22,fontWeight:800,marginBottom:6}}>Stage 1 — Extract</div>
      <p style={{color:"#777",fontSize:13,marginBottom:20}}>Reading invoice… pulling every data point from 847 shipments.</p>
      <div style={{background:"#0a0a12",border:"1px solid #1a1a2e",borderRadius:10,padding:20,marginBottom:20,position:"relative",overflow:"hidden"}}>
        <div className="sl"/>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          {fields.map((f,i)=>(
            <div key={f} style={{display:"flex",alignItems:"center",gap:8,opacity:i<revealed?1:0,transition:"opacity .2s"}}>
              <span style={{color:"#f0a500",fontSize:10}}>✓</span>
              <span style={{fontSize:11,color:"#888"}}>{f}</span>
            </div>
          ))}
        </div>
        <div style={{marginTop:16,fontSize:11,color:"#555"}}>
          {revealed<fields.length?`Extracting field ${revealed+1} of ${fields.length}…`:`✓ All ${fields.length} fields extracted from 847 AWBs`}
        </div>
      </div>
      {done&&<button className="btn bg fi" style={{padding:"12px 28px"}} onClick={onDone}>Now cross-check against contract →</button>}
    </div>
  );
}

/* ── Cross-check animation ── */
function CrossCheckAnim({onDone}){
  const checks=["Weight slab validation","Zone vs pincode mapping","Base rate vs contracted rate","COD fee calculation","RTO charge verification","Duplicate AWB detection","Fuel surcharge %","Non-contracted surcharge scan"];
  const [done,setDone]=useState(0);
  const [errFound,setErrFound]=useState(0);
  const [finished,setFinished]=useState(false);
  useEffect(()=>{
    if(done<checks.length){
      const t=setTimeout(()=>{setDone(d=>d+1);if(Math.random()<0.6)setErrFound(e=>e+Math.floor(Math.random()*8)+2);},280);
      return()=>clearTimeout(t);
    } else { setTimeout(()=>setFinished(true),500); }
  },[done]);
  return(
    <div style={{maxWidth:600,margin:"0 auto"}}>
      <div className="syne" style={{fontSize:22,fontWeight:800,marginBottom:6}}>Stage 2 — Cross-Check</div>
      <p style={{color:"#777",fontSize:13,marginBottom:20}}>Verifying every charge type against your contracted rates.</p>
      <div style={{background:"#0a0a12",border:"1px solid #1a1a2e",borderRadius:10,padding:20,marginBottom:16}}>
        {checks.map((c,i)=>{
          const isActive=i===done,isDone=i<done;
          return(
            <div key={c} style={{display:"flex",alignItems:"center",gap:10,padding:"7px 0",borderBottom:i<checks.length-1?"1px solid #111":"none"}}>
              <div style={{width:18,height:18,borderRadius:"50%",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:700,
                background:isDone?"#f0a500":isActive?"#1a1200":"#111",
                border:`2px solid ${isDone?"#f0a500":isActive?"#f0a500":"#222"}`,
                color:"#080810",animation:isActive?"pulse 1s infinite":undefined}}>
                {isDone?"✓":""}
              </div>
              <span style={{fontSize:12,color:isDone?"#e8e4dc":isActive?"#f0a500":"#444",flex:1}}>{c}</span>
              {isDone&&<span style={{fontSize:10,color:"#e74c3c"}}>{[12,8,5,4,6,2,3,4][i]} errors</span>}
              {isActive&&<span style={{fontSize:10,color:"#f0a500",animation:"pulse 1s infinite"}}>scanning…</span>}
            </div>
          );
        })}
      </div>
      <div style={{display:"flex",gap:12,marginBottom:16}}>
        <div className="card" style={{flex:1,textAlign:"center"}}>
          <div style={{fontSize:10,color:"#555",marginBottom:6}}>AWBS CHECKED</div>
          <div className="syne" style={{fontSize:24,fontWeight:800}}>{Math.min(done*106,847)}</div>
        </div>
        <div className="card" style={{flex:1,textAlign:"center",borderColor:"#e74c3c44"}}>
          <div style={{fontSize:10,color:"#555",marginBottom:6}}>ERRORS FOUND</div>
          <div className="syne" style={{fontSize:24,fontWeight:800,color:"#e74c3c"}}>{errFound}</div>
        </div>
      </div>
      {finished&&<button className="btn bg fi" style={{padding:"12px 28px"}} onClick={onDone}>View results →</button>}
    </div>
  );
}

/* ── Demo Results slide — proper component so hooks work ── */
function DemoResults({errors,totalOver,data,onNext,onSkip}){
  const byType=errors.reduce((a,r)=>{a[r.error.type]=(a[r.error.type]||0)+1;return a;},{});

  useEffect(()=>{
    const inr=Math.round(totalOver).toLocaleString("en-IN");
    const t=setTimeout(()=>{
      speak(
        `Results are in. Out of 847 shipments audited, we found ${errors.length} billing errors. `+
        `Total overcharges: Rupees ${inr}. `+
        `That's money your logistics partners charged you above your contracted rates. `+
        `Your verified payout file is ready.`,
        {rate:0.93,pitch:1.08}
      );
    },400);
    return()=>clearTimeout(t);
  },[]);

  return(
    <div style={{maxWidth:700,margin:"0 auto"}}>
      <div className="syne" style={{fontSize:22,fontWeight:800,marginBottom:6}}>Stage 3 — Results</div>
      <p style={{color:"#777",fontSize:13,marginBottom:24}}>Every discrepancy flagged, every overcharge calculated, payout file ready.</p>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:1,background:"#1a1a2e",borderRadius:10,overflow:"hidden",marginBottom:20}}>
        {[{label:"Line Items Audited",value:847,suffix:"",color:"#e8e4dc"},{label:"Errors Found",value:errors.length,suffix:"",color:"#e74c3c"},{label:"Overcharges",value:Math.round(totalOver),prefix:"₹",color:"#f0a500"}].map(({label,value,prefix,suffix,color})=>(
          <div key={label} style={{background:"#0f0f1a",padding:"20px 16px",textAlign:"center"}}>
            <div style={{fontSize:9,color:"#555",textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:8}}>{label}</div>
            <div style={{fontSize:28}}><Counter target={value} prefix={prefix||""} suffix={suffix||""} color={color} duration={1000}/></div>
          </div>
        ))}
      </div>
      <div className="card" style={{marginBottom:20}}>
        <div className="syne" style={{fontWeight:700,fontSize:13,marginBottom:14}}>Errors by type</div>
        {Object.entries(byType).slice(0,6).map(([type,cnt],i)=>(
          <div key={type} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10,animation:`slidein .4s ease ${i*0.08}s both`}}>
            <span className="badge" style={{background:(EC[type]||"#888")+"22",color:EC[type]||"#888",width:180,textAlign:"center",flexShrink:0}}>{type}</span>
            <div style={{flex:1,background:"#1a1a2e",borderRadius:2,height:6}}>
              <div style={{height:"100%",borderRadius:2,background:EC[type]||"#888",width:`${(cnt/errors.length)*100}%`,transition:"width 1s ease"}}/>
            </div>
            <span style={{fontSize:11,color:"#888",width:20}}>{cnt}</span>
          </div>
        ))}
      </div>
      <button className="btn bg" style={{padding:"12px 28px",marginRight:10}} onClick={onNext}>See sample payout file →</button>
      <button className="btn bo" onClick={onSkip}>Skip to full dashboard</button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   DEMO PITCH
   ══════════════════════════════════════════════════════════════════════════ */
function DemoPitch({onDone,onSkip}){
  const [step,setStep]=useState(0);
  const [data]=useState(()=>generateData());
  const errors=data.filter(r=>r.error);
  const totalOver=errors.reduce((s,r)=>s+(r.error?.overcharge||0),0);
  const next=()=>setStep(s=>s+1);

  const STEPS=[
    // 0 — hook
    ()=>(
      <div style={{textAlign:"center",maxWidth:620,margin:"0 auto"}}>
        <div className="mono" style={{fontSize:11,color:"#f0a500",letterSpacing:"0.25em",marginBottom:24,textTransform:"uppercase"}}>◈ SupplyChain AI</div>
        <div className="syne" style={{fontSize:"clamp(28px,4vw,46px)",fontWeight:800,lineHeight:1.15,marginBottom:20}}>
          Your logistics partners<br/>billed you ₹18,400 extra<br/><span style={{color:"#f0a500"}}>this month alone.</span>
        </div>
        <p style={{color:"#888",fontSize:14,lineHeight:1.8,marginBottom:36}}>
          Manual reconciliation takes your team 4+ hours per billing cycle.<br/>
          We built an AI that does it in <strong style={{color:"#e8e4dc"}}>3 minutes</strong>.
        </p>
        <button className="btn bg" style={{padding:"14px 36px",fontSize:14}} onClick={next}>See how it works →</button>
      </div>
    ),
    // 1 — problem
    ()=>(
      <div style={{maxWidth:680,margin:"0 auto"}}>
        <div className="syne" style={{fontSize:22,fontWeight:800,marginBottom:24,color:"#f0a500"}}>The problem with manual checking</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:28}}>
          {[{label:"Line items per invoice",val:"500–1000",icon:"📄"},{label:"Staff hours per cycle",val:"3–5 days",icon:"⏱"},{label:"Avg overcharge rate",val:"4–6%",icon:"💸"},{label:"Errors caught manually",val:"< 30%",icon:"🔍"}].map(({label,val,icon})=>(
            <div key={label} className="card" style={{borderLeft:"3px solid #e74c3c"}}>
              <div style={{fontSize:24,marginBottom:8}}>{icon}</div>
              <div style={{fontSize:11,color:"#555",marginBottom:4}}>{label}</div>
              <div className="syne" style={{fontSize:20,fontWeight:800,color:"#e8e4dc"}}>{val}</div>
            </div>
          ))}
        </div>
        <button className="btn bg" style={{padding:"12px 28px"}} onClick={next}>Show me the solution →</button>
      </div>
    ),
    // 2 — upload
    ()=>(
      <div style={{maxWidth:600,margin:"0 auto"}}>
        <div className="syne" style={{fontSize:22,fontWeight:800,marginBottom:8}}>Stage 1 — Upload</div>
        <p style={{color:"#777",fontSize:13,marginBottom:24}}>Drop your invoice + rate contract. That's it.</p>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:24}}>
          {[{label:"delhivery_jan_invoice.csv",size:"847 rows · 2.4 MB"},{label:"delhivery_ratecard_2025.pdf",size:"Rate contract · 18 pages"}].map(({label,size})=>(
            <div key={label} className="card glow" style={{borderColor:"#f0a500"}}>
              <div style={{color:"#f0a500",marginBottom:10}}><Ico n="check" s={22}/></div>
              <div style={{fontSize:12,fontWeight:700,color:"#f0a500",marginBottom:4}}>{label}</div>
              <div style={{fontSize:10,color:"#555"}}>{size}</div>
            </div>
          ))}
        </div>
        <div style={{background:"#0f0f1a",border:"1px solid #1a1a2e",borderRadius:8,padding:16,marginBottom:20}}>
          <div className="mono" style={{fontSize:11,color:"#888",marginBottom:6}}>Supported formats:</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            {["Delhivery CSV","BlueDart XLS","Ecom Express PDF","Shadowfax XLSX","Custom formats"].map(f=>(
              <span key={f} className="badge" style={{background:"#1a1a2e",color:"#888"}}>{f}</span>
            ))}
          </div>
        </div>
        <button className="btn bg" style={{padding:"12px 28px"}} onClick={next}>Watch the extraction →</button>
      </div>
    ),
    // 3 — extraction
    ()=><ExtractionAnim onDone={next}/>,
    // 4 — cross-check
    ()=><CrossCheckAnim onDone={next}/>,
    // 5 — results (proper component — hooks work here)
    ()=><DemoResults errors={errors} totalOver={totalOver} data={data} onNext={next} onSkip={onSkip}/>,
    // 6 — payout preview
    ()=>(
      <div style={{maxWidth:700,margin:"0 auto"}}>
        <div className="syne" style={{fontSize:22,fontWeight:800,marginBottom:6}}>Payout File — Ready to Send</div>
        <p style={{color:"#777",fontSize:13,marginBottom:20}}>Clean CSV with billed vs verified amounts. Upload to accounts payable.</p>
        <div style={{background:"#0a0a12",border:"1px solid #1a1a2e",borderRadius:8,overflow:"auto",marginBottom:20,maxHeight:280}}>
          <table style={{width:"100%",borderCollapse:"collapse",fontSize:11,fontFamily:"'JetBrains Mono',monospace"}}>
            <thead>
              <tr style={{background:"#0f0f1a",borderBottom:"1px solid #1a1a2e"}}>
                {["AWB","Provider","Billed ₹","Correct ₹","Overcharge ₹","Error","Status"].map(h=>(
                  <th key={h} style={{padding:"8px 10px",textAlign:"left",color:"#666",fontWeight:600,whiteSpace:"nowrap",fontFamily:"'DM Sans',sans-serif",fontSize:11,letterSpacing:"0.04em",textTransform:"uppercase"}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.slice(0,12).map(r=>(
                <tr key={r.awb} style={{borderBottom:"1px solid #0e0e18"}}>
                  <td style={{padding:"7px 10px",color:r.error?"#f0a500":"#777"}}>{r.awb}</td>
                  <td style={{padding:"7px 10px",color:"#666"}}>{r.provider}</td>
                  <td style={{padding:"7px 10px"}}>₹{r.billedTotal.toFixed(0)}</td>
                  <td style={{padding:"7px 10px",color:"#1abc9c"}}>₹{r.correctTotal.toFixed(0)}</td>
                  <td style={{padding:"7px 10px",color:r.error?"#e74c3c":"#555"}}>{r.error?`₹${r.error.overcharge.toFixed(0)}`:"—"}</td>
                  <td style={{padding:"7px 10px"}}>{r.error?<span className="badge" style={{background:(EC[r.error.type]||"#888")+"22",color:EC[r.error.type]||"#888",fontSize:9}}>{r.error.type}</span>:"—"}</td>
                  <td style={{padding:"7px 10px"}}>{r.error?<span className="badge" style={{background:"#e74c3c22",color:"#e74c3c"}}>⚠ Flag</span>:<span className="badge" style={{background:"#1abc9c22",color:"#1abc9c"}}>✓ Pay</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{padding:"8px 10px",color:"#555",fontSize:10,borderTop:"1px solid #1a1a2e"}}>… {data.length-12} more rows</div>
        </div>
        <div style={{background:"#0f1a0f",border:"1px solid #1abc9c44",borderRadius:8,padding:"14px 16px",marginBottom:20,fontSize:12,color:"#1abc9c"}}>
          ✓ &nbsp;Ready for accounts payable — overcharged shipments flagged, correct amounts pre-filled.
        </div>
        <button className="btn bg" style={{padding:"13px 32px",fontSize:13}} onClick={onDone}>Open Full Dashboard →</button>
      </div>
    ),
  ];

  return(
    <div style={{minHeight:"100vh",background:"#080810",color:"#e8e4dc",fontFamily:"'JetBrains Mono',monospace",display:"flex",flexDirection:"column"}}>
      <style>{CSS}</style>
      <div style={{height:3,background:"#1a1a2e"}}>
        <div style={{height:"100%",background:"#f0a500",width:`${((step+1)/STEPS.length)*100}%`,transition:"width .5s ease"}}/>
      </div>
      <div style={{padding:"12px 24px",borderBottom:"1px solid #1a1a2e",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span className="syne" style={{fontWeight:800,fontSize:15,color:"#f0a500"}}>◈ SupplyChain AI</span>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          <span style={{fontSize:11,color:"#444"}}>{step+1} / {STEPS.length}</span>
          {step>0&&<button className="btn bo" style={{padding:"5px 12px",fontSize:11}} onClick={()=>setStep(s=>s-1)}>← Back</button>}
          <button className="btn bo" style={{padding:"5px 12px",fontSize:11,borderColor:"#333",color:"#666"}} onClick={onSkip}>Skip →</button>
        </div>
      </div>
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:"40px 24px"}}>
        <div key={step} className="fi" style={{width:"100%"}}>
          {STEPS[step]()}
        </div>
      </div>
      <div style={{padding:"16px",display:"flex",justifyContent:"center",gap:8,borderTop:"1px solid #1a1a2e"}}>
        {STEPS.map((_,i)=>(
          <div key={i} onClick={()=>setStep(i)} style={{width:i===step?24:8,height:8,borderRadius:4,background:i===step?"#f0a500":i<step?"#3a3020":"#1a1a2e",transition:"all .3s",cursor:"pointer"}}/>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   MAIN APP
   ══════════════════════════════════════════════════════════════════════════ */

/* ══════════════════════════════════════════════════════════════════════════
   TRACKING DATA GENERATOR
   ══════════════════════════════════════════════════════════════════════════ */
const CITIES = [
  {name:"Mumbai",  code:"MUM", pin:"400001", x:150, y:340},
  {name:"Delhi",   code:"DEL", pin:"110001", x:230, y:155},
  {name:"Bengaluru",code:"BLR",pin:"560001", x:200, y:420},
  {name:"Chennai", code:"MAA", pin:"600001", x:230, y:460},
  {name:"Kolkata", code:"CCU", pin:"700001", x:370, y:255},
  {name:"Hyderabad",code:"HYD",pin:"500001", x:225, y:370},
  {name:"Pune",    code:"PNQ", pin:"411001", x:165, y:355},
  {name:"Ahmedabad",code:"AMD",pin:"380001", x:155, y:270},
  {name:"Jaipur",  code:"JAI", pin:"302001", x:205, y:195},
  {name:"Lucknow", code:"LKO", pin:"226001", x:285, y:195},
  {name:"Surat",   code:"STV", pin:"395001", x:150, y:300},
  {name:"Kochi",   code:"COK", pin:"682001", x:190, y:490},
];

const STATUSES = ["Delivered","Out for Delivery","In Transit","Picked Up","Order Placed"];
const CARRIERS = ["Delhivery","BlueDart","Ecom Express","Shadowfax"];

function generateTrackingData(auditData){
  const tracks = [];
  const used = auditData.slice(0,30);
  used.forEach((r, i) => {
    const originCity  = CITIES[i % CITIES.length];
    const destCity    = CITIES[(i + 3 + (i%4)) % CITIES.length];
    const statusIdx   = i % 5;
    const status      = STATUSES[statusIdx];
    const daysAgo     = [0,1,2,3,5][statusIdx];
    const eta         = statusIdx <= 1 ? "Today" : statusIdx === 2 ? "Tomorrow" : `${3-statusIdx}d`;

    const steps = [
      {label:"Order Placed",    icon:"📋", detail:`Order confirmed with ${r.provider}`,    date: new Date(2025,0,(i%25)+1).toLocaleDateString("en-IN"), time:"09:30 AM"},
      {label:"Picked Up",       icon:"📦", detail:`Package collected from ${originCity.name}`, date: new Date(2025,0,(i%25)+2).toLocaleDateString("en-IN"), time:"11:45 AM"},
      {label:"In Transit",      icon:"🚚", detail:`In transit via ${r.provider} hub`,          date: new Date(2025,0,(i%25)+3).toLocaleDateString("en-IN"), time:"06:20 AM"},
      {label:"Out for Delivery", icon:"🛵", detail:`Out for delivery in ${destCity.name}`,     date: new Date(2025,0,(i%25)+4).toLocaleDateString("en-IN"), time:"08:15 AM"},
      {label:"Delivered",        icon:"✅", detail:`Delivered at ${destCity.name}`,             date: new Date(2025,0,(i%25)+5).toLocaleDateString("en-IN"), time:"02:30 PM"},
    ];

    tracks.push({
      awb: r.awb,
      provider: r.provider,
      status,
      statusIdx,
      origin: originCity,
      dest: destCity,
      weight: r.weight,
      eta,
      hasError: !!r.error,
      errorType: r.error?.type || null,
      overcharge: r.error?.overcharge || 0,
      steps,
      orderVal: r.orderVal,
      hasCOD: r.hasCOD,
    });
  });
  return tracks;
}

/* ── India Route SVG Map ── */
function RouteMap({origin, dest, statusIdx}){
  const pct = [0, 0.25, 0.55, 0.82, 1][statusIdx];
  // Interpolate current position along route
  const cx = origin.x + (dest.x - origin.x) * pct;
  const cy = origin.y + (dest.y - origin.y) * pct;
  // Control point for curve
  const cpx = (origin.x + dest.x) / 2 - 30;
  const cpy = (origin.y + dest.y) / 2 - 40;

  return (
    <div style={{background:"#080810",borderRadius:10,border:"1px solid #1a1a2e",overflow:"hidden",position:"relative"}}>
      <svg viewBox="0 0 500 560" style={{width:"100%",maxHeight:280}} preserveAspectRatio="xMidYMid meet">
        {/* India outline simplified */}
        <path d="M155,80 L210,70 L270,75 L320,90 L360,120 L390,160 L400,200 L395,240 L380,270 L370,300 L390,330 L400,370 L380,410 L350,440 L310,460 L280,480 L260,500 L240,510 L220,500 L200,480 L185,455 L170,430 L150,400 L130,370 L115,340 L110,300 L100,260 L105,220 L115,185 L130,155 L140,125 Z"
          fill="#0c0c18" stroke="#1a1a2e" strokeWidth="1.5"/>

        {/* City dots */}
        {CITIES.map(c=>(
          <g key={c.code}>
            <circle cx={c.x} cy={c.y} r="3" fill="#222" stroke="#333" strokeWidth="1"/>
            <text x={c.x+5} y={c.y+4} fontSize="7" fill="#444" fontFamily="DM Sans,sans-serif">{c.name}</text>
          </g>
        ))}

        {/* Route path */}
        <path
          d={`M ${origin.x} ${origin.y} Q ${cpx} ${cpy} ${dest.x} ${dest.y}`}
          fill="none" stroke="#f0a500" strokeWidth="2" opacity="0.3"
          strokeDasharray="5 3"
        />
        {/* Animated travelled portion */}
        <path
          className="route-line"
          d={`M ${origin.x} ${origin.y} Q ${cpx} ${cpy} ${dest.x} ${dest.y}`}
          fill="none" stroke="#f0a500" strokeWidth="2.5" strokeLinecap="round"
          style={{strokeDasharray:"800",strokeDashoffset: Math.round(800*(1-pct))}}
        />

        {/* Origin pin */}
        <circle cx={origin.x} cy={origin.y} r="7" fill="#1abc9c" stroke="#080810" strokeWidth="2"/>
        <text x={origin.x} y={origin.y+4} fontSize="7" fill="#080810" textAnchor="middle" fontWeight="bold">O</text>

        {/* Destination pin */}
        <circle cx={dest.x} cy={dest.y} r="7" fill={statusIdx===4?"#1abc9c":"#333"} stroke={statusIdx===4?"#080810":"#f0a500"} strokeWidth="2"/>
        <text x={dest.x} y={dest.y+4} fontSize="7" fill={statusIdx===4?"#080810":"#f0a500"} textAnchor="middle" fontWeight="bold">D</text>

        {/* Live position truck */}
        {statusIdx < 4 && (
          <g className="live-pin" transform={`translate(${cx-10},${cy-10})`}>
            <circle cx="10" cy="10" r="10" fill="#f0a500" stroke="#080810" strokeWidth="2"/>
            <text x="10" y="14" fontSize="10" textAnchor="middle">🚚</text>
          </g>
        )}
      </svg>

      {/* Legend */}
      <div style={{position:"absolute",bottom:10,left:12,display:"flex",gap:12,fontSize:10,fontFamily:"'DM Sans',sans-serif"}}>
        <span style={{color:"#1abc9c"}}>● {origin.name}</span>
        <span style={{color:"#f0a500"}}>→</span>
        <span style={{color:statusIdx===4?"#1abc9c":"#888"}}>● {dest.name}</span>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════════════
   TRACKING TAB COMPONENT
   ══════════════════════════════════════════════════════════════════════════ */
function TrackingTab({auditData}){
  const tracks = generateTrackingData(auditData);
  const [selected, setSelected] = useState(tracks[0]);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("All");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = tracks.filter(t => {
    const sm = !search || t.awb.toLowerCase().includes(search.toLowerCase()) || t.provider.toLowerCase().includes(search.toLowerCase());
    const sf = filterStatus === "All" || t.status === filterStatus;
    return sm && sf;
  });

  const statusColor = {
    "Delivered":"#1abc9c",
    "Out for Delivery":"#f0a500",
    "In Transit":"#3498db",
    "Picked Up":"#9b59b6",
    "Order Placed":"#888",
  };

  const statusCounts = STATUSES.reduce((a,s)=>({...a,[s]:tracks.filter(t=>t.status===s).length}),{});

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(()=>setRefreshing(false), 1200);
  };

  return (
    <div className="fi" style={{display:"grid",gridTemplateColumns:"320px 1fr",gap:16,height:"calc(100vh - 220px)",minHeight:500}}>

      {/* LEFT — Shipment List */}
      <div style={{display:"flex",flexDirection:"column",gap:10,overflow:"hidden"}}>

        {/* Search + filter */}
        <div style={{display:"flex",gap:8}}>
          <div style={{position:"relative",flex:1}}>
            <span style={{position:"absolute",left:10,top:"50%",transform:"translateY(-50%)",color:"#555",pointerEvents:"none"}}>
              <Ico n="search" s={13}/>
            </span>
            <input
              style={{background:"#0f0f1a",border:"1px solid #1a1a2e",color:"#e8e4dc",padding:"8px 10px 8px 32px",borderRadius:7,fontFamily:"'DM Sans',sans-serif",fontSize:12,outline:"none",width:"100%"}}
              placeholder="Search AWB or provider…"
              value={search} onChange={e=>setSearch(e.target.value)}
            />
          </div>
          <button className="btn bo" style={{padding:"6px 10px"}} onClick={handleRefresh}
            title="Refresh tracking">
            <span style={{display:"inline-block",animation:refreshing?"spin 1s linear infinite":undefined}}>
              <Ico n="refresh" s={14}/>
            </span>
          </button>
        </div>

        {/* Status filter chips */}
        <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
          {["All",...STATUSES].map(s=>(
            <button key={s} onClick={()=>setFilterStatus(s)}
              style={{padding:"3px 10px",borderRadius:20,border:`1px solid ${filterStatus===s?(statusColor[s]||"#f0a500"):"#222"}`,background:filterStatus===s?"#0f0f0f":"transparent",color:filterStatus===s?(statusColor[s]||"#f0a500"):"#555",fontSize:10,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",fontWeight:600,transition:"all .15s"}}>
              {s}{s!=="All"?` (${statusCounts[s]||0})`:""}
            </button>
          ))}
        </div>

        {/* Shipment cards */}
        <div style={{overflowY:"auto",display:"flex",flexDirection:"column",gap:7,flex:1,paddingRight:2}}>
          {filtered.map(t=>(
            <div key={t.awb} className={"trk-card"+(selected?.awb===t.awb?" sel":"")}
              onClick={()=>setSelected(t)}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:6}}>
                <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:11,fontWeight:600,color:selected?.awb===t.awb?"#f0a500":"#e8e4dc"}}>{t.awb}</div>
                <span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:10,background:(statusColor[t.status]||"#888")+"22",color:statusColor[t.status]||"#888",fontFamily:"'DM Sans',sans-serif"}}>
                  {t.status}
                </span>
              </div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div style={{fontSize:11,color:"#666",fontFamily:"'DM Sans',sans-serif"}}>
                  {t.origin.code} → {t.dest.code} · {t.provider}
                </div>
                <div style={{fontSize:10,color:"#444",fontFamily:"'DM Sans',sans-serif"}}>ETA: {t.eta}</div>
              </div>
              {t.hasError && (
                <div style={{marginTop:5,fontSize:10,color:"#e74c3c",fontFamily:"'DM Sans',sans-serif"}}>
                  ⚠ {t.errorType} · ₹{t.overcharge.toFixed(0)} overcharge
                </div>
              )}
            </div>
          ))}
          {filtered.length===0&&(
            <div style={{color:"#444",fontSize:12,textAlign:"center",paddingTop:40,fontFamily:"'DM Sans',sans-serif"}}>No shipments match your filter</div>
          )}
        </div>
      </div>

      {/* RIGHT — Detail Panel */}
      {selected && (
        <div style={{overflowY:"auto",display:"flex",flexDirection:"column",gap:14}}>

          {/* Header */}
          <div style={{background:"linear-gradient(135deg,#120f00,#0f0f1a)",border:"1px solid #2a1a00",borderRadius:10,padding:"16px 20px"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:10}}>
              <div>
                <div style={{fontSize:10,color:"#555",marginBottom:4,fontFamily:"'DM Sans',sans-serif",letterSpacing:"0.08em",textTransform:"uppercase"}}>Shipment Details</div>
                <div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:18,fontWeight:700,color:"#f0a500",marginBottom:4}}>{selected.awb}</div>
                <div style={{fontSize:12,color:"#888",fontFamily:"'DM Sans',sans-serif"}}>{selected.provider} · {selected.weight}g · {selected.origin.name} → {selected.dest.name}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <span style={{fontSize:12,fontWeight:700,padding:"5px 14px",borderRadius:20,background:(statusColor[selected.status]||"#888")+"22",color:statusColor[selected.status]||"#888",fontFamily:"'DM Sans',sans-serif",display:"inline-block",marginBottom:6}}>
                  {selected.status}
                </span>
                <div style={{fontSize:11,color:"#555",fontFamily:"'DM Sans',sans-serif"}}>ETA: <strong style={{color:"#e8e4dc"}}>{selected.eta}</strong></div>
              </div>
            </div>

            {/* Stats row */}
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:1,marginTop:16,background:"#1a1a2e",borderRadius:8,overflow:"hidden"}}>
              {[
                ["Origin",selected.origin.name,"#e8e4dc"],
                ["Destination",selected.dest.name,"#e8e4dc"],
                ["Weight",`${selected.weight}g`,"#e8e4dc"],
                selected.hasCOD?["COD Value",`₹${selected.orderVal}`,"#f0a500"]:["Type","Prepaid","#1abc9c"],
              ].map(([l,v,c])=>(
                <div key={l} style={{background:"#0f0f1a",padding:"10px 12px",textAlign:"center"}}>
                  <div style={{fontSize:9,color:"#555",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:3,fontFamily:"'DM Sans',sans-serif"}}>{l}</div>
                  <div style={{fontSize:13,fontWeight:700,color:c,fontFamily:"'Plus Jakarta Sans',sans-serif"}}>{v}</div>
                </div>
              ))}
            </div>

            {selected.hasError && (
              <div style={{marginTop:12,background:"#1a0808",border:"1px solid #e74c3c44",borderRadius:7,padding:"10px 14px",fontSize:12,color:"#e74c3c",fontFamily:"'DM Sans',sans-serif",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span>⚠ Billing Error Detected: <strong>{selected.errorType}</strong></span>
                <span style={{color:"#e74c3c",fontWeight:700,fontFamily:"'JetBrains Mono',monospace"}}>₹{selected.overcharge.toFixed(0)} overcharge</span>
              </div>
            )}
          </div>

          {/* Route Map + Timeline side by side */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>

            {/* Route Map */}
            <div>
              <div style={{fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:8,fontFamily:"'DM Sans',sans-serif"}}>Live Route</div>
              <RouteMap origin={selected.origin} dest={selected.dest} statusIdx={selected.statusIdx}/>
            </div>

            {/* Timeline */}
            <div>
              <div style={{fontSize:11,fontWeight:700,color:"#888",textTransform:"uppercase",letterSpacing:"0.08em",marginBottom:8,fontFamily:"'DM Sans',sans-serif"}}>Shipment Timeline</div>
              <div style={{background:"#0f0f1a",border:"1px solid #1a1a2e",borderRadius:10,padding:"16px 18px"}}>
                {selected.steps.map((step,i)=>{
                  const isDone    = i < selected.statusIdx;
                  const isActive  = i === selected.statusIdx;
                  const isPending = i > selected.statusIdx;
                  return (
                    <div key={i} className={`trk-step${isDone?" done":isActive?" active":""}`}>
                      <div className={`trk-dot${isDone?" done":isActive?" active":" pending"}`}>
                        {isDone ? "✓" : isActive ? step.icon : "○"}
                      </div>
                      <div style={{flex:1,paddingTop:4}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                          <div style={{fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:13,fontWeight:isDone||isActive?700:500,color:isDone?"#e8e4dc":isActive?"#f0a500":"#444"}}>{step.label}</div>
                          {!isPending&&<div style={{fontFamily:"'JetBrains Mono',monospace",fontSize:9,color:"#555",textAlign:"right"}}>{step.date}<br/>{step.time}</div>}
                        </div>
                        {!isPending&&<div style={{fontSize:11,color:"#555",marginTop:2,fontFamily:"'DM Sans',sans-serif"}}>{step.detail}</div>}
                        {isPending&&<div style={{fontSize:11,color:"#333",marginTop:2,fontFamily:"'DM Sans',sans-serif"}}>Pending</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Chat message formatter ── */
function formatMsg(text){
  return text
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/\n/g,"<br/>")
    .replace(/\*\*(.*?)\*\*/g,"<strong>$1</strong>")
    .replace(/₹(\d[\d,]*)/g,"<strong style='color:#f0a500'>₹$1</strong>");
}

export default function App(){
  const [stage,  setStage] = useState("upload");
  const [prog,   setProg]  = useState(0);
  const [lbl,    setLbl]   = useState("");
  const [elapsed,setEl]    = useState(0);
  const [data,   setData]  = useState([]);
  const [tab,    setTab]   = useState("summary");
  const [pf,     setPF]    = useState("All");
  const [ef,     setEF]    = useState("All");
  const [q,      setQ]     = useState("");
  const [inv,    setInv]   = useState(null);
  const [con,    setCon]   = useState(null);
  const [csvModal,setCsvModal]=useState(false);
  const [csvText, setCsvText] =useState("");
  const [muted,   setMuted]   =useState(false);
  const [chatOpen,setChatOpen]=useState(false);
  const [messages,setMessages]=useState([
    {role:"assistant", content:"👋 Hi! I'm your **Audit AI** — powered by Claude.\n\nI have full access to your live audit data. Ask me anything:\n- Which provider overcharges the most?\n- What's my total recoverable amount?\n- Break down errors by type\n- Tips to dispute weight overcharges\n- Any specific AWB number"}
  ]);
  const [chatInput,setChatInput]=useState("");
  const [chatLoading,setChatLoading]=useState(false);
  const chatEndRef=useRef();
  const invRef=useRef(), conRef=useRef(), tmr=useRef();

  const safespeak=(text,opts)=>{ if(!muted) speak(text,opts); };

  useEffect(()=>{ chatEndRef.current?.scrollIntoView({behavior:"smooth"}); },[messages]);

  const buildAuditContext=(data)=>{
    const errs=data.filter(r=>r.error);
    const totalBilledC=data.reduce((s,r)=>s+r.billedTotal,0);
    const totalCorrectC=data.reduce((s,r)=>s+r.correctTotal,0);
    const totalOverC=errs.reduce((s,r)=>s+(r.error?.overcharge||0),0);
    const byTypeC=errs.reduce((a,r)=>{a[r.error.type]=(a[r.error.type]||0)+1;return a;},{});
    const oByTypeC=errs.reduce((a,r)=>{a[r.error.type]=(a[r.error.type]||0)+r.error.overcharge;return a;},{});
    const byProvC=errs.reduce((a,r)=>{a[r.provider]=(a[r.provider]||0)+1;return a;},{});
    const sample=errs.slice(0,8).map(r=>({awb:r.awb,provider:r.provider,error:r.error.type,overcharge:r.error.overcharge.toFixed(2),date:r.date}));
    return `You are an expert logistics billing analyst AI embedded in a logistics invoice audit tool.

AUDIT SUMMARY:
- Total shipments audited: ${data.length}
- Error line items: ${errs.length} (${((errs.length/data.length)*100).toFixed(1)}%)
- Total billed: ₹${Math.round(totalBilledC).toLocaleString("en-IN")}
- Verified correct: ₹${Math.round(totalCorrectC).toLocaleString("en-IN")}
- Total overcharges: ₹${Math.round(totalOverC).toLocaleString("en-IN")}

ERRORS BY TYPE:
${Object.entries(byTypeC).sort((a,b)=>b[1]-a[1]).map(([t,c])=>`- ${t}: ${c} occurrences, ₹${Math.round(oByTypeC[t]).toLocaleString("en-IN")} overcharged`).join("\n")}

ERRORS BY PROVIDER:
${Object.entries(byProvC).sort((a,b)=>b[1]-a[1]).map(([p,c])=>`- ${p}: ${c} errors`).join("\n")}

SAMPLE ERROR RECORDS (first 8):
${sample.map(r=>`- ${r.awb} | ${r.provider} | ${r.error} | ₹${r.overcharge} | ${r.date}`).join("\n")}

CONTRACT RATES (base freight per zone):
${Object.entries(CONTRACTS).map(([p,c])=>`- ${p}: Zone A=₹${c.zones.A}, B=₹${c.zones.B}, C=₹${c.zones.C}, D=₹${c.zones.D}, E=₹${c.zones.E} | Extra/500g=₹${c.extra} | COD=${c.codPct}% | RTO=${c.rtoPct}% | Fuel=${c.fuel}%`).join("\n")}

Answer questions concisely and professionally. Use ₹ for amounts. Be specific with numbers from the audit. Format responses clearly with line breaks for readability. When giving recommendations, be actionable and direct.`;
  };

  const sendMessage=async()=>{
    if(!chatInput.trim()||chatLoading) return;

    // Guard: must have audit data loaded
    if(!data || data.length===0){
      setMessages(m=>[...m,
        {role:"user",content:chatInput.trim()},
        {role:"assistant",content:"⚠️ Please run an audit first — I need your shipment data to answer accurately. Click **⚡ Run AI Audit** on the upload screen."}
      ]);
      setChatInput("");
      return;
    }

    const userMsg={role:"user",content:chatInput.trim()};
    setMessages(m=>[...m,userMsg]);
    setChatInput("");
    setChatLoading(true);

    try{
      const context=buildAuditContext(data);

      // Build clean alternating history — Claude API requires:
      // 1. Must start with a user message (never assistant)
      // 2. Must strictly alternate user → assistant → user
      let history=messages
        .filter(m=>m.role==="user"||m.role==="assistant")
        .slice(-12);

      // Drop any leading assistant messages so first is always user
      while(history.length>0 && history[0].role==="assistant") history=history.slice(1);

      // Ensure strict alternation (no consecutive same-role messages)
      const cleanHistory=[];
      for(const msg of history){
        const last=cleanHistory[cleanHistory.length-1];
        if(last && last.role===msg.role) continue; // skip duplicate roles
        cleanHistory.push({role:msg.role, content:String(msg.content)});
      }

      // Final check: if last item is user (same as new message), drop it to avoid back-to-back user
      if(cleanHistory.length>0 && cleanHistory[cleanHistory.length-1].role==="user"){
        cleanHistory.pop();
      }

      const payload={
        model:"claude-sonnet-4-6",
        max_tokens:1000,
        system:context,
        messages:[
          ...cleanHistory,
          {role:"user", content:String(userMsg.content)}
        ],
      };

      const response=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify(payload)
      });

      const d=await response.json();

      if(d.error){
        // Show the actual API error so it's debuggable
        const errMsg=d.error.message||JSON.stringify(d.error);
        setMessages(m=>[...m,{role:"assistant",content:`⚠️ API error: ${errMsg}`}]);
      } else {
        const reply=d.content?.[0]?.text;
        if(!reply){
          setMessages(m=>[...m,{role:"assistant",content:"⚠️ Empty response from Claude — please try again."}]);
        } else {
          setMessages(m=>[...m,{role:"assistant",content:reply}]);
        }
      }
    }catch(e){
      setMessages(m=>[...m,{role:"assistant",content:`⚠️ Network error: ${e.message}`}]);
    }
    setChatLoading(false);
  };

  /* ── Read file as text (CSV/TXT) or convert XLS/XLSX to CSV via SheetJS ── */
  const readFileAsText = async (file) => {
    const ext = file.name.split(".").pop().toLowerCase();

    // CSV / TXT — read directly
    if(["csv","txt"].includes(ext)){
      return await new Promise((resolve,reject)=>{
        const r=new FileReader();
        r.onload=e=>resolve(e.target.result);
        r.onerror=reject;
        r.readAsText(file);
      });
    }

    // XLS / XLSX — load SheetJS then convert to CSV
    if(["xls","xlsx"].includes(ext)){
      if(!window.XLSX){
        await new Promise((res,rej)=>{
          const s=document.createElement("script");
          s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
          s.onload=res; s.onerror=rej;
          document.head.appendChild(s);
        });
      }
      const ab = await file.arrayBuffer();
      const wb = window.XLSX.read(ab,{type:"array"});
      const ws = wb.Sheets[wb.SheetNames[0]];
      return window.XLSX.utils.sheet_to_csv(ws);
    }

    // PDF — read as base64, return special marker
    if(ext==="pdf"){
      const b64 = await new Promise((resolve,reject)=>{
        const r=new FileReader();
        r.onload=e=>resolve(e.target.result.split(",")[1]);
        r.onerror=reject;
        r.readAsDataURL(file);
      });
      return {isPDF:true, b64};
    }

    // Fallback — try plain text
    return await new Promise((resolve,reject)=>{
      const r=new FileReader();
      r.onload=e=>resolve(e.target.result);
      r.onerror=reject;
      r.readAsText(file);
    });
  };

  /* ── Extract AWB data from invoice using Claude API ── */
  const extractWithClaude = async (invoiceFile, contractFile, onStatus) => {
    onStatus("Reading invoice file…");
    const invoiceData = await readFileAsText(invoiceFile);

    let contractText = "";
    if(contractFile){
      onStatus("Reading rate contract…");
      const cd = await readFileAsText(contractFile);
      contractText = typeof cd==="string" ? cd.slice(0,30000) : "";
    }

    onStatus("Sending to Claude AI for analysis…");

    // Build message content
    const userContent = [];

    if(invoiceData && invoiceData.isPDF){
      // PDF invoice
      userContent.push({
        type:"document",
        source:{type:"base64", media_type:"application/pdf", data:invoiceData.b64}
      });
    } else {
      // CSV/text invoice
      const textContent = typeof invoiceData==="string" ? invoiceData.slice(0,60000) : String(invoiceData).slice(0,60000);
      userContent.push({
        type:"text",
        text:"INVOICE DATA:\n```csv\n"+textContent+"\n```"
      });
    }

    if(contractText){
      userContent.push({
        type:"text",
        text:"\n\nRATE CONTRACT DATA:\n```\n"+contractText+"\n```"
      });
    }

    userContent.push({
      type:"text",
      text:`You are a data extraction assistant. Extract every shipment row from this logistics invoice.

Return ONLY a valid JSON array — no markdown, no explanation, no extra text.
Start with [ and end with ].

Each object must have ONLY these fields — just the raw values from the invoice, no calculations:
{
  "awb": "AWB or tracking number as string",
  "provider": "courier name e.g. Delhivery / BlueDart / Ecom Express / Shadowfax",
  "date": "shipment date as string",
  "origin": "origin pincode or city",
  "destination": "destination pincode or city",
  "weight": actual weight in grams as number,
  "bWeight": billed weight in grams as number (same as weight if not shown separately),
  "zone": "delivery zone letter A B C D or E",
  "bZone": "billed zone letter (same as zone if not shown separately)",
  "hasCOD": true or false,
  "orderVal": COD order value as number or 0,
  "isRTO": true or false,
  "hasODA": true or false,
  "bBase": billed base freight charge as number,
  "bFuel": billed fuel surcharge as number,
  "bCOD": billed COD charge as number,
  "bRTO": billed RTO charge as number,
  "bODA": billed ODA charge as number,
  "extraChg": any other charges billed as number or 0,
  "billedTotal": total amount billed as number
}

Do NOT calculate correct rates. Do NOT detect errors. Just extract what is in the invoice.
START RESPONSE WITH [ AND END WITH ] ONLY.`
    });

    const resp = await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        model:"claude-sonnet-4-6",
        max_tokens:4096,
        messages:[{role:"user",content:userContent}]
      })
    });

    const d = await resp.json();
    if(d.error) throw new Error("Claude API: "+(d.error.message||JSON.stringify(d.error)));

    const raw = (d.content?.[0]?.text||"").trim();
    if(!raw) throw new Error("Claude returned an empty response");

    // Robust JSON extraction — find outermost [ ... ]
    const start = raw.indexOf("[");
    const end   = raw.lastIndexOf("]");
    if(start===-1||end===-1||end<=start)
      throw new Error("No JSON array found in response. Got: "+raw.slice(0,300));

    let parsed;
    try { parsed = JSON.parse(raw.slice(start, end+1)); }
    catch(e){ throw new Error("JSON parse failed: "+e.message+". Snippet: "+raw.slice(start,start+300)); }

    if(!Array.isArray(parsed)||parsed.length===0)
      throw new Error("No shipment rows found in invoice. Make sure the file contains data rows.");

    // Normalise raw extracted fields only
    return parsed.map((r,i)=>({
      id:          i+1,
      awb:         String(r.awb||"AWB"+String(i+1).padStart(7,"0")),
      provider:    String(r.provider||"Unknown"),
      date:        String(r.date||new Date().toLocaleDateString("en-IN")),
      origin:      String(r.origin||""),
      destination: String(r.destination||""),
      weight:      Math.max(1, Number(r.weight)||500),
      bWeight:     Math.max(1, Number(r.bWeight)||Number(r.weight)||500),
      zone:        String(r.zone||"A").toUpperCase().charAt(0),
      bZone:       String(r.bZone||r.zone||"A").toUpperCase().charAt(0),
      hasCOD:      Boolean(r.hasCOD),
      orderVal:    Number(r.orderVal)||0,
      isRTO:       Boolean(r.isRTO),
      hasODA:      Boolean(r.hasODA),
      bBase:       Number(r.bBase)||0,
      bFuel:       Number(r.bFuel)||0,
      bCOD:        Number(r.bCOD)||0,
      bRTO:        Number(r.bRTO)||0,
      bODA:        Number(r.bODA)||0,
      extraChg:    Number(r.extraChg)||0,
      billedTotal: Number(r.billedTotal)||
                   parseFloat(((Number(r.bBase)||0)+(Number(r.bFuel)||0)+(Number(r.bCOD)||0)+(Number(r.bRTO)||0)+(Number(r.bODA)||0)+(Number(r.extraChg)||0)).toFixed(2)),
    }));
  };

  /* ── Cross-check extracted rows against contract rates (all done locally, no AI) ── */
  const crossCheckLocally = (rows) => {
    const awbSeen = {};
    return rows.map((r,i) => {
      // Pick contract — fall back to Delhivery if provider not recognised
      const providerKey = Object.keys(CONTRACTS).find(k=>r.provider.toLowerCase().includes(k.toLowerCase())) || Object.keys(CONTRACTS)[0];
      const c = CONTRACTS[providerKey];

      // Correct rate calculations
      const extraSlabs = Math.max(0, Math.ceil((r.weight - 500) / 500));
      const cBase  = parseFloat((c.zones[r.zone] + extraSlabs * c.extra).toFixed(2));
      const cFuel  = parseFloat((cBase * c.fuel / 100).toFixed(2));
      const cCOD   = r.hasCOD ? Math.max(c.codMin, parseFloat((r.orderVal * c.codPct / 100).toFixed(2))) : 0;
      const cRTO   = r.isRTO  ? parseFloat((cBase * c.rtoPct / 100).toFixed(2)) : 0;
      const cODA   = r.hasODA ? c.oda : 0;
      const correctTotal = parseFloat((cBase + cFuel + cCOD + cRTO + cODA).toFixed(2));

      // Error detection — one error per shipment (most severe wins)
      let error = null;

      // Duplicate AWB
      if(awbSeen[r.awb]){
        error = {type:"Duplicate AWB", overcharge: parseFloat(r.billedTotal.toFixed(2))};
      }
      awbSeen[r.awb] = true;

      // Weight overcharge — billed for a higher slab
      if(!error && r.bWeight > r.weight + 499){
        const billedSlabs = Math.max(0, Math.ceil((r.bWeight - 500) / 500));
        const correctSlabs = extraSlabs;
        const over = parseFloat(((billedSlabs - correctSlabs) * c.extra).toFixed(2));
        if(over > 0) error = {type:"Weight Overcharge", overcharge: over};
      }

      // Zone mismatch
      if(!error && r.bZone !== r.zone){
        const bBase2 = parseFloat((c.zones[r.bZone] + extraSlabs * c.extra).toFixed(2));
        const over = parseFloat((bBase2 - cBase).toFixed(2));
        if(over > 0) error = {type:"Zone Mismatch", overcharge: over};
      }

      // Rate deviation — billed base > correct by more than 2%
      if(!error && r.bBase > 0 && r.bBase > cBase * 1.02){
        error = {type:"Rate Deviation", overcharge: parseFloat((r.bBase - cBase).toFixed(2))};
      }

      // Incorrect COD fee
      if(!error && r.hasCOD && r.bCOD > cCOD + 2){
        error = {type:"Incorrect COD Fee", overcharge: parseFloat((r.bCOD - cCOD).toFixed(2))};
      }

      // RTO overcharge
      if(!error && r.isRTO && r.bRTO > 0 && r.bRTO > cRTO * 1.05){
        error = {type:"RTO Overcharge", overcharge: parseFloat((r.bRTO - cRTO).toFixed(2))};
      }

      // Non-contracted surcharge
      if(!error && r.extraChg > 0){
        error = {type:"Non-contracted Surcharge", overcharge: r.extraChg};
      }

      return {
        ...r,
        provider:    providerKey,
        cBase, cFuel, cCOD, cRTO, cODA,
        correctTotal,
        error,
      };
    });
  };

  const runAudit=async()=>{
    setStage("processing"); setEl(0); setProg(0); setLbl("");
    tmr.current=setInterval(()=>setEl(t=>parseFloat((t+0.1).toFixed(1))),100);

    const hasFiles = !!inv;

    try {
      if(hasFiles){
        // ── REAL FILE AUDIT ──
        let result;
        try {
          const extracted = await extractWithClaude(inv, con, (msg)=>{ setLbl(msg); setProg(p=>Math.min(p+12,75)); });
          setLbl(`Cross-checking ${extracted.length} shipments against contract rates…`); setProg(88);
          await new Promise(r=>setTimeout(r,350));
          result = crossCheckLocally(extracted);
        } catch(extractErr) {
          clearInterval(tmr.current);
          // Show error IN the processing screen, don't alert+redirect
          setLbl("❌ "+extractErr.message);
          setProg(0);
          setTimeout(()=>setStage("upload"), 3500);
          return;
        }

        setProg(100); setLbl(`✓ ${result.length} shipments extracted and audited`);
        await new Promise(r=>setTimeout(r,700));
        clearInterval(tmr.current);
        setData(result);
        setStage("dash");

        const errs=result.filter(r=>r.error);
        const total=errs.reduce((s,r)=>s+(r.error?.overcharge||0),0);
        setTimeout(()=>{
          safespeak(
            `Real invoice audit complete. ${result.length} shipments analysed. `+
            `Found ${errs.length} billing errors. `+
            `Total overcharges: Rupees ${Math.round(total).toLocaleString("en-IN")}. `+
            `Payout file ready.`,
            {rate:0.95,pitch:1.05}
          );
        },600);

      } else {
        // ── DEMO MODE ──
        const steps=[
          ["Reading demo invoice…",15],["Parsing demo rate contract…",30],
          ["Extracting 847 AWB line items…",48],["Cross-checking zones and weights…",63],
          ["Validating COD & RTO charges…",77],["Scanning for duplicate AWBs…",87],
          ["Flagging non-contracted surcharges…",94],["Building discrepancy report…",100],
        ];
        for(const [label,pct] of steps){
          setLbl(label); setProg(pct);
          await new Promise(r=>setTimeout(r,320));
        }
        clearInterval(tmr.current);
        const result=generateData();
        setData(result);
        setStage("dash");
        const errs=result.filter(r=>r.error);
        const total=errs.reduce((s,r)=>s+(r.error?.overcharge||0),0);
        setTimeout(()=>{
          safespeak(
            `Demo audit complete. 847 shipments analysed in under 3 minutes. `+
            `Found ${errs.length} billing errors. `+
            `Total overcharges detected: Rupees ${Math.round(total).toLocaleString("en-IN")}. `+
            `Your payout file is ready for download.`,
            {rate:0.95,pitch:1.05}
          );
        },600);
      }
    } catch(e) {
      clearInterval(tmr.current);
      setLbl("❌ Unexpected error: "+e.message);
      setProg(0);
      setTimeout(()=>setStage("upload"), 3500);
    }
  };

  const errors=data.filter(r=>r.error);
  const totalBilled=data.reduce((s,r)=>s+r.billedTotal,0);
  const totalCorr=data.reduce((s,r)=>s+r.correctTotal,0);
  const totalOver=errors.reduce((s,r)=>s+(r.error?.overcharge||0),0);
  const byType=errors.reduce((a,r)=>{a[r.error.type]=(a[r.error.type]||0)+1;return a;},{});
  const oByType=errors.reduce((a,r)=>{a[r.error.type]=(a[r.error.type]||0)+r.error.overcharge;return a;},{});
  const byProv=errors.reduce((a,r)=>{a[r.provider]=(a[r.provider]||0)+1;return a;},{});
  const maxO=Math.max(...Object.values(oByType),1);
  const maxP=Math.max(...Object.values(byProv),1);
  const filtered=data.filter(r=>{
    const pm=pf==="All"||r.provider===pf;
    const em=ef==="All"||(ef==="Errors Only"?!!r.error:!r.error);
    const sm=!q||r.awb.toLowerCase().includes(q.toLowerCase())||r.provider.toLowerCase().includes(q.toLowerCase());
    return pm&&em&&sm;
  });

  const exportXLSX = async () => {
    // Load SheetJS dynamically
    if (!window.XLSX) {
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
        s.onload = resolve; s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    const XL = window.XLSX;

    /* ── Sheet 1: All Line Items ── */
    const headers = ["AWB","Provider","Date","Origin","Destination","Zone Billed","Zone Correct","Weight Billed (g)","Weight Actual (g)","Base Freight (₹)","Fuel Surcharge (₹)","COD Charges (₹)","RTO Charges (₹)","ODA (₹)","Billed Total (₹)","Correct Total (₹)","Overcharge (₹)","Error Type","Status"];
    const rows = data.map(r => [
      r.awb, r.provider, r.date, r.origin, r.destination,
      r.bZone, r.zone, r.bWeight, r.weight,
      parseFloat(r.bBase.toFixed(2)),
      parseFloat(r.bFuel.toFixed(2)),
      r.hasCOD ? parseFloat(r.bCOD.toFixed(2)) : 0,
      r.isRTO  ? parseFloat(r.bRTO.toFixed(2)) : 0,
      r.hasODA ? r.bODA : 0,
      parseFloat(r.billedTotal.toFixed(2)),
      parseFloat(r.correctTotal.toFixed(2)),
      parseFloat((r.error?.overcharge||0).toFixed(2)),
      r.error?.type || "",
      r.error ? "ERROR" : "OK",
    ]);

    const ws1 = XL.utils.aoa_to_sheet([headers, ...rows]);

    // Column widths
    ws1["!cols"] = [
      {wch:16},{wch:14},{wch:12},{wch:10},{wch:10},
      {wch:10},{wch:10},{wch:14},{wch:14},
      {wch:14},{wch:16},{wch:14},{wch:14},{wch:10},
      {wch:16},{wch:16},{wch:14},{wch:24},{wch:8},
    ];

    // Style header row
    headers.forEach((_,ci) => {
      const cell = XL.utils.encode_cell({r:0, c:ci});
      if(!ws1[cell]) ws1[cell] = {};
      ws1[cell].s = {
        font:    { bold:true, color:{rgb:"FFFFFFFF"}, name:"DM Sans", sz:10 },
        fill:    { fgColor:{rgb:"FF0F0F1A"} },
        border:  { bottom:{style:"thin", color:{rgb:"FF333333"}} },
        alignment: { horizontal:"center", vertical:"center", wrapText:true },
      };
    });

    // Style data rows — highlight errors
    rows.forEach((row, ri) => {
      const isError = row[17] !== "";
      const isOK    = !isError;
      headers.forEach((_,ci) => {
        const cell = XL.utils.encode_cell({r:ri+1, c:ci});
        if(!ws1[cell]) return;
        ws1[cell].s = {
          fill: { fgColor:{ rgb: isError ? "FF1A0808" : "FF080810" } },
          font: {
            color:{ rgb:
              ci===16 && isError ? "FFE74C3C" :   // Overcharge col red
              ci===15 ? "FF1ABC9C" :               // Correct total green
              ci===0  && isError ? "FFF0A500" :    // AWB amber on error
              ci===18 ? (isError?"FFE74C3C":"FF1ABC9C") : // Status
              "FFE8E4DC"
            },
            name:"JetBrains Mono", sz:9,
            bold: ci===16 && isError,
          },
          alignment:{ vertical:"center" },
        };
      });
    });

    /* ── Sheet 2: Discrepancies Only ── */
    const errHeaders = ["AWB","Provider","Date","Zone Billed","Zone Correct","Weight Billed","Weight Actual","Billed Total (₹)","Correct Total (₹)","Overcharge (₹)","Error Type"];
    const errRows = data.filter(r=>r.error).map(r=>[
      r.awb, r.provider, r.date, r.bZone, r.zone,
      r.bWeight, r.weight,
      parseFloat(r.billedTotal.toFixed(2)),
      parseFloat(r.correctTotal.toFixed(2)),
      parseFloat((r.error?.overcharge||0).toFixed(2)),
      r.error?.type||"",
    ]);
    const ws2 = XL.utils.aoa_to_sheet([errHeaders, ...errRows]);
    ws2["!cols"] = [{wch:16},{wch:14},{wch:12},{wch:10},{wch:10},{wch:14},{wch:14},{wch:16},{wch:16},{wch:14},{wch:24}];

    /* ── Sheet 3: Summary ── */
    const errCount    = data.filter(r=>r.error).length;
    const cleanCount  = data.length - errCount;
    const totalBilledV  = data.reduce((s,r)=>s+r.billedTotal,0);
    const totalCorrectV = data.reduce((s,r)=>s+r.correctTotal,0);
    const totalOverV    = data.filter(r=>r.error).reduce((s,r)=>s+(r.error?.overcharge||0),0);

    const errByType = data.filter(r=>r.error).reduce((a,r)=>{
      a[r.error.type] = (a[r.error.type]||{count:0,amount:0});
      a[r.error.type].count++;
      a[r.error.type].amount += r.error.overcharge;
      return a;
    },{});
    const errByProv = data.filter(r=>r.error).reduce((a,r)=>{
      a[r.provider] = (a[r.provider]||0)+1; return a;
    },{});

    const summaryData = [
      ["LOGISTICS INVOICE AUDIT REPORT","",""],
      ["Generated","", new Date().toLocaleDateString("en-IN")],
      ["","",""],
      ["OVERVIEW","",""],
      ["Total Shipments Audited", "", data.length],
      ["Error Line Items",        "", errCount],
      ["Clean Shipments",         "", cleanCount],
      ["","",""],
      ["FINANCIALS","",""],
      ["Total Billed Amount (₹)", "", parseFloat(totalBilledV.toFixed(2))],
      ["Verified Amount (₹)",     "", parseFloat(totalCorrectV.toFixed(2))],
      ["Total Overcharges (₹)",   "", parseFloat(totalOverV.toFixed(2))],
      ["Overcharge Rate",         "", ((totalOverV/totalBilledV)*100).toFixed(2)+"%"],
      ["","",""],
      ["ERRORS BY TYPE","Count","Overcharge (₹)"],
      ...Object.entries(errByType).sort((a,b)=>b[1].amount-a[1].amount).map(([t,v])=>[t, v.count, parseFloat(v.amount.toFixed(2))]),
      ["","",""],
      ["ERRORS BY PROVIDER","Count",""],
      ...Object.entries(errByProv).sort((a,b)=>b[1]-a[1]).map(([p,c])=>[p, c, ""]),
    ];

    const ws3 = XL.utils.aoa_to_sheet(summaryData);
    ws3["!cols"] = [{wch:32},{wch:12},{wch:20}];

    /* ── Build Workbook ── */
    const wb = XL.utils.book_new();
    XL.utils.book_append_sheet(wb, ws1, "All Line Items");
    XL.utils.book_append_sheet(wb, ws2, "Discrepancies");
    XL.utils.book_append_sheet(wb, ws3, "Summary");

    // Write and download
    const wbout = XL.write(wb, { bookType:"xlsx", type:"array" });
    const blob  = new Blob([wbout], { type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url   = URL.createObjectURL(blob);
    const a     = document.createElement("a");
    a.href = url; a.download = "logistics_audit_payout.xlsx"; a.style.display="none";
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);

    // Also set CSV fallback text for modal
    const h2=["AWB","Provider","Date","Zone Billed","Zone Correct","Weight Billed(g)","Weight Actual(g)","Billed Total","Correct Total","Overcharge","Error Type"];
    const b2=data.map(r=>[r.awb,r.provider,r.date,r.bZone,r.zone,r.bWeight,r.weight,r.billedTotal.toFixed(2),r.correctTotal.toFixed(2),(r.error?.overcharge||0).toFixed(2),r.error?.type||""]);
    setCsvText([h2,...b2].map(row=>row.join(",")).join("\n"));
    setTimeout(()=>setCsvModal(true), 500);
  };
  const exportCSV = exportXLSX;

  /* ── Demo Pitch ── */
  if(stage==="demopitch") return(
    <DemoPitch
      onDone={()=>{setData(generateData());setEl(3.1);setStage("dash");}}
      onSkip={()=>{setData(generateData());setEl(3.1);setStage("dash");}}
    />
  );

  /* ── Upload ── */
  if(stage==="upload") return(
    <div style={{minHeight:"100vh",background:"#080810",color:"#e8e4dc",fontFamily:"'JetBrains Mono',monospace",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"40px 20px"}}>
      <style>{CSS}</style>
      <div style={{maxWidth:660,width:"100%"}}>
        <div style={{marginBottom:44}}>
          <div className="mono" style={{fontSize:11,letterSpacing:"0.25em",color:"#f0a500",textTransform:"uppercase",marginBottom:12}}>◈ SupplyChain AI</div>
          <h1 className="syne" style={{fontSize:"clamp(32px,5vw,50px)",fontWeight:800,lineHeight:1.1,marginBottom:14}}>Stop paying<br/>for their mistakes.</h1>
          <p style={{color:"#777",fontSize:14,lineHeight:1.8,maxWidth:460}}>Upload your logistics invoice + rate contract. AI cross-checks every charge in minutes, not days.</p>
          <div style={{marginTop:14,display:"flex",flexWrap:"wrap",gap:6}}>
            {["847 line items","3 minutes","₹18,400 overcharges found"].map(t=>(
              <span key={t} style={{display:"inline-block",background:"#1a1100",border:"1px solid #f0a500",color:"#f0a500",fontSize:11,padding:"3px 10px",borderRadius:4}}>{t}</span>
            ))}
          </div>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14,marginBottom:18}}>
          {[{file:inv,set:setInv,ref:invRef,label:"Logistics Invoice",sub:"PDF · CSV · XLS",icon:"file"},{file:con,set:setCon,ref:conRef,label:"Rate Contract",sub:"PDF · DOC · XLS",icon:"package"}].map(({file,set,ref,label,sub,icon})=>(
            <div key={label} className={"uz"+(file?" has":"")} onClick={()=>ref.current?.click()}>
              <input ref={ref} type="file" style={{display:"none"}} accept=".pdf,.csv,.xlsx,.xls,.doc,.docx" onChange={e=>set(e.target.files[0]||null)}/>
              <div style={{color:file?"#f0a500":"#444",marginBottom:10}}><Ico n={file?"check":icon} s={26}/></div>
              <div style={{fontSize:13,fontWeight:700,color:file?"#f0a500":"#e8e4dc",marginBottom:4}}>{file?file.name:label}</div>
              <div style={{fontSize:11,color:"#555"}}>{file?"✓ Ready":sub}</div>
            </div>
          ))}
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:18}}>
          <button className="btn bg" style={{padding:"14px",fontSize:13,justifyContent:"center",borderRadius:8,position:"relative"}} onClick={runAudit}>
            {inv ? "⚡ Audit Real Invoice" : "⚡ Run Demo Audit"}
          </button>
          <button style={{padding:"14px",fontSize:13,justifyContent:"center",borderRadius:8,cursor:"pointer",fontWeight:700,fontFamily:"'JetBrains Mono',monospace",background:"transparent",border:"1.5px solid #f0a500",color:"#f0a500",display:"flex",alignItems:"center",gap:8,transition:"all .2s"}}
            onMouseEnter={e=>{e.currentTarget.style.background="#1a1100";}}
            onMouseLeave={e=>{e.currentTarget.style.background="transparent";}}
            onClick={()=>setStage("demopitch")}>
            <Ico n="play" s={14}/> Run Demo Pitch
          </button>
        </div>
        <div style={{background:"#0d0d18",border:"1px solid #1a1a2e",borderRadius:8,padding:"11px 14px",marginBottom:0,fontSize:11,color:"#555"}}>
          {inv
            ? <><span style={{color:"#1abc9c"}}>✓ Real mode:</span> Claude AI will read your actual invoice, extract every AWB, cross-check against your contract, and flag real overcharges.</>
            : <><span style={{color:"#f0a500"}}>Demo mode:</span> No files needed — 847 sample shipments with embedded errors are ready. Upload your invoice to audit real charges.</>
          }
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:1,marginTop:28,background:"#1a1a2a",borderRadius:8,overflow:"hidden"}}>
          {[["3.9 hrs","Avg time saved"],["4.2%","Avg overcharge rate"],["4","Providers"]].map(([v,l])=>(
            <div key={l} style={{background:"#0f0f1a",padding:"16px 14px",textAlign:"center"}}>
              <div className="syne" style={{fontSize:20,fontWeight:800,color:"#f0a500"}}>{v}</div>
              <div style={{fontSize:10,color:"#555",marginTop:4}}>{l}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  /* ── Processing ── */
  if(stage==="processing") return(
    <div style={{minHeight:"100vh",background:"#080810",color:"#e8e4dc",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:40}}>
      <style>{CSS}</style>
      <div style={{maxWidth:440,width:"100%",textAlign:"center"}}>
        <div className="mono" style={{fontSize:11,letterSpacing:"0.25em",color:"#f0a500",marginBottom:28,textTransform:"uppercase"}}>◈ SupplyChain AI</div>
        <div style={{position:"relative",background:"#0f0f1a",border:"1px solid #1a1a2e",borderRadius:12,padding:"38px 28px",marginBottom:26,overflow:"hidden"}}>
          <div className="sl"/>
          <div className="pulse" style={{fontSize:46,marginBottom:12}}>⚡</div>
          <div className="syne" style={{fontSize:22,fontWeight:800,marginBottom:8}}>{inv?"Auditing your invoice with Claude AI":"Auditing 847 demo shipments"}</div>
          <div className="mono" style={{color:"#f0a500",fontSize:12,marginBottom:20,minHeight:16}}>{lbl}</div>
          <div style={{background:"#1a1a2e",borderRadius:3,height:5,overflow:"hidden",marginBottom:10}}>
            <div style={{height:"100%",borderRadius:3,background:"linear-gradient(90deg,#f0a500,#ffb800)",width:`${prog}%`,transition:"width .35s ease"}}/>
          </div>
          <div className="mono" style={{fontSize:11,color:"#555",display:"flex",justifyContent:"space-between"}}>
            <span>{prog}% complete</span><span>{elapsed.toFixed(1)}s elapsed</span>
          </div>
        </div>
        {[["Extract","Parse documents",30],["Cross-check","Verify charges",87],["Payout file","Generate output",100]].map(([n,s,th])=>{
          const done=prog>=th,active=!done&&prog>=(th===30?0:th===87?30:87);
          return(
            <div key={n} style={{display:"flex",alignItems:"center",gap:12,marginBottom:10,justifyContent:"center"}}>
              <div style={{width:22,height:22,borderRadius:"50%",flexShrink:0,background:done?"#f0a500":active?"#1a1200":"#111",border:`2px solid ${done?"#f0a500":active?"#f0a500":"#2a2a3a"}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,color:"#080810",fontWeight:700}}>
                {done?"✓":""}
              </div>
              <div style={{textAlign:"left"}}>
                <div className="mono" style={{fontSize:12,color:done?"#f0a500":active?"#e8e4dc":"#444"}}>{n}</div>
                <div className="mono" style={{fontSize:10,color:"#444"}}>{s}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  /* ── Dashboard ── */
  return(
    <div className="fi" style={{minHeight:"100vh",background:"#080810",color:"#e8e4dc",fontFamily:"'JetBrains Mono',monospace",fontSize:13}}>
      <style>{CSS}</style>

      {/* CSV Modal */}
      {csvModal&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.85)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center",padding:24}}>
          <div style={{background:"#0f0f1a",border:"1px solid #f0a500",borderRadius:12,padding:28,maxWidth:700,width:"100%",maxHeight:"80vh",display:"flex",flexDirection:"column"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
              <div>
                <div className="syne" style={{fontWeight:800,fontSize:16,color:"#f0a500"}}>Payout CSV Ready</div>
                <div style={{fontSize:11,color:"#555",marginTop:2}}>{data.length} rows · .xlsx downloaded — copy CSV below as fallback</div>
              </div>
              <button className="btn bo" onClick={()=>setCsvModal(false)} style={{padding:"5px 12px"}}>✕</button>
            </div>
            <textarea readOnly value={csvText} style={{flex:1,background:"#080810",border:"1px solid #1a1a2e",borderRadius:8,padding:14,color:"#e8e4dc",fontFamily:"'JetBrains Mono',monospace",fontSize:10,lineHeight:1.7,resize:"none",outline:"none",overflowY:"auto",minHeight:240}}/>
            <div style={{display:"flex",gap:10,marginTop:14}}>
              <button className="btn bg" style={{flex:1,justifyContent:"center"}} onClick={()=>navigator.clipboard.writeText(csvText).then(()=>alert("Copied!")).catch(()=>alert("Select all & copy manually."))}>
                Copy to Clipboard
              </button>
              <button className="btn bo" onClick={()=>{const a=document.createElement("a");a.href="data:text/csv;charset=utf-8,"+encodeURIComponent(csvText);a.download="logistics_audit_payout.csv";document.body.appendChild(a);a.click();document.body.removeChild(a);}}>
                <Ico n="download" s={12}/> Download CSV Fallback
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Topbar */}
      <div style={{borderBottom:"1px solid #1a1a2e",padding:"13px 22px",display:"flex",alignItems:"center",justifyContent:"space-between",background:"#080810",position:"sticky",top:0,zIndex:20}}>
        <div style={{display:"flex",alignItems:"center",gap:14}}>
          <span className="syne" style={{fontWeight:800,fontSize:16,color:"#f0a500"}}>◈ SupplyChain AI</span>
          <span style={{fontSize:10,color:"#444"}}>847 shipments · {elapsed.toFixed(1)}s</span>
        </div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          <button className="btn bo" style={{fontSize:11,padding:"6px 12px",borderColor:"#f0a50044",color:"#f0a500"}} onClick={()=>setStage("demopitch")}>
            <Ico n="play" s={11}/> Demo Pitch
          </button>
          <button className="btn bo" style={{fontSize:11,padding:"6px 12px",borderColor:muted?"#444":"#1abc9c55",color:muted?"#555":"#1abc9c"}}
            onClick={()=>{ setMuted(m=>!m); window.speechSynthesis&&window.speechSynthesis.cancel(); }}>
            {muted?"🔇 Muted":"🔊 Voice"}
          </button>
          <button className="btn bo" onClick={()=>{setStage("upload");setData([]);setProg(0);}}>New Audit</button>
          <button className="btn bg" onClick={exportCSV}><Ico n="download" s={12}/>Export Excel</button>
        </div>
      </div>

      {/* Banner */}
      <div style={{background:"linear-gradient(135deg,#120900,#0f0f1a)",borderBottom:"1px solid #2a1a00",padding:"18px 22px"}}>
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:16,maxWidth:860}}>
          {[["Total Billed",INR(Math.round(totalBilled)),"#e8e4dc"],["Verified",INR(Math.round(totalCorr)),"#e8e4dc"],["Overcharges",INR(Math.round(totalOver)),"#f0a500"],["Errors",errors.length,"#e74c3c"],["Clean",data.length-errors.length,"#1abc9c"]].map(([l,v,col])=>(
            <div key={l}>
              <div style={{fontSize:9,color:"#555",textTransform:"uppercase",letterSpacing:"0.12em",marginBottom:4}}>{l}</div>
              <div className="syne" style={{fontSize:22,fontWeight:800,color:col}}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{padding:"10px 22px",borderBottom:"1px solid #1a1a2e",display:"flex",gap:6}}>
        {[["summary","Summary"],["disc",`Discrepancies (${errors.length})`],["all","All Items"],["tracking","📍 Tracking"]].map(([id,l])=>(
          <button key={id} className={"tab"+(tab===id?" on":"")} onClick={()=>setTab(id)}>{l}</button>
        ))}
      </div>

      <div style={{padding:"20px 22px",maxWidth:1400}}>
        {tab==="summary"&&(
          <div className="fi">
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16,marginBottom:16}}>
              <div className="card">
                <div className="syne" style={{fontWeight:700,fontSize:13,marginBottom:14}}>Overcharge by Type</div>
                {Object.entries(oByType).sort((a,b)=>b[1]-a[1]).map(([type,amt])=>(
                  <div key={type} style={{marginBottom:13}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:4,fontSize:11}}>
                      <span style={{color:EC[type]||"#888"}}>{type}</span><span>{INR(Math.round(amt))}</span>
                    </div>
                    <div style={{background:"#1a1a2e",borderRadius:2,height:4}}>
                      <div style={{height:"100%",borderRadius:2,background:EC[type]||"#888",width:`${(amt/maxO)*100}%`}}/>
                    </div>
                  </div>
                ))}
              </div>
              <div className="card">
                <div className="syne" style={{fontWeight:700,fontSize:13,marginBottom:14}}>Errors by Provider</div>
                {Object.entries(byProv).sort((a,b)=>b[1]-a[1]).map(([prov,cnt])=>(
                  <div key={prov} style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}>
                    <div style={{fontSize:11,color:"#888",width:88,flexShrink:0}}>{prov}</div>
                    <div style={{flex:1,background:"#1a1a2e",borderRadius:2,height:6}}>
                      <div style={{height:"100%",background:"#f0a500",borderRadius:2,width:`${(cnt/maxP)*100}%`}}/>
                    </div>
                    <div style={{fontSize:11,width:22,textAlign:"right"}}>{cnt}</div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(190px,1fr))",gap:10}}>
              {Object.entries(byType).map(([type,cnt])=>(
                <div key={type} className="card" style={{borderLeft:`3px solid ${EC[type]||"#888"}`}}>
                  <div style={{fontSize:10,color:"#555",textTransform:"uppercase",marginBottom:8,letterSpacing:"0.06em"}}>{type}</div>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end"}}>
                    <div className="syne" style={{fontSize:26,fontWeight:800,color:EC[type]||"#888"}}>{cnt}</div>
                    <div style={{fontSize:11,color:"#888"}}>{INR(Math.round(oByType[type]||0))}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab==="disc"&&(
          <div className="fi">
            <div style={{display:"flex",gap:10,marginBottom:12,flexWrap:"wrap"}}>
              <select className="sel" value={pf} onChange={e=>setPF(e.target.value)}>
                <option>All</option>{PROVIDERS.map(p=><option key={p}>{p}</option>)}
              </select>
              <input className="si" placeholder="Search AWB…" value={q} onChange={e=>setQ(e.target.value)}/>
            </div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                <thead>
                  <tr style={{background:"#0f0f1a",borderBottom:"1px solid #1a1a2e"}}>
                    {["AWB","Provider","Date","Zone","Weight","Error Type","Billed ₹","Correct ₹","Overcharge ₹"].map(h=>(
                      <th key={h} style={{padding:"9px 12px",textAlign:"left",color:"#666",fontWeight:600,whiteSpace:"nowrap",fontFamily:"'DM Sans',sans-serif",fontSize:11,letterSpacing:"0.04em",textTransform:"uppercase"}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {errors.filter(r=>(pf==="All"||r.provider===pf)&&(!q||r.awb.toLowerCase().includes(q.toLowerCase()))).slice(0,200).map(r=>(
                    <tr key={r.awb} className="tr tre" style={{borderBottom:"1px solid #110000"}}>
                      <td style={{padding:"8px 12px",color:"#f0a500",fontWeight:700}}>{r.awb}</td>
                      <td style={{padding:"8px 12px",color:"#888"}}>{r.provider}</td>
                      <td style={{padding:"8px 12px",color:"#555"}}>{r.date}</td>
                      <td style={{padding:"8px 12px"}}><span style={{color:r.bZone!==r.zone?"#e74c3c":"#888"}}>{r.bZone}{r.bZone!==r.zone?` → ${r.zone}`:""}</span></td>
                      <td style={{padding:"8px 12px",color:r.bWeight>r.weight?"#e74c3c":"#888"}}>{r.bWeight}{r.bWeight>r.weight?` (${r.weight})`:""}</td>
                      <td style={{padding:"8px 12px"}}><span className="badge" style={{background:(EC[r.error?.type]||"#888")+"22",color:EC[r.error?.type]||"#888"}}>{r.error?.type}</span></td>
                      <td style={{padding:"8px 12px"}}>₹{r.billedTotal.toFixed(0)}</td>
                      <td style={{padding:"8px 12px",color:"#1abc9c"}}>₹{r.correctTotal.toFixed(0)}</td>
                      <td style={{padding:"8px 12px",color:"#e74c3c",fontWeight:700}}>₹{(r.error?.overcharge||0).toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab==="all"&&(
          <div className="fi">
            <div style={{display:"flex",gap:10,marginBottom:12,flexWrap:"wrap"}}>
              <select className="sel" value={pf} onChange={e=>setPF(e.target.value)}>
                <option>All</option>{PROVIDERS.map(p=><option key={p}>{p}</option>)}
              </select>
              <select className="sel" value={ef} onChange={e=>setEF(e.target.value)}>
                <option>All</option><option>Errors Only</option><option>Clean Only</option>
              </select>
              <input className="si" placeholder="Search AWB or provider…" value={q} onChange={e=>setQ(e.target.value)}/>
              <span style={{fontSize:11,color:"#555",alignSelf:"center",marginLeft:"auto"}}>{filtered.length} of {data.length}</span>
            </div>
            <div style={{overflowX:"auto"}}>
              <table style={{width:"100%",borderCollapse:"collapse",fontSize:11}}>
                <thead>
                  <tr style={{background:"#0f0f1a",borderBottom:"1px solid #1a1a2e"}}>
                    {["AWB","Provider","Date","Zone","Weight","Base ₹","Fuel ₹","COD ₹","RTO ₹","Total ₹","Status"].map(h=>(
                      <th key={h} style={{padding:"9px 12px",textAlign:"left",color:"#666",fontWeight:600,whiteSpace:"nowrap",fontFamily:"'DM Sans',sans-serif",fontSize:11,letterSpacing:"0.04em",textTransform:"uppercase"}}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.slice(0,250).map(r=>(
                    <tr key={r.awb} className={"tr"+(r.error?" tre":"")} style={{borderBottom:"1px solid #0e0e18"}}>
                      <td style={{padding:"7px 12px",color:r.error?"#f0a500":"#888",fontWeight:r.error?700:400}}>{r.awb}</td>
                      <td style={{padding:"7px 12px",color:"#777"}}>{r.provider}</td>
                      <td style={{padding:"7px 12px",color:"#555"}}>{r.date}</td>
                      <td style={{padding:"7px 12px",color:r.bZone!==r.zone?"#e74c3c":"#888"}}>{r.bZone}{r.bZone!==r.zone?" ⚠":""}</td>
                      <td style={{padding:"7px 12px",color:r.bWeight>r.weight?"#e74c3c":"#888"}}>{r.bWeight}</td>
                      <td style={{padding:"7px 12px"}}>₹{r.bBase.toFixed(0)}</td>
                      <td style={{padding:"7px 12px",color:"#666"}}>₹{r.bFuel.toFixed(0)}</td>
                      <td style={{padding:"7px 12px",color:"#666"}}>{r.hasCOD?`₹${r.bCOD.toFixed(0)}`:"—"}</td>
                      <td style={{padding:"7px 12px",color:"#666"}}>{r.isRTO?`₹${r.bRTO.toFixed(0)}`:"—"}</td>
                      <td style={{padding:"7px 12px",fontWeight:700}}>₹{r.billedTotal.toFixed(0)}</td>
                      <td style={{padding:"7px 12px"}}>{r.error?<span className="badge" style={{background:"#e74c3c22",color:"#e74c3c"}}>⚠ Error</span>:<span className="badge" style={{background:"#1abc9c22",color:"#1abc9c"}}>✓ OK</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab==="tracking"&&(
          <TrackingTab auditData={data}/>
        )}
      </div>

      {/* ── AI Chatbot FAB ── */}
      <button
        onClick={()=>setChatOpen(o=>!o)}
        style={{position:"fixed",bottom:28,right:28,width:56,height:56,borderRadius:"50%",background:chatOpen?"#333":"#f0a500",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 24px rgba(240,165,0,0.35)",zIndex:50,transition:"all .2s",color:chatOpen?"#e8e4dc":"#080810"}}
        title={chatOpen?"Close AI Chat":"Ask Audit AI"}
      >
        <Ico n={chatOpen?"close":"chat"} s={22}/>
      </button>

      {/* ── AI Chatbot Panel ── */}
      {chatOpen&&(
        <div className="chatopen" style={{position:"fixed",bottom:96,right:28,width:380,height:520,background:"#0a0a12",border:"1px solid #1a1a2e",borderRadius:16,display:"flex",flexDirection:"column",zIndex:50,boxShadow:"0 8px 48px rgba(0,0,0,0.7)",overflow:"hidden"}}>
          {/* Chat header */}
          <div style={{padding:"14px 18px",borderBottom:"1px solid #1a1a2e",display:"flex",alignItems:"center",gap:10,background:"#0f0f1a"}}>
            <div style={{width:34,height:34,borderRadius:"50%",background:"#1a1500",border:"1px solid #f0a500",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>🤖</div>
            <div>
              <div style={{fontFamily:"'Plus Jakarta Sans',sans-serif",fontWeight:700,fontSize:14,color:"#f0a500"}}>Audit AI</div>
              <div style={{fontSize:11,color:"#555",fontFamily:"'DM Sans',sans-serif"}}>Powered by Claude · Knows your audit data</div>
            </div>
            <div style={{marginLeft:"auto",width:8,height:8,borderRadius:"50%",background:"#1abc9c",boxShadow:"0 0 6px #1abc9c"}}/>
          </div>

          {/* Messages */}
          <div style={{flex:1,overflowY:"auto",padding:"14px 16px",display:"flex",flexDirection:"column",gap:10}}>
            {messages.map((m,i)=>(
              <div key={i} style={{display:"flex",flexDirection:"column",alignItems:m.role==="user"?"flex-end":"flex-start"}}>
                {m.role==="assistant"&&(
                  <div style={{fontSize:10,color:"#555",marginBottom:4,fontFamily:"'DM Sans',sans-serif",paddingLeft:4}}>Audit AI</div>
                )}
                <div className={m.role==="user"?"chat-bubble-user":"chat-bubble-ai"}
                  dangerouslySetInnerHTML={{__html:formatMsg(m.content)}}
                />
              </div>
            ))}
            {chatLoading&&(
              <div style={{display:"flex",flexDirection:"column",alignItems:"flex-start"}}>
                <div style={{fontSize:10,color:"#555",marginBottom:4,fontFamily:"'DM Sans',sans-serif",paddingLeft:4}}>Audit AI</div>
                <div className="chat-bubble-ai" style={{display:"flex",alignItems:"center",gap:4,padding:"12px 16px"}}>
                  <span className="typing-dot"/><span className="typing-dot"/><span className="typing-dot"/>
                </div>
              </div>
            )}
            <div ref={chatEndRef}/>
          </div>

          {/* Quick prompts */}
          {messages.length<=1&&(
            <div style={{padding:"0 12px 10px",display:"flex",flexWrap:"wrap",gap:6}}>
              {[
                "Which provider has the most errors?",
                "What's my biggest overcharge type?",
                "How much can I recover?",
                "Show me Delhivery issues",
                "Tips to prevent overcharges?",
              ].map(q=>(
                <button key={q} onClick={()=>{setChatInput(q);}} style={{background:"#0f0f1a",border:"1px solid #222",color:"#888",padding:"5px 10px",borderRadius:20,fontSize:11,cursor:"pointer",fontFamily:"'DM Sans',sans-serif",transition:"all .15s"}}
                  onMouseEnter={e=>{e.currentTarget.style.borderColor="#f0a500";e.currentTarget.style.color="#f0a500";}}
                  onMouseLeave={e=>{e.currentTarget.style.borderColor="#222";e.currentTarget.style.color="#888";}}>
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input area */}
          <div style={{padding:"10px 12px",borderTop:"1px solid #1a1a2e",display:"flex",gap:8,alignItems:"flex-end",background:"#0a0a12"}}>
            <textarea
              className="chat-input"
              placeholder="Ask about your audit data…"
              value={chatInput}
              onChange={e=>setChatInput(e.target.value)}
              onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendMessage();}}}
              rows={1}
            />
            <button
              onClick={sendMessage}
              disabled={!chatInput.trim()||chatLoading}
              style={{width:38,height:38,borderRadius:8,background:chatInput.trim()&&!chatLoading?"#f0a500":"#1a1a2e",border:"none",cursor:chatInput.trim()&&!chatLoading?"pointer":"default",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,transition:"all .15s",color:chatInput.trim()&&!chatLoading?"#080810":"#444"}}
            >
              <Ico n="send" s={15}/>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
