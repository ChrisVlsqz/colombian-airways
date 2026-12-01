const fondos: Record<string,string> = {
  VISA: 'from-[#5558c9] to-[#292b73]',
  MASTERCARD: 'from-[#555555] to-[#171717]',
  AMEX: 'from-[#70c6ff] to-[#2876c8]',
  DINERS: 'from-[#1976b6] to-[#063b70]',
  DISCOVER: 'from-[#eea257] to-[#913f22]',
  UNIONPAY: 'from-[#63a6d8] to-[#1e4d83]',
  JCB: 'from-[#54a77c] to-[#174e38]',
  OTRA: 'from-neutral-600 to-neutral-950',
}
const logos: Record<string,string> = { VISA:'visa.png', MASTERCARD:'mastercard.png', AMEX:'americanexpress.png', DINERS:'dinersclub.png', DISCOVER:'discover.png', UNIONPAY:'unionpay.png', JCB:'jcb.png' }
const nombres: Record<string,string> = { VISA:'Visa', MASTERCARD:'Mastercard', AMEX:'American Express', DINERS:'Diners Club', DISCOVER:'Discover', UNIONPAY:'UnionPay', JCB:'JCB' }
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '')
export function TarjetaVisual({ franquicia, titular, numero, mes, anio, compact=false }: { franquicia:string; titular:string; numero:string; mes:string; anio:string; compact?:boolean }) {
  const numeroVisual=numero.replace(/\s/g,'').replace(/(.{4})/g,'$1 ').trim()
  const logoUrl = supabaseUrl && logos[franquicia]
    ? `${supabaseUrl}/storage/v1/object/public/destinos/franquicias/${logos[franquicia]}`
    : null
  return <div className={`relative aspect-[1.586] w-full overflow-hidden rounded-xl bg-gradient-to-br ${fondos[franquicia]??fondos.OTRA} p-4 text-white shadow-lg ${compact?'max-w-sm':'max-w-md'}`}>
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between"><span aria-hidden="true" className="relative grid h-9 w-11 place-items-center overflow-hidden rounded-md border border-white/70 bg-gradient-to-br from-white via-slate-200 to-slate-400 shadow-[inset_0_1px_2px_rgba(255,255,255,0.95),inset_0_-2px_3px_rgba(71,85,105,0.5),0_1px_2px_rgba(0,0,0,0.25)]"><span className="h-5 w-7 rounded border border-slate-400/80 bg-gradient-to-br from-slate-100 via-sky-100 to-slate-300 shadow-inner"/><span className="absolute inset-x-0 top-1/2 h-px bg-white/80"/><span className="absolute inset-y-0 left-1/2 w-px bg-white/70"/></span><div className="flex min-w-20 flex-col items-end gap-0.5">{logoUrl && <img src={logoUrl} alt={`Logo ${nombres[franquicia] ?? franquicia}`} className="h-8 max-w-24 object-contain drop-shadow-sm"/>}<span className="text-right text-[9px] font-semibold leading-tight tracking-wide text-white/95">{nombres[franquicia] ?? franquicia}</span></div></div>
      <p className="font-mono text-base tracking-widest sm:text-lg">{numeroVisual || '•••• •••• •••• ••••'}</p>
      <div className="flex items-end justify-between gap-2 text-[9px] uppercase"><div className="min-w-0"><span className="block opacity-75">Nombre y apellidos</span><span className="block truncate text-xs">{titular || 'NOMBRE DEL TITULAR'}</span></div><div className="shrink-0 text-right"><span className="block opacity-75">Fecha expiración</span><span className="text-xs">{mes||'MM'}/{anio||'AA'}</span></div></div>
    </div>
  </div>
}
