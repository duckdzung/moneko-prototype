export function NekoMascot({
  mood = 'calm',
  className = ''
}: {
  mood?: 'calm' | 'happy' | 'curious';
  className?: string;
}) {
  const happy = mood === 'happy',
    curious = mood === 'curious';
  return <svg className={'mk-neko ' + className} viewBox="0 0 150 120" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
 <ellipse cx="73" cy="111" rx="48" ry="5" fill="#80604B" opacity=".10" />
 <path d="M103 94 Q139 108 133 77 Q131 69 125 72" stroke="#B68E70" strokeWidth="11" strokeLinecap="round" fill="none" />
 <ellipse cx="73" cy="89" rx="33" ry="25" fill="#D8C1AA" />
 <ellipse cx="73" cy="96" rx="21" ry="17" fill="#F8F4ED" />
 <path d="M34 49 L30 16 Q29 10 36 13 L57 29 Q73 24 89 29 L111 13 Q117 10 116 18 L113 50" fill="#D8C1AA" stroke="#80604B" strokeWidth="1.8" strokeLinejoin="round" />
 <path d="M36 21 L39 39 L51 31 M109 21 L106 39 L95 31" fill="#D9A99B" />
 <ellipse cx="73" cy="58" rx="42" ry="32" fill="#D8C1AA" stroke="#80604B" strokeWidth="1.8" />
 <path d="M63 28 Q66 40 73 44 Q81 38 83 28" fill="#B68E70" opacity=".55" />
 <ellipse cx="73" cy="72" rx="27" ry="15" fill="#F8F4ED" />
 {happy ? <g stroke="#423329" strokeWidth="2.5" fill="none" strokeLinecap="round"><path d="M51 57 Q57 49 63 57" /><path d="M83 57 Q89 49 95 57" /></g> : <g fill="#423329"><ellipse cx="57" cy="55" rx="3.4" ry={curious ? 5.7 : 4.5} /><ellipse cx="89" cy="55" rx="3.4" ry={curious ? 5.7 : 4.5} /></g>}
 <path d="M69 65 Q73 62 77 65 L73 69 Z" fill="#80604B" />
 <path d={happy ? 'M66 72 Q73 82 80 72 Z' : 'M73 69 Q69 75 64 71 M73 69 Q77 75 82 71'} stroke="#80604B" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill={happy ? '#80604B' : 'none'} />
 <ellipse cx="48" cy="67" rx="6" ry="3" fill="#D9A99B" /><ellipse cx="98" cy="67" rx="6" ry="3" fill="#D9A99B" />
 <path d="M36 62 L24 58 M36 69 L23 70 M110 62 L122 58 M110 69 L123 70" stroke="#80604B" strokeWidth="1.2" strokeLinecap="round" />
 <circle cx="73" cy="96" r="16" fill="#D9A05B" stroke="#80604B" strokeWidth="1.8" /><circle cx="73" cy="96" r="12" fill="none" stroke="#80604B" strokeDasharray="2 2" />
 <path d="M67 103 V89 L73 96 L79 89 V103" stroke="#694C39" strokeWidth="2.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
 <ellipse cx="52" cy="99" rx="10" ry="7" fill="#EDE1D3" /><ellipse cx="94" cy="99" rx="10" ry="7" fill="#EDE1D3" />
 {happy && <path d="M117 26 v12 M111 32 h12 M23 37 v8 M19 41 h8" stroke="#D9A05B" strokeWidth="2.5" strokeLinecap="round" />}
 </svg>;
}
export function Logo() {
  return <div className="mk-logo"><svg viewBox="0 0 48 48" width="36" height="36" aria-hidden="true"><path d="M10 18 8 4 20 12 Q24 10 28 12 L40 4 38 18 A19 19 0 1 1 10 18" fill="#D9A05B" /><circle cx="24" cy="28" r="14" fill="none" stroke="#80604B" strokeWidth="1.5" strokeDasharray="2 2" /><path d="M17 35V22l7 7 7-7v13" stroke="#694C39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg><strong>moneko</strong></div>;
}
