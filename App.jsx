import React, { useMemo, useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Activity, ArrowLeftRight, Boxes, CalendarDays, ChevronDown, ClipboardList, LayoutDashboard, LogIn, Package, Search, Settings, Truck, Plus, AlertTriangle, CheckCircle2, Menu, X } from 'lucide-react';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const facilities = ['HMC','BERT','FHF','MOB','MOB SC','EC','Parkway'];
const facilityLocations = {
  HMC:'Daytona Beach',
  MOB:'Daytona Beach',
  'MOB SC':'Daytona Beach',
  EC:'Daytona Beach',
  BERT:'New Smyrna Beach',
  Parkway:'Palm Coast',
  FHF:'Palm Coast'
};
const sourcingPriority = [
  {location:'Daytona Beach',facilities:['HMC','MOB','MOB SC','EC']},
  {location:'New Smyrna Beach',facilities:['BERT']},
  {location:'Palm Coast',facilities:['Parkway','FHF']}
];
const initialInventory = [
  ['GCS',2],['Actis broach',2],['Kincise',2],['Battery',2],['Left broach handle',2],['Right broach handle',2],['Pinnacle offset',2],['Primary acetabular',2],['Marino specials',2]
];
const sampleCases = [
  {date:'Dec 14',time:'7:00 AM',surgeon:'Marino',facility:'EC',side:'Right'},
  {date:'Dec 14',time:'8:00 AM',surgeon:'Marino',facility:'EC',side:'Left'},
  {date:'Dec 15',time:'7:00 AM',surgeon:'Gillespy',facility:'EC',side:'Right'},
  {date:'Dec 15',time:'9:00 AM',surgeon:'Gillespy',facility:'EC',side:'Right'},
  {date:'Dec 15',time:'10:00 AM',surgeon:'Marino',facility:'MOB SC',side:'Left'},
  {date:'Dec 16',time:'10:45 AM',surgeon:'Bryan',facility:'MOB',side:'Right'},
  {date:'Dec 18',time:'8:00 AM',surgeon:'Hatten',facility:'EC',side:'Left'}
];
const preferences = {
  Martin:['GCS','Actis broach','Kincise','Battery','Left broach handle','Right broach handle'],
  Hatten:['GCS','Actis broach','Pinnacle offset','Left broach handle','Right broach handle'],
  Gillespy:['GCS','Actis broach','Primary acetabular','Kincise','Battery'],
  Bryan:['GCS','Actis broach','Left broach handle','Right broach handle'],
  Marino:['GCS','Actis broach','Marino specials','Left broach handle','Right broach handle']
};
const short = s => s === 'MOB SC' ? 'MOB Surgery Center' : ({HMC:'Halifax Daytona Beach',BERT:'New Smyrna Beach',FHF:'FHF',MOB:'AdventHealth Daytona',EC:'East Coast Surgery Center'}[s] || s);

export default function App(){
 const [facility,setFacility]=useState('EC'); const [tab,setTab]=useState('Overview'); const [search,setSearch]=useState('');
 const [inventory,setInventory]=useState(Object.fromEntries(facilities.map(f=>[f,Object.fromEntries(initialInventory.map(([n,q])=>[n,q]))])));
 const [cases,setCases]=useState(sampleCases); const [moves,setMoves]=useState([]); const [message,setMessage]=useState(''); const [notice,setNotice]=useState('');
 const [session,setSession]=useState(null); const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [busy,setBusy]=useState(false);
 const connected=!!supabase;
 const shortages=useMemo(()=>{
   const need={};
   for(const c of cases){const p=preferences[c.surgeon]||[]; const req=p.filter(x=>!x.includes('broach handle')); const handle=(c.side==='Left'?'Left':'Right')+' broach handle'; req.push(handle,handle); for(const x of req) need[c.facility]??={},need[c.facility][x]=Math.max(need[c.facility][x]||0, (need[c.facility][x]||0)+0); }
   // Daily peak requirement, plus one backup per item; broach handles already have two per case.
   const daily={}; for(const c of cases){const key=c.facility+'|'+c.date; daily[key]??={}; const p=(preferences[c.surgeon]||[]).filter(x=>!x.includes('broach handle')); for(const x of p) daily[key][x]=(daily[key][x]||0)+1; const h=(c.side==='Left'?'Left':'Right')+' broach handle'; daily[key][h]=(daily[key][h]||0)+2; }
   const peak={}; for(const [k,items] of Object.entries(daily)){const f=k.split('|')[0]; peak[f]??={}; for(const [item,n] of Object.entries(items)) peak[f][item]=Math.max(peak[f][item]||0,n+1); }
   return peak;
 },[cases]);
 const current=inventory[facility]||{};
 const shortageCount=facilities.reduce((n,f)=>n+Object.entries(shortages[f]||{}).filter(([i,q])=>(inventory[f]?.[i]||0)<q).length,0);
 const allItems=initialInventory.map(x=>x[0]);
 async function signIn(e){e.preventDefault();if(!supabase){setNotice('Add your Supabase project URL and anon key in the hosting settings to enable logins.');return;}setBusy(true);const {data,error}=await supabase.auth.signInWithPassword({email,password});setBusy(false);if(error)setNotice(error.message);else{setSession(data.session);setNotice('Signed in.');}}
 function parseMove(){const m=message.trim().match(/^([A-Z ]+)\s*>\s*([A-Z ]+)\s*\n([\s\S]+)$/i);if(!m){setNotice('Use this format: EC > MOB, then put one item on each line.');return;}const from=facilities.find(f=>f.toUpperCase()===m[1].trim().toUpperCase()),to=facilities.find(f=>f.toUpperCase()===m[2].trim().toUpperCase());if(!from||!to||from===to){setNotice('Check the origin and destination facility codes.');return;}const lines=m[3].split('\n').map(x=>x.trim()).filter(Boolean);const normalized=lines.map(x=>x.toLowerCase().includes('right broach')?'Right broach handle':x.toLowerCase().includes('left broach')?'Left broach handle':allItems.find(i=>i.toLowerCase()===x.toLowerCase()));if(normalized.some(x=>!x)){setNotice('One or more item names were not recognized. Use the inventory item names.');return;}const next=structuredClone(inventory);for(const item of normalized){if((next[from][item]||0)<1){setNotice(`${from} does not have enough ${item}.`);return;}next[from][item]--;next[to][item]=(next[to][item]||0)+1;}setInventory(next);setMoves([{from,to,items:normalized,when:new Date().toLocaleString()},...moves]);setMessage('');setNotice(`${normalized.length} item movement(s) recorded.`);}
 const nav=[['Overview',LayoutDashboard],['Inventory',Boxes],['Cases',CalendarDays],['Courier',Truck]];
 return <div className="shell"><aside className="sidebar"><div className="brand"><div className="brandIcon"><Activity size={21}/></div><div><b>ORTHO</b><span>TRAY TRACKER</span></div></div><div className="sideLabel">WORKSPACE</div>{nav.map(([n,I])=><button key={n} className={'nav '+(tab===n?'active':'')} onClick={()=>setTab(n)}><I size={18}/>{n}</button>)}<div className="sideBottom"><div className="connection"><span className={'dot '+(connected?'green':'amber')}></span>{connected?'Database configured':'Preview mode'}</div><button className="nav" onClick={()=>setTab('Settings')}><Settings size={18}/>Settings</button><div className="profile"><div className="avatar">ZK</div><div><b>Admin workspace</b><small>{session?.user?.email||'Not signed in'}</small></div></div></div></aside>
 <main className="main"><header className="topbar"><div><div className="eyebrow">TEAM INVENTORY SYSTEM</div><h1>{tab}</h1></div><div className="topActions"><div className="facilityPick"><span>FACILITY</span><select value={facility} onChange={e=>setFacility(e.target.value)}>{facilities.map(f=><option key={f}>{f}</option>)}</select><ChevronDown size={15}/></div><div className="avatar small">ZK</div></div></header>
 {notice&&<div className="notice" onClick={()=>setNotice('')}>{notice}<X size={15}/></div>}
 {tab==='Overview'&&<><section className="welcome"><div><div className="eyebrow light">{short(facility).toUpperCase()}</div><h2>Inventory overview</h2><p>Monitor tray availability, upcoming cases, and team transfers.</p></div><div className="welcomeIcon"><Boxes size={34}/></div></section><section className="stats"><div className="stat"><span>FACILITIES</span><b>{facilities.length.toString().padStart(2,'0')}</b><small>Active locations</small></div><div className="stat"><span>UPCOMING CASES</span><b>{cases.length}</b><small>Loaded sample schedule</small></div><div className="stat"><span>SHORTAGE FLAGS</span><b className="warnNum">{shortageCount}</b><small>Based on sample inventory</small></div><div className="stat"><span>COURIER MOVES</span><b>{moves.length}</b><small>Recorded in this session</small></div></section><div className="sectionHead"><div><h3>Facility snapshot</h3><p>Choose a location to inspect its inventory.</p></div><button className="textBtn" onClick={()=>setTab('Inventory')}>View inventory <span>→</span></button></div><div className="facilityGrid">{facilities.map(f=>{const shortage=Object.entries(shortages[f]||{}).filter(([i,q])=>(inventory[f]?.[i]||0)<q).length;return <button className={'facilityCard '+(facility===f?'selected':'')} key={f} onClick={()=>setFacility(f)}><div className="facilityTop"><span className="facilityCode">{f}</span>{shortage>0?<span className="pill red">{shortage} shortage{shortage>1?'s':''}</span>:<span className="pill greenPill">On track</span>}</div><b>{short(f)}</b><small>{facilityLocations[f]} · {Object.values(inventory[f]||{}).reduce((a,b)=>a+b,0)} tracked units</small></button>})}</div><div className="sectionHead"><div><h3>Upcoming cases</h3><p>Sample schedule currently loaded for interface preview.</p></div><button className="textBtn" onClick={()=>setTab('Cases')}>All cases →</button></div><CaseTable cases={cases.filter(c=>c.facility===facility).slice(0,4)}/></>}
 {tab==='Inventory'&&<><div className="toolbar"><div className="search"><Search size={17}/><input placeholder="Search inventory items" value={search} onChange={e=>setSearch(e.target.value)}/></div><span className="muted">{short(facility)}</span></div><div className="panel sourcingPanel"><div className="panelTitle"><div><h3>Tray sourcing priority</h3><p>When sourcing trays, check locations in this order.</p></div><Truck size={20}/></div><ol className="sourcingList">{sourcingPriority.map(({location,facilities:locationFacilities})=><li key={location}><b>{location}</b><span>{locationFacilities.join(' · ')}</span></li>)}</ol><p className="sourcingNote">Recommended order: Daytona Beach first, then New Smyrna Beach, then Palm Coast. Confirm availability before arranging a transfer.</p></div><div className="panel"><div className="panelTitle"><div><h3>Inventory by item</h3><p>Current recorded quantity at {facility}.</p></div><Package size={20}/></div><div className="tableWrap"><table><thead><tr><th>ITEM</th><th>ON HAND</th><th>REQUIRED</th><th>STATUS</th><th>ADJUST</th></tr></thead><tbody>{allItems.filter(i=>i.toLowerCase().includes(search.toLowerCase())).map(i=>{const q=current[i]||0,req=shortages[facility]?.[i]||0,low=q<req;return <tr key={i}><td className="itemName">{i}</td><td><b>{q}</b></td><td>{req||'—'}</td><td>{low?<span className="pill red">Short {req-q}</span>:<span className="pill greenPill">Available</span>}</td><td><div className="adjust"><button onClick={()=>setInventory({...inventory,[facility]:{...current,[i]:Math.max(0,q-1)}})}>−</button><button onClick={()=>setInventory({...inventory,[facility]:{...current,[i]:q+1}})}>+</button></div></td></tr>})}</tbody></table></div></div></>}
 {tab==='Cases'&&<><div className="sectionHead"><div><h3>Case schedule</h3><p>Sample cases for preview; live case import is a later setup step.</p></div><span className="pill blue">{cases.length} cases</span></div><CaseTable cases={cases.filter(c=>c.facility===facility)}/><div className="panel notePanel"><AlertTriangle size={18}/><div><b>Reservation logic</b><p>Daily demand is calculated by facility and date, with one additional backup per required item. Two broach handles are counted for the operative side only.</p></div></div></>}
 {tab==='Courier'&&<><div className="sectionHead"><div><h3>Courier movement feed</h3><p>Enter completed transfers in text-message format.</p></div><span className="pill blue">Instant ledger update</span></div><div className="panel courierPanel"><div className="panelTitle"><div><h3>New transfer message</h3><p>Each item on a line represents one unit moved.</p></div><ArrowLeftRight size={20}/></div><textarea value={message} onChange={e=>setMessage(e.target.value)} placeholder={'EC > MOB\nActis broach\nGCS\nRIGHT BROACH'} rows={5}/><div className="courierFoot"><small>Example: EC &gt; MOB, followed by item names.</small><button className="primary" onClick={parseMove}><Truck size={16}/> Record completed transfer</button></div></div><div className="sectionHead"><div><h3>Transfer history</h3><p>Most recent movements first.</p></div></div>{moves.length?moves.map((m,i)=><div className="moveRow" key={i}><div className="moveIcon"><ArrowLeftRight size={17}/></div><div className="moveText"><b>{m.from} <span>→</span> {m.to}</b><small>{m.items.join(', ')}</small></div><time>{m.when}</time></div>):<div className="empty"><Truck size={25}/><b>No transfers recorded yet</b><span>Completed courier messages will appear here.</span></div>}</>}
 {tab==='Settings'&&<><div className="panel"><div className="panelTitle"><div><h3>Database connection</h3><p>{connected?'Supabase environment variables detected.':'Preview is running without a live database connection.'}</p></div><Activity size={20}/></div><p className="settingsText">To enable shared team data and individual logins, add your Supabase project URL and anon/public key in your hosting provider's environment variables. Never use a service-role key in the browser.</p><div className="divider"/><h3>Sign in</h3><form className="loginForm" onSubmit={signIn}><input type="email" placeholder="Email address" value={email} onChange={e=>setEmail(e.target.value)} required/><input type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} required/><button className="primary" disabled={busy}><LogIn size={16}/>{busy?'Signing in…':'Sign in'}</button></form></div><div className="panel notePanel"><AlertTriangle size={18}/><div><b>Preview data warning</b><p>Until connected to Supabase, inventory adjustments and courier history exist only in this browser session. The sample quantities are placeholders, not a verified physical count.</p></div></div></>}
 <footer>ORTHO TRAY TRACKER <span>•</span> TEAM OPERATIONS</footer></main></div>
}
function CaseTable({cases}){return <div className="panel tablePanel"><div className="tableWrap"><table><thead><tr><th>DATE</th><th>TIME</th><th>SURGEON</th><th>FACILITY</th><th>SIDE</th></tr></thead><tbody>{cases.length?cases.map((c,i)=><tr key={i}><td>{c.date}</td><td>{c.time}</td><td className="itemName">{c.surgeon}</td><td>{c.facility}</td><td><span className="sideTag">{c.side}</span></td></tr>):<tr><td colSpan="5" className="noRows">No cases currently listed for this facility.</td></tr>}</tbody></table></div></div>}
