import 'server-only'

export function generarPasabordo(datos: { pasajero: string; documento: string; codigoReserva: string; codigoVuelo: string; origen: string; destino: string; salida: string; clase: string; silla: number }) {
  const encoder = new TextEncoder()
  const escape = (value: string) => value.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7E]/g, '?')
  const rows: string[] = []
  let y = 735
  rows.push('BT /F1 21 Tf 48 747 Td (COLOMBIAN AIRWAYS) Tj ET')
  rows.push('BT /F1 12 Tf 48 716 Td (PASABORDO) Tj ET')
  const fields: [string, string][] = [['VIAJERO', datos.pasajero], ['DOCUMENTO', datos.documento], ['VUELO', datos.codigoVuelo], ['ORIGEN', datos.origen], ['DESTINO', datos.destino], ['FECHA Y HORA', datos.salida], ['CLASE', datos.clase === 'PRIMERA' ? 'PRIMERA CLASE' : 'ECONOMICA'], ['SILLA', String(datos.silla)], ['CODIGO DE RESERVA', datos.codigoReserva]]
  for (const [label, value] of fields) {
    rows.push(`BT /F1 9 Tf 48 ${y} Td (${escape(label)}) Tj ET`)
    rows.push(`BT /F1 13 Tf 48 ${y - 19} Td (${escape(value.slice(0, 80))}) Tj ET`)
    y -= 64
  }
  rows.push('BT /F1 9 Tf 48 75 Td (Presentate en la puerta de embarque con tu documento de identidad.) Tj ET')
  const stream = rows.join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    `<< /Length ${encoder.encode(stream).length} >>\nstream\n${stream}\nendstream`,
  ]
  let content = '%PDF-1.4\n%CAIRWAYS\n'
  const offsets = [0]
  for (let index = 0; index < objects.length; index += 1) {
    offsets.push(encoder.encode(content).length)
    content += `${index + 1} 0 obj\n${objects[index]}\nendobj\n`
  }
  const xref = encoder.encode(content).length
  content += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return encoder.encode(content)
}
