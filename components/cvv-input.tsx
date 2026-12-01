'use client'

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export function CvvInput({ name = 'cvv', required = true }: { name?: string; required?: boolean }) {
  const [visible, setVisible] = useState(false)
  const [value, setValue] = useState('')
  return <div className="relative">
    <input name={name} type={visible ? 'text' : 'password'} value={value} onChange={(event) => setValue(event.target.value.replace(/\D/g, '').slice(0, 4))} required={required} inputMode="numeric" autoComplete="cc-csc" minLength={3} maxLength={4} pattern="[0-9]{3,4}" placeholder="3 o 4 dígitos" className="h-10 w-full rounded-md border bg-background px-3 pr-11" aria-label="CVV" />
    <button type="button" onClick={() => setVisible((current) => !current)} aria-label={visible ? 'Ocultar CVV' : 'Mostrar CVV'} aria-pressed={visible} className="absolute inset-y-0 right-0 grid w-10 place-items-center text-muted-foreground hover:text-foreground">
      {visible ? <EyeOff aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
    </button>
  </div>
}
