'use client'

import { useEffect, useRef, useState } from 'react'
import { Button as ButtonPrimitive } from '@base-ui/react/button'
import { cn } from 'cn'
import { buttonVariants, type ButtonVariants } from './button-variants'

function Button({
  className,
  variant = 'default',
  size = 'default',
  disabled,
  ...props
}: ButtonPrimitive.Props & ButtonVariants) {
  const buttonRef = useRef<HTMLButtonElement>(null)
  const [formValid, setFormValid] = useState(false)
  const validatesForm = props.type === 'submit' && !props.formNoValidate

  useEffect(() => {
    if (!validatesForm) return
    const form = buttonRef.current?.form
    if (!form) {
      setFormValid(true)
      return
    }
    const updateValidity = () => setFormValid(form.checkValidity())
    updateValidity()
    form.addEventListener('input', updateValidity)
    form.addEventListener('change', updateValidity)
    return () => {
      form.removeEventListener('input', updateValidity)
      form.removeEventListener('change', updateValidity)
    }
  }, [validatesForm])

  return <ButtonPrimitive
    ref={buttonRef}
    data-slot="button"
    className={cn(buttonVariants({ variant, size, className }))}
    disabled={disabled || (validatesForm && !formValid)}
    {...props}
  />
}

export { Button }
