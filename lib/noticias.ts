const IMAGE_MARKER = /^\[\[SGTA_IMAGE:(\/api\/uploads\/noticias\/[0-9a-f-]{36}\.(?:jpg|png|webp))\]\]\r?\n?/i

export function extraerContenidoNoticia(contenido: string) {
  const match = IMAGE_MARKER.exec(contenido)
  return { imagen: match?.[1] ?? null, contenido: match ? contenido.slice(match[0].length) : contenido }
}
