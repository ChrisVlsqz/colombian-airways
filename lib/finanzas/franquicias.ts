export type FranquiciaTarjeta = 'VISA' | 'MASTERCARD' | 'AMEX' | 'DISCOVER' | 'DINERS' | 'JCB' | 'UNIONPAY' | 'OTRA'

export function detectarFranquicia(numero: string): FranquiciaTarjeta {
  if (/^4/.test(numero)) return 'VISA'
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7([01]|20)))/.test(numero)) return 'MASTERCARD'
  if (/^(34|37)/.test(numero)) return 'AMEX'
  if (/^(6011|65|64[4-9]|622(12[6-9]|1[3-9]\d|[2-8]\d\d|9([01]\d|2[0-5])))/.test(numero)) return 'DISCOVER'
  if (/^(30[0-5]|36|38|39)/.test(numero)) return 'DINERS'
  if (/^35(2[89]|[3-8]\d)/.test(numero)) return 'JCB'
  if (/^(62|81)/.test(numero)) return 'UNIONPAY'
  return 'OTRA'
}
