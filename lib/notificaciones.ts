export type ConfirmacionCompraCorreo = {
  clienteNombre: string
  codigoReserva: string
  referenciaPago: string
  totalPagado: number
  metodoPago: 'SALDO' | 'TARJETA'
  tickets: {
    pasajero: string
    codigoVuelo: string
    origen: string
    destino: string
    fechaSalida: string
    horaSalida: string
    clase: string
    silla: number
  }[]
}
