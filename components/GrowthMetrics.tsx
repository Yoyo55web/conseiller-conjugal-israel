'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
import {growthLink} from '../lib/growth-attribution';
import config from '../data/growth/config.json';
import {publicRoute} from '../lib/growth-shared';
const KEY=config.projectId==='counselor'?'cci-analytics-consent-v1':'yg-analytics-consent-v1';const CHANGE=config.projectId==='counselor'?'cci-analytics-consent-change':'yg-analytics-consent-change';
export function measurementConsent(){try{return localStorage.getItem(KEY)}catch{return null}}
export function trackGrowth(kind:'view'|'cta',testId='',variant=''){
 if(measurementConsent()!=='granted'||!publicRoute(location.pathname))return Promise.resolve();const u=new URL(location.href);return fetch('/api/growth-events',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',keepalive:true,body:JSON.stringify({kind,path:location.pathname,eventId:crypto.randomUUID(),source:u.searchParams.get('utm_source')||'',campaign:u.searchParams.get('utm_campaign')||'',testId,variant})}).then(()=>{},()=>{});
}
export function GrowthCTA({href, children, applyExperiment = true}: {
 href: string;
 children: React.ReactNode;
 applyExperiment?: boolean;
}) {
 const [target, setTarget] = useState(href);
 useEffect(() => {
  setTarget(growthLink(href, location.href));
  if (!applyExperiment) return;

  const request = new AbortController();
  fetch('/api/growth-public', {cache: 'no-store', signal: request.signal})
   .then(response => response.json())
   .then(value => {
    const tests = value.tests || [];
    const test = tests.find((item: any) => item.status === 'active') ||
     tests.find((item: any) => item.status === 'completed' && item.winner);
    if (test && !request.signal.aborted) setTarget(growthLink('/decouvrir/' + test.id, location.href));
   })
   .catch(() => {});
  return () => request.abort();
 }, [href, applyExperiment]);
 return <a className="gr-button" data-growth-cta href={target}>{children}</a>;
}
export default function GrowthMetrics(){const pathname=usePathname();const [consent,setConsent]=useState<string|null>('pending'),[opened,setOpened]=useState(false);const allowed=!!publicRoute(pathname||'');
 useEffect(()=>{const refresh=()=>setConsent(measurementConsent());refresh();window.addEventListener(CHANGE,refresh);return()=>window.removeEventListener(CHANGE,refresh)},[]);
 useEffect(()=>{if(consent!=='granted'||!allowed||pathname?.startsWith('/decouvrir/'))return;const token=pathname+location.search;const w=window as Window&{__ygSeen?:string};if(w.__ygSeen!==token){w.__ygSeen=token;trackGrowth('view');}},[consent,allowed,pathname]);
 useEffect(()=>{if(consent!=='granted'||!allowed)return;const click=(e:MouseEvent)=>{const a=(e.target as Element)?.closest('a[data-growth-cta]');if(a)trackGrowth('cta')};document.addEventListener('click',click);return()=>document.removeEventListener('click',click)},[consent,allowed]);
 const choose=(v:string)=>{try{localStorage.setItem(KEY,v)}catch{}if(v==='denied'){fetch('/api/growth-events',{method:'DELETE',credentials:'same-origin',keepalive:true}).catch(()=>{});(window as Window&{__ygSeen?:string}).__ygSeen='';}window.dispatchEvent(new Event(CHANGE));setConsent(v);setOpened(false)};
 if(!allowed||config.projectId==='counselor')return null;
 return <><button type="button" onClick={()=>setOpened(true)} style={{position:'fixed',bottom:10,left:10,zIndex:80,fontSize:12,background:'white',color:'#234239',border:'1px solid #cbd8d1',borderRadius:6,padding:'6px 10px'}}>Mesure d’audience</button>{(consent===null||opened)&&<section role="dialog" aria-label="Choix de mesure d’audience" style={{position:'fixed',bottom:42,left:'max(16px, calc((100vw - 700px) / 2))',right:16,maxWidth:700,zIndex:100,background:'white',color:'#19372e',boxShadow:'0 10px 40px #0002',border:'1px solid #cad8ce',borderRadius:16,padding:22,font:'15px/1.6 system-ui'}}><strong>Mesure d’audience facultative</strong><p>Avec votre accord, nous comptons les visites et les clics sur nos pages publiques pour améliorer leur présentation. Les formulaires et conversations ne sont pas inclus.</p><div style={{display:'flex',gap:16,flexWrap:'wrap'}}><button type="button" onClick={()=>choose('denied')} style={{padding:'10px 16px',border:'1px solid #234239',borderRadius:8,background:'white',color:'#234239'}}>Refuser</button><button type="button" onClick={()=>choose('granted')} style={{padding:'10px 16px',border:'1px solid #234239',borderRadius:8,background:'#234239',color:'white'}}>Accepter</button><a href="/confidentialite#mesure-interne">En savoir plus</a></div></section>}</>;
}
