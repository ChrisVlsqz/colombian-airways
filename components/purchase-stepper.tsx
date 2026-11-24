const STEPS = ['Vuelo', 'Viajeros', 'Carrito', 'Pago', 'Confirmación'] as const

export function PurchaseStepper({ current }: { current: 1 | 2 | 3 | 4 | 5 }) {
  return (
    <nav aria-label="Progreso de compra" className="mb-6">
      <ol className="grid grid-cols-5 gap-2">
        {STEPS.map((step, index) => {
          const number = index + 1
          const complete = number < current
          const active = number === current
          return (
            <li
              key={step}
              aria-current={active ? 'step' : undefined}
              className={`flex min-h-10 items-center justify-center gap-1 rounded-md px-1 py-2 text-center text-[10px] font-semibold sm:px-2 sm:text-sm ${
                complete
                  ? 'bg-emerald-100 text-emerald-900'
                  : active
                    ? 'bg-sky-700 text-white'
                    : 'bg-slate-100 text-slate-600'
              }`}
            >
              <span>{number}.</span><span>{step}</span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
