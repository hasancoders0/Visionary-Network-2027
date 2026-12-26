type IllustrationKind = "services" | "case-studies" | "products" | "insights" | "team" | "contact" | "faq" | "service-areas" | "about" | "project" | "policy" | "tracker" | "tools";

const ink = "#243b56";
const blue = "#2563eb";
const muted = "#b8c9dd";
const line = "#d5e1ee";

function Panel({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <g><rect x={x + 2} y={y + 5} width={w} height={h} rx="8" fill="#dce7f4" opacity=".65"/><rect x={x} y={y} width={w} height={h} rx="8" fill="white" stroke={line}/></g>;
}

function Lines({ x, y, widths }: { x: number; y: number; widths: number[] }) {
  return <g>{widths.map((w, i) => <rect key={i} x={x} y={y + i * 9} width={w} height="3.5" rx="1.75" fill={muted} opacity={1 - i * .14}/>)}</g>;
}

function Mark({ x, y, name, color = blue }: { x: number; y: number; name: string; color?: string }) {
  return <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none">
    {name === "screen" && <><rect x="-12" y="-9" width="24" height="17" rx="2"/><path d="M-12 -4h24m-16 16h8m-4-4v4"/></>}
    {name === "box" && <><path d="m0-12 12 6v13L0 13l-12-6V-6zM-12-6 0 1l12-7M0 1v12M-6-9 6-2"/></>}
    {name === "book" && <><path d="M0-8q-6-5-13-2v19q7-3 13 2 6-5 13-2v-19Q6-13 0-8zM0-8v19"/></>}
    {name === "person" && <><circle cy="-5" r="5"/><path d="M-10 11q0-10 10-10t10 10"/></>}
    {name === "message" && <path d="M-11-9h22v15H0l-7 5V6h-4z"/>}
    {name === "pin" && <><path d="M0 12s-9-9-9-15a9 9 0 1 1 18 0c0 6-9 15-9 15z"/><circle cy="-3" r="3"/></>}
    {name === "search" && <><circle cx="-3" cy="-3" r="8"/><path d="m3 3 8 8"/></>}
    {name === "chart" && <><path d="M-12 10h24M-8 7V0m8 7V-5m8 12v-17"/></>}
    {name === "work" && <><rect x="-12" y="-7" width="24" height="17" rx="2"/><path d="M-5-7v-4h10v4m-17 7q12 5 24 0"/></>}
    {name === "help" && <><circle r="12"/><path d="M-4-4q0-5 5-5 6 0 6 5 0 3-5 6v2m0 4h.1"/></>}
    {name === "layers" && <><path d="m0-12 13 7L0 2l-13-7zM-13 1 0 8l13-7M-13 7 0 14l13-7"/></>}
  </g>;
}

export function PublicHeroIllustration({ kind }: { kind: IllustrationKind }) {
  const icons: Record<IllustrationKind, string> = { services: "screen", "case-studies": "work", products: "box", insights: "book", team: "person", contact: "message", faq: "help", "service-areas": "pin", about: "layers", project: "work", policy: "book", tracker: "screen", tools: "layers" };
  return <div aria-hidden="true" className="relative mx-auto hidden aspect-[1.3/1] w-full max-w-[390px] overflow-hidden rounded-[1.75rem] border border-blue-200 bg-[#f8fbff] lg:block">
    <svg viewBox="0 0 390 300" className="h-full w-full" fill="none">
      <defs>
        <linearGradient id={`hero-wash-${kind}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e1edff"/><stop offset="1" stopColor="#e2f4ee"/></linearGradient>
      </defs>
      <circle cx="365" cy="12" r="89" fill="#e6effc"/>
      <circle cx="26" cy="285" r="58" fill="#eef5fc"/>
      {kind === "case-studies" && <>
        <Panel x={45} y={47} w={290} h={199}/>
        <path d="M45 80h290" stroke={line}/><circle cx="61" cy="64" r="4" fill={blue}/><Lines x={72} y={61} widths={[43]}/>
        <rect x="60" y="95" width="132" height="104" rx="4" fill={`url(#hero-wash-${kind})`}/>
        <rect x="72" y="109" width="108" height="72" rx="3" fill="white" stroke={line}/>
        <path d="M72 120h108" stroke={line}/><rect x="80" y="129" width="38" height="43" rx="2" fill="#c8dcf6"/><Lines x={125} y={130} widths={[46,38,42,28]}/>
        <Lines x={208} y={104} widths={[96,108,77]}/><rect x="208" y="145" width="59" height="22" rx="3" fill="#dbeafe"/>
        <circle cx="64" cy="227" r="3" fill="#10b981"/><Lines x={73} y={225} widths={[78]}/>
      </>}
      {kind === "products" && <>
        <Panel x={102} y={47} w={216} h={191}/><Panel x={65} y={64} w={224} h={186}/>
        <rect x="81" y="80" width="192" height="88" rx="5" fill={`url(#hero-wash-${kind})`}/>
        <path d="m177 94 30 15v28l-30 16-30-16v-28z" fill="#c7ddfb" stroke="#8ab3ef"/><path d="m147 109 30 16 30-16m-30 16v28" stroke={blue} strokeWidth="1.5"/>
        <Lines x={82} y={183} widths={[111,155,128]}/><rect x="82" y="219" width="58" height="15" rx="3" fill="#dbeafe"/>
      </>}
      {kind === "insights" && <>
        <Panel x={79} y={37} w={232} h={226}/><Mark x={105} y={62} name="book"/>
        <Lines x={98} y={87} widths={[179,143]}/><rect x="98" y="111" width="194" height="66" rx="4" fill={`url(#hero-wash-${kind})`}/>
        <path d="m110 159 34-23 26 11 38-27 32 14 38-16" stroke={blue} strokeWidth="2"/><Lines x={98} y={192} widths={[194,177,188,124]}/>
      </>}
      {kind === "team" && <>
        {[52,145,238].map((x,i)=><g key={x}><Panel x={x} y={72 + (i===1 ? -12 : 0)} w={86} h={151}/><circle cx={x+43} cy={111 + (i===1 ? -12 : 0)} r="24" fill={["#dbeafe","#d1fae5","#e0e7ff"][i]}/><Mark x={x+43} y={111 + (i===1 ? -12 : 0)} name="person" color={i===1?"#0d9488":blue}/><Lines x={x+14} y={154 + (i===1 ? -12 : 0)} widths={[58,44]}/><rect x={x+23} y={190 + (i===1 ? -12 : 0)} width="40" height="5" rx="2.5" fill="#dbeafe"/></g>)}
      </>}
      {kind === "contact" && <>
        <Panel x={58} y={51} w={274} h={197}/><Mark x={82} y={76} name="message"/><Lines x={102} y={72} widths={[92]}/><path d="M58 96h274" stroke={line}/>
        <rect x="75" y="109" width="160" height="44" rx="7" fill="#eef3f8"/><Lines x={87} y={121} widths={[131,100]}/>
        <rect x="155" y="162" width="160" height="43" rx="7" fill="#dbeafe"/><Lines x={168} y={174} widths={[128,94]}/>
        <rect x="75" y="218" width="239" height="18" rx="4" stroke={line}/><path d="m300 223 7 4-7 4" stroke={blue}/>
      </>}
      {kind === "faq" && <>
        <Mark x={78} y={57} name="help"/><Lines x={101} y={52} widths={[112]}/>
        {[83,139,195].map((y,i)=><g key={y}><Panel x={57} y={y} w={276} h={43}/><Lines x={72} y={y+17} widths={[143-i*17]}/><path d={`M304 ${y+21}h12`} stroke={blue} strokeWidth="2"/>{i!==0&&<path d={`M310 ${y+15}v12`} stroke={blue} strokeWidth="2"/>}</g>)}
      </>}
      {(kind === "project" || kind === "policy" || kind === "tracker" || kind === "tools") && <>
        <Panel x={65} y={40} w={260} h={215}/>
        <Mark x={92} y={66} name={icons[kind]}/><Lines x={115} y={61} widths={[119,76]}/>
        <path d="M65 91h260" stroke={line}/>
        {[108,151,194].map((y,i)=><g key={y}>
          <rect x="83" y={y} width="224" height="32" rx="4" fill={i===0?"#eaf2ff":"#f4f7fb"} stroke={line}/>
          <circle cx="98" cy={y+16} r="6" fill={i===0?blue:"#d2e1f2"}/>
          <Lines x={112} y={y+10} widths={[115-i*16,75-i*9]}/>
          {kind==="tracker" ? <path d={`M255 ${y+21}h${35-i*8}`} stroke="#0d9488" strokeWidth="4" strokeLinecap="round"/> : <path d={`m282 ${y+16} 4 4 8-9`} stroke="#0d9488" strokeWidth="1.8"/>}
        </g>)}
      </>}
      {kind === "service-areas" && <>
        <rect x="45" y="39" width="300" height="220" rx="9" fill="#eef5fc" stroke={line}/>
        <g stroke="white" strokeWidth="7"><path d="m46 96 297 83M74 40l83 218M195 40l-22 218M280 40l-38 218M46 216l298-96M47 156l298-71"/></g>
        <g stroke="#a8c4e3" strokeWidth="1.5"><path d="m46 96 297 83M74 40l83 218M195 40l-22 218M280 40l-38 218M46 216l298-96"/></g>
        <circle cx="194" cy="142" r="39" fill="#2563eb" opacity=".1"/><circle cx="194" cy="142" r="23" fill="white" stroke="#b9d2f3"/><Mark x={194} y={142} name="pin"/>
        <circle cx="100" cy="178" r="5" fill="#10b981"/><circle cx="282" cy="96" r="5" fill={blue}/>
      </>}
      {(kind === "services" || kind === "about") && <>
        <circle cx="195" cy="150" r="79" stroke="#c7d8eb" strokeDasharray="4 5"/>
        <path d="m195 150-100-72m100 72 100-72m-100 72-100 74m100-74 100 74" stroke={muted} strokeWidth="1.5"/>
        {(kind === "services" ? ["screen","search","chart","layers"] : ["person","work","book","layers"]).map((name,i)=>{
          const x=i%2===0?95:295, y=i<2?78:224;
          return <g key={name}><Panel x={x-25} y={y-25} w={50} h={50}/><Mark x={x} y={y} name={name} color={i===2?"#0d9488":blue}/></g>;
        })}
        <rect x="159" y="114" width="72" height="72" rx="13" fill="#e3efff" stroke="#a9c9f4"/><Mark x={195} y={150} name={icons[kind]}/>
      </>}
    </svg>
  </div>;
}
