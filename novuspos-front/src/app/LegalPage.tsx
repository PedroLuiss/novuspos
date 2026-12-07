import { MS } from '@/shared/ui/MS'

type LegalDocumentId = 'terms' | 'privacy'

const documents: Record<LegalDocumentId, {
  title: string
  intro: string
  sections: { title: string; paragraphs: string[] }[]
}> = {
  terms: {
    title: 'Términos de Servicio',
    intro: 'Condiciones de uso de NovusPOS, su sitio web y la aplicación de escritorio.',
    sections: [
      {
        title: '1. Cuenta y acceso',
        paragraphs: [
          'Proporciona información correcta al crear la cuenta y protege tus credenciales. El titular de la cuenta administra quién puede usar el sistema y los permisos de cada usuario.',
          'La prueba gratuita, si está habilitada, y el acceso posterior dependen de las condiciones que se muestren para tu cuenta. Una suscripción vencida bloquea la aplicación de escritorio hasta renovar y activar una clave válida.',
        ],
      },
      {
        title: '2. Uso del sistema',
        paragraphs: [
          'NovusPOS proporciona herramientas para ventas, inventario, clientes, caja y reportes. Tú eres responsable de revisar los datos, precios, impuestos, permisos y documentos que genera tu negocio, así como de cumplir las obligaciones comerciales y tributarias que te correspondan.',
          'La Caja Maestra puede operar con datos locales cuando la licencia está activa y se interrumpe internet. Las terminales Satélite trabajan conectadas a la Maestra por la red local; no cuentan con una cola de operaciones sin conexión.',
        ],
      },
      {
        title: '3. Datos, respaldos y documentos',
        paragraphs: [
          'Los datos operativos se guardan en la base local de la computadora Maestra. Eres responsable de mantener respaldos y proteger los equipos y archivos que contienen información del negocio.',
          'Los tickets pueden generarse en PDF en tamaño carta, 80 mm o 58 mm. La impresión física depende de la impresora, el controlador y el papel disponibles; no se garantiza una calibración específica sin probar ese equipo.',
        ],
      },
      {
        title: '4. Conectividad y disponibilidad',
        paragraphs: [
          'Se requiere internet para funciones como afiliación, administración de cuenta, validación o renovación de licencia, recuperación de contraseña y servicios del portal. El servicio puede requerir mantenimiento o actualizaciones.',
          'El usuario puede enviar solicitudes de soporte desde la aplicación o el portal y adjuntar imágenes opcionales. No envíes información sensible de clientes que no sea necesaria para explicar el problema.',
        ],
      },
      {
        title: '5. Cambios y soporte',
        paragraphs: [
          'Las condiciones de los planes y las funciones pueden actualizarse. Consulta la información vigente en tu cuenta antes de contratar o renovar. Para solicitudes relacionadas con la cuenta o el servicio, utiliza los canales de soporte disponibles en el portal.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Política de Privacidad',
    intro: 'Información sobre los datos que NovusPOS utiliza para prestar el servicio.',
    sections: [
      {
        title: '1. Datos de cuenta y licencia',
        paragraphs: [
          'Al registrarte se procesan datos como nombre, correo electrónico, nombre del negocio y sector comercial. Para administrar el servicio también se usan datos de inicio de sesión, suscripción, activación y la información técnica necesaria para validar la licencia y los equipos afiliados.',
        ],
      },
      {
        title: '2. Información del negocio',
        paragraphs: [
          'Los productos, ventas, clientes, inventario y movimientos de caja se guardan en la base de datos local de la computadora Maestra. No se envían automáticamente al portal como parte del uso normal de la aplicación.',
          'Si utilizas una función de respaldo en el portal, la copia que decidas cargar puede incluir esos datos operativos. La carga se realiza para ofrecer almacenamiento y recuperación del respaldo.',
        ],
      },
      {
        title: '3. Soporte y archivos adjuntos',
        paragraphs: [
          'Cuando envías un reporte, se procesan su categoría, asunto, descripción y datos de contacto de la cuenta. Puedes adjuntar una imagen de forma opcional; el archivo se conserva de forma privada para que el equipo autorizado pueda atender el reporte.',
        ],
      },
      {
        title: '4. Finalidades y conservación',
        paragraphs: [
          'Los datos se utilizan para crear y proteger cuentas, gestionar licencias y suscripciones, prestar soporte, operar respaldos solicitados y mantener el servicio. Se conservan durante el tiempo necesario para esas finalidades y para atender obligaciones aplicables.',
          'El portal puede guardar información técnica de sesión en el navegador para mantener el acceso. Cierra sesión si utilizas un equipo compartido.',
        ],
      },
      {
        title: '5. Control y solicitudes',
        paragraphs: [
          'El titular de la cuenta debe limitar los datos personales que registra en el sistema y administrar el acceso de sus usuarios. Para consultar, corregir o solicitar la revisión de información de cuenta, utiliza los canales de soporte del portal; algunas copias o registros pueden conservarse cuando sea necesario para prestar el servicio o cumplir obligaciones aplicables.',
        ],
      },
    ],
  },
}

export function LegalPage({ document: documentId }: { document: LegalDocumentId }) {
  const document = documents[documentId]
  const otherDocument = documentId === 'terms'
    ? { href: '/privacidad', label: 'Política de Privacidad' }
    : { href: '/terminos', label: 'Términos de Servicio' }

  return (
    <main className="min-h-screen bg-surface px-margin py-space-xl">
      <div className="mx-auto max-w-4xl">
        <header className="mb-space-xl flex items-center justify-between gap-space-md">
          <a href="/" aria-label="Ir a NovusPOS">
            <img src="/novuspos-logo.png" alt="NovusPOS" className="h-9 w-auto" />
          </a>
          <a href="/auth/login" className="font-label-md text-label-md text-primary hover:underline">
            Volver al acceso
          </a>
        </header>

        <article className="rounded-2xl bg-surface-container-lowest p-space-lg shadow-sm md:p-space-xl">
          <div className="mb-space-lg">
            <span className="font-label-sm text-label-sm font-bold uppercase tracking-widest text-primary">
              Información legal
            </span>
            <h1 className="mt-space-xs font-headline-lg text-headline-lg font-bold text-on-surface">
              {document.title}
            </h1>
            <p className="mt-space-sm font-body-md text-body-md text-on-surface-variant">{document.intro}</p>
            <p className="mt-space-xs font-body-sm text-body-sm text-outline">
              Última actualización: 6 de diciembre de 2026
            </p>
          </div>

          <div className="space-y-space-lg">
            {document.sections.map((section) => (
              <section key={section.title}>
                <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">{section.title}</h2>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph} className="mt-space-xs font-body-md text-body-md leading-7 text-on-surface-variant">
                    {paragraph}
                  </p>
                ))}
              </section>
            ))}
          </div>

          <nav className="mt-space-xl flex flex-wrap items-center justify-between gap-space-sm border-t border-outline-variant/30 pt-space-md">
            <a href={otherDocument.href} className="inline-flex items-center gap-space-xs font-label-md text-label-md text-primary hover:underline">
              <MS name="description" />
              {otherDocument.label}
            </a>
            <a href="/" className="font-label-md text-label-md text-primary hover:underline">
              Volver a NovusPOS
            </a>
          </nav>
        </article>
      </div>
    </main>
  )
}
