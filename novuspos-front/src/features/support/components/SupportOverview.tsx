import { useState } from 'react'
import { MS } from '@/shared/ui/MS'
import { useSupportForm } from '../hooks/useSupportForm'
import { SupportForm } from './SupportForm'
import { SupportSkeleton } from './SupportSkeleton'
import { SupportSuccess } from './SupportSuccess'
import { SupportTips } from './SupportTips'

const FREQUENT_QUESTIONS = [
  {
    q: '¿Cómo conecto e imprimo con mi impresora térmica de tickets?',
    a: 'En NovusPOS Desktop, dirígete a Ajustes > Impresoras. Elige el controlador de tu impresora (USB, Red o Puerto COM) y el ancho de papel (58mm u 80mm). Haz clic en "Imprimir ticket de prueba" para verificar la conexión.',
  },
  {
    q: '¿Qué hago si se va el internet en mi local comercial?',
    a: 'NovusPOS está diseñado para operar 100% offline. Puedes continuar facturando, cobrando y cerrando turnos de caja sin interrupciones. En cuanto regrese la conexión, tus ventas y respaldos se sincronizarán solos en la nube.',
  },
  {
    q: '¿Cómo configuro la tasa de cambio en dólares o bolívares?',
    a: 'Puedes configurar la tasa del BCV de forma automática con un clic en el módulo de Caja, o ingresar una tasa manual personalizada desde Ajustes > Divisas y Monedas.',
  },
  {
    q: '¿Puedo usar NovusPOS en varias computadoras o cajas a la vez?',
    a: 'Sí. Puedes instalar NovusPOS en varias terminales dentro de tu misma red local conectándolas a una base de datos central en tu caja principal.',
  },
]

/** Módulo de Soporte Técnico: formulario validado, consejos y preguntas frecuentes. */
export function SupportOverview() {
  const { draft, ticket, fieldErrors, formError, isSubmitting, setField, submit, startAgain } = useSupportForm()
  const [openFaq, setOpenFaq] = useState<number | null>(null)

  return (
    <div className="flex flex-col gap-6">
      {/* Module Header */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <MS name="headset_mic" className="text-[24px]" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Centro de Ayuda y Soporte Técnico</h1>
          <p className="text-xs sm:text-sm text-on-surface-variant">
            Comunícate con ingenieros especialistas para resolver cualquier duda o incidencia operativa.
          </p>
        </div>
      </div>

      {ticket ? (
        <SupportSuccess ticket={ticket} email={draft.email} onAgain={startAgain} />
      ) : isSubmitting ? (
        <SupportSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              <SupportForm
                draft={draft}
                fieldErrors={fieldErrors}
                formError={formError}
                isSubmitting={isSubmitting}
                onChange={setField}
                onSubmit={() => void submit()}
              />
            </div>
            <div className="lg:col-span-4">
              <SupportTips />
            </div>
          </div>

          {/* Self-Service FAQs */}
          <div className="rounded-2xl bg-surface-container-lowest border border-outline-variant/50 p-6 sm:p-7 shadow-sm flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <MS name="quiz" className="text-primary text-[22px]" />
              <div>
                <h2 className="text-base font-bold text-on-surface">Preguntas Frecuentes y Respuestas Rápidas</h2>
                <span className="text-xs text-on-surface-variant">Soluciones inmediatas a dudas habituales de configuración</span>
              </div>
            </div>

            <div className="flex flex-col divide-y divide-outline-variant/30 mt-1">
              {FREQUENT_QUESTIONS.map((item, idx) => {
                const isOpen = openFaq === idx
                return (
                  <div key={item.q} className="py-3.5">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between text-left gap-3 text-xs sm:text-sm font-semibold text-on-surface hover:text-primary transition cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <MS name={isOpen ? 'expand_less' : 'expand_more'} className="text-[20px] text-on-surface-variant shrink-0" />
                    </button>
                    {isOpen && (
                      <p className="text-xs text-on-surface-variant mt-2 leading-relaxed bg-surface-container-low/60 p-3.5 rounded-xl border border-outline-variant/30">
                        {item.a}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
