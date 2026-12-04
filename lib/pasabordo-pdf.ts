import 'server-only'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const colores = {
  vino: [0.435, 0.012, 0.012],
  oscuro: [0.106, 0.114, 0.133],
  gris: [0.39, 0.41, 0.44],
  borde: [0.87, 0.88, 0.90],
  claro: [0.97, 0.97, 0.98],
  blanco: [1, 1, 1],
} as const

function cargarLogoPng() {
  const png = readFileSync(join(process.cwd(), 'public', 'images', 'logo.png'))
  const firma = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  if (!png.subarray(0, 8).equals(firma)) throw new Error('El logotipo del pasabordo no es un PNG válido.')
  const ancho = png.readUInt32BE(16)
  const alto = png.readUInt32BE(20)
  const profundidad = png[24]
  const tipoColor = png[25]
  const entrelazado = png[28]
  if (profundidad !== 8 || tipoColor !== 2 || entrelazado !== 0) throw new Error('El logotipo debe ser un PNG RGB de 8 bits sin entrelazado.')

  const idat: Buffer[] = []
  for (let offset = 8; offset + 12 <= png.length;) {
    const largo = png.readUInt32BE(offset)
    const tipo = png.toString('ascii', offset + 4, offset + 8)
    if (offset + 12 + largo > png.length) throw new Error('El archivo del logotipo está incompleto.')
    if (tipo === 'IDAT') idat.push(png.subarray(offset + 8, offset + 8 + largo))
    offset += 12 + largo
    if (tipo === 'IEND') break
  }
  if (!idat.length) throw new Error('El logotipo no contiene datos de imagen.')
  return { ancho, alto, datos: Buffer.concat(idat) }
}

const logo = cargarLogoPng()

function numero(valor: number) {
  return valor.toFixed(3).replace(/0+$/, '').replace(/\.$/, '') || '0'
}

function color(rgb: readonly number[]) {
  return rgb.map(numero).join(' ')
}

function textoPdf(valor: string) {
  const limpio = valor.normalize('NFC')
    .replace(/[→➜]/g, ' / ')
    .replace(/[•·]/g, ' - ')
    .replace(/[–—]/g, '-')
    .replace(/[^\u0020-\u00FF]/g, ' ')
  let escapado = ''
  for (const caracter of limpio) {
    const codigo = caracter.codePointAt(0) ?? 32
    if (caracter === '(' || caracter === ')' || caracter === '\\') escapado += `\\${caracter}`
    else if (codigo > 126) escapado += `\\${codigo.toString(8).padStart(3, '0')}`
    else escapado += caracter
  }
  return `(${escapado})`
}

function ajustarTamano(texto: string, tamano: number, anchoMaximo: number) {
  return Math.max(8, Math.min(tamano, anchoMaximo / Math.max(texto.length * 0.56, 1)))
}

export function generarPasabordo(datos: {
  pasajero: string
  documento: string
  codigoReserva: string
  codigoVuelo: string
  origen: string
  destino: string
  fechaSalida: string
  horaSalida: string
  zonaHoraria: string
  clase: string
  silla: number
}) {
  const filas: string[] = []
  const rect = (x: number, y: number, width: number, height: number, fill: readonly number[], stroke?: readonly number[]) => {
    filas.push(`${color(fill)} rg ${numero(x)} ${numero(y)} ${numero(width)} ${numero(height)} re f`)
    if (stroke) filas.push(`${color(stroke)} RG 0.8 w ${numero(x)} ${numero(y)} ${numero(width)} ${numero(height)} re S`)
  }
  const linea = (x1: number, y1: number, x2: number, y2: number, stroke: readonly number[], width = 1) => {
    filas.push(`${color(stroke)} RG ${numero(width)} w ${numero(x1)} ${numero(y1)} m ${numero(x2)} ${numero(y2)} l S`)
  }
  const texto = (value: string, x: number, y: number, size: number, font = 'F1', fill: readonly number[] = colores.oscuro) => {
    filas.push(`BT /${font} ${numero(size)} Tf ${color(fill)} rg ${numero(x)} ${numero(y)} Td ${textoPdf(value)} Tj ET`)
  }

  rect(0, 0, 612, 792, colores.blanco)
  rect(0, 620, 612, 172, colores.vino)
  filas.push(`q 178 0 0 66 38 710 cm /Logo Do Q`)
  texto('PASABORDO', 42, 670, 24, 'F2', colores.blanco)
  texto('TARJETA DE EMBARQUE', 44, 649, 9, 'F1', colores.blanco)

  rect(376, 655, 198, 52, colores.blanco)
  texto('CODIGO DE RESERVA', 390, 690, 8, 'F2', colores.gris)
  texto(datos.codigoReserva, 390, 670, ajustarTamano(datos.codigoReserva, 12, 168), 'F2', colores.vino)
  texto(`VUELO ${datos.codigoVuelo}`, 390, 635, ajustarTamano(`VUELO ${datos.codigoVuelo}`, 10, 180), 'F2', colores.blanco)

  rect(36, 493, 540, 106, colores.claro, colores.borde)
  texto('PASAJERO', 52, 574, 8, 'F2', colores.gris)
  texto(datos.pasajero, 52, 545, ajustarTamano(datos.pasajero, 19, 500), 'F2', colores.oscuro)
  linea(52, 529, 560, 529, colores.borde, 0.7)
  texto('DOCUMENTO', 52, 510, 8, 'F2', colores.gris)
  texto(datos.documento, 145, 510, 11, 'F2', colores.oscuro)

  texto('TRAYECTO', 38, 456, 8, 'F2', colores.gris)
  rect(36, 325, 540, 112, colores.blanco, colores.borde)
  texto('ORIGEN', 54, 406, 8, 'F2', colores.gris)
  texto('DESTINO', 354, 406, 8, 'F2', colores.gris)
  texto(datos.origen, 54, 372, ajustarTamano(datos.origen, 20, 208), 'F2', colores.vino)
  texto(datos.destino, 354, 372, ajustarTamano(datos.destino, 20, 208), 'F2', colores.vino)
  linea(264, 366, 326, 366, colores.oscuro, 1.4)
  linea(318, 372, 326, 366, colores.oscuro, 1.4)
  linea(318, 360, 326, 366, colores.oscuro, 1.4)
  texto(datos.codigoVuelo, 54, 342, 9, 'F2', colores.oscuro)

  rect(36, 225, 540, 76, colores.claro, colores.borde)
  texto('FECHA DE SALIDA', 52, 277, 8, 'F2', colores.gris)
  texto(datos.fechaSalida, 52, 255, ajustarTamano(datos.fechaSalida, 12, 238), 'F2', colores.oscuro)
  texto(`${datos.horaSalida} · ${datos.zonaHoraria}`, 52, 237, ajustarTamano(`${datos.horaSalida} · ${datos.zonaHoraria}`, 10, 238), 'F2', colores.vino)
  linea(306, 237, 306, 288, colores.borde, 0.8)
  texto('CLASE', 326, 277, 8, 'F2', colores.gris)
  texto(datos.clase === 'PRIMERA' ? 'PRIMERA' : 'ECONOMICA', 326, 251, 12, 'F2', colores.oscuro)
  linea(438, 237, 438, 288, colores.borde, 0.8)
  texto('SILLA', 457, 277, 8, 'F2', colores.gris)
  texto(String(datos.silla).padStart(2, '0'), 457, 248, 20, 'F2', colores.vino)

  rect(36, 130, 540, 60, colores.vino)
  texto('PRESENTATE EN LA PUERTA DE EMBARQUE CON TU DOCUMENTO DE IDENTIDAD.', 52, 165, 9, 'F2', colores.blanco)
  texto('Consulta la hora de llegada al aeropuerto y los avisos de tu vuelo en Colombian Airways.', 52, 147, 8, 'F1', colores.blanco)
  texto('COLOMBIAN AIRWAYS', 36, 84, 8, 'F2', colores.gris)
  texto('Documento personal de viaje', 425, 84, 8, 'F1', colores.gris)

  const stream = Buffer.from(filas.join('\n'), 'ascii')
  const imagen = Buffer.concat([
    Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${logo.ancho} /Height ${logo.alto} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /DecodeParms << /Predictor 15 /Colors 3 /BitsPerComponent 8 /Columns ${logo.ancho} >> /Length ${logo.datos.length} >>\nstream\n`, 'ascii'),
    logo.datos,
    Buffer.from('\nendstream', 'ascii'),
  ])
  const objetos = [
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>', 'ascii'),
    Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>', 'ascii'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> /XObject << /Logo 7 0 R >> >> /Contents 6 0 R >>', 'ascii'),
    Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', 'ascii'),
    Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', 'ascii'),
    Buffer.concat([Buffer.from(`<< /Length ${stream.length} >>\nstream\n`, 'ascii'), stream, Buffer.from('\nendstream', 'ascii')]),
    imagen,
  ]

  let pdf = Buffer.from('%PDF-1.4\n%CAIRWAYS\n', 'ascii')
  const offsets = [0]
  for (let index = 0; index < objetos.length; index += 1) {
    offsets.push(pdf.length)
    pdf = Buffer.concat([pdf, Buffer.from(`${index + 1} 0 obj\n`, 'ascii'), objetos[index], Buffer.from('\nendobj\n', 'ascii')])
  }
  const xrefOffset = pdf.length
  const xref = `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  return Buffer.concat([pdf, Buffer.from(xref, 'ascii')])
}
