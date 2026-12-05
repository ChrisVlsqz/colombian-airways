# **Diagramas Entidad-Relación y de Clases**

**Sistema de Gestión de Tiquetes Aéreos en Línea (Colombian Airways)** · Proyecto Laboratorio de Software

Revisión 2.0 · 02/12/2026 · Equipo Colombian Airways

## **1\. Introducción**

### **1.1 Propósito**

Este documento describe el modelo relacional y la organización modular que sustentan la aplicación Colombian Airways. El modelo de datos refleja las tablas PostgreSQL definidas por Drizzle y las migraciones del sistema. El modelo de clases representa los módulos TypeScript, acciones de servidor y servicios; no presupone una arquitectura de objetos de dominio que el código no utiliza.

### **1.2 Fuentes**

| Documento o fuente | Uso |
| :---- | :---- |
| Especificación de requisitos de software | Reglas funcionales, datos y controles de calidad |
| Casos de uso | Actores, flujos y permisos |
| Historias de usuario y mockups | Criterios de aceptación e interacción |
| lib/db/schema.ts y supabase/migrations | Tablas, columnas, claves y restricciones relacionales |
| app, components y lib | Rutas, acciones y módulos de ejecución |
| docs/conectividad-vuelos-con-escalas.md | Topología y planificación de rutas |

### **1.3 Convenciones**

* Las tablas del diagrama ER se representan con los nombres físicos en mayúsculas y atributos con sus nombres persistidos.
* PK identifica llave primaria, FK llave foránea y UK restricción de unicidad.
* Los campos de tipo, estado y rol son cadenas con valores validados por las reglas de dominio o por restricciones SQL.
* El diagrama UML usa el estereotipo «module» para distinguir módulos TypeScript de clases instanciables. Los nombres dentro de cada compartimento son operaciones exportadas o responsabilidades del módulo.
* Las relaciones que son opcionales aceptan FK nula. Las reglas que dependen de varias filas, horarios o permisos se validan en servicios transaccionales, además de las restricciones SQL que correspondan.

### **1.4 Contenido**

* Sección 2: organización de persistencia y operación del dominio.
* Sección 3: modelo ER de las tablas actuales.
* Sección 4: diagrama modular de la implementación.
* Sección 5: restricciones y trazabilidad.

## **2\. Modelo de persistencia y operación**

La aplicación está construida con Next.js App Router, componentes React, acciones de servidor TypeScript, Drizzle ORM y PostgreSQL/Supabase. Better Auth gestiona credenciales y sesiones. El envío de correo se intenta inmediatamente después de confirmar la operación; una tabla outbox conserva las notificaciones para reintento mediante endpoints protegidos. Los archivos de imágenes se cargan al almacenamiento configurado de Supabase.

El flujo de compra no tiene tablas CARRITO ni ITEM_CARRITO. La tabla RESERVA_COMPRA conserva la operación iniciada, sus tiquetes, valor y vencimiento. Los registros tipo RESERVA retienen cupos; al aprobarse el pago, la misma operación cambia a COMPRA/PAGADA. La migración de sustitución elimina las tablas antiguas de carrito.

Un itinerario puede tener un tramo de ida y, opcionalmente, regreso. Cada tramo referencia hasta dos vuelos, enlazados por ITINERARIO_SEGMENTO en secuencia 1 o 2. Las reglas de red habilitan rutas directas nacionales e internacionales concretas; la búsqueda crea conexiones de una escala entre vuelos compatibles con el tiempo de espera configurado.

## **3\. Modelo entidad-relación**

### **3.1 Identidad, sesión y seguridad**

~~~mermaid
erDiagram
  USER {
    text id PK
    text name
    text email UK
    boolean emailVerified
    text image
    timestamp createdAt
    timestamp updatedAt
    text username UK
    text displayUsername
    text role
    boolean mustChangePassword
    boolean active
  }
  SESSION {
    text id PK
    timestamp expiresAt
    text token UK
    timestamp createdAt
    timestamp updatedAt
    text ipAddress
    text userAgent
    text userId FK
  }
  ACCOUNT {
    text id PK
    text accountId
    text providerId
    text userId FK
    text accessToken
    text refreshToken
    text idToken
    timestamp accessTokenExpiresAt
    timestamp refreshTokenExpiresAt
    text scope
    text password
    timestamp createdAt
    timestamp updatedAt
  }
  VERIFICATION {
    text id PK
    text identifier
    text value
    timestamp expiresAt
    timestamp createdAt
    timestamp updatedAt
  }
  PROFILE {
    text user_id PK, FK
    text tipo_documento
    text numero_documento UK
    text pais_origen
    text departamento
    text municipio
    text nombres
    text apellidos
    date fecha_nacimiento
    text tipo_via
    text numero_via
    text complemento_via
    text direccion_adicional
    text genero
    boolean acepta_tratamiento_datos
    boolean registro_completo
    timestamp created_at
    timestamp updated_at
  }
  VISITOR_SESSION {
    text id PK
    text token UK
    text user_id FK
    timestamp expires_at
    timestamp created_at
  }
  LOGIN_ATTEMPT {
    text identificador PK
    integer intentos
    timestamp bloqueado_hasta
    timestamp updated_at
  }
  ACTIVITY_LOG {
    integer id PK
    text user_id FK
    text accion
    text detalle
    timestamp created_at
  }
  ADMIN_AUDIT {
    integer id PK
    text administrador_id
    text administrador_nombre
    text administrador_correo
    text accion
    text modulo
    text entidad
    text registro_id
    json valores_anteriores
    json valores_nuevos
    text ip
    timestamp created_at
  }
  SYSTEM_PARAMETER {
    text clave PK
    text valor
    text descripcion
  }
  USER ||--o{ SESSION : inicia
  USER ||--o{ ACCOUNT : autentica
  USER ||--o| PROFILE : describe
  USER ||--o| VISITOR_SESSION : vincula
  USER o|--o{ ACTIVITY_LOG : genera
~~~

VERIFICATION, LOGIN_ATTEMPT, ADMIN_AUDIT y SYSTEM_PARAMETER son registros independientes en el modelo relacional. ADMIN_AUDIT conserva datos del actor como instantánea para que la auditoría sobreviva a cambios del perfil.

### **3.2 Geografía, red de vuelos, noticias y búsqueda**

~~~mermaid
erDiagram
  CITY {
    integer id PK
    text nombre UK
    text pais
    text zona_horaria_iana
    boolean es_capital_nacional
    boolean es_origen_internacional
    boolean es_destino_internacional
    text categoria_conectividad
    text imagen_url
    timestamp created_at
  }
  AIRPORT {
    integer id PK
    integer ciudad_id FK
    text codigo UK
    text nombre
    text zona_horaria_iana
    boolean principal
    boolean activo
    timestamp created_at
  }
  AIR_ROUTE {
    integer id PK
    integer origen_id FK
    integer destino_id FK
    text tipo
    integer frecuencia_diaria_minima
    boolean activa
    timestamp created_at
  }
  FLIGHT {
    integer id PK
    integer ruta_id FK
    text codigo_vuelo UK
    integer origen_id FK
    integer destino_id FK
    date fecha_salida
    time hora_salida
    date fecha_llegada
    time hora_llegada
    integer tiempo_vuelo_minutos
    numeric costo_persona
    numeric costo_economica
    numeric costo_primera
    text tipo_vuelo
    integer capacidad_primera
    integer capacidad_economica
    text estado
    text imagen_url
    date fecha_archivo
    timestamp created_at
  }
  PROMOTION {
    integer id PK
    integer vuelo_id FK
    numeric valor_promocional
    integer cupos_cubiertos
    integer cupos_disponibles
    timestamp fecha_expiracion
    boolean activa
    timestamp created_at
  }
  NEWS {
    integer id PK
    text titulo
    text contenido
    text tipo
    integer vuelo_id FK
    integer promocion_id FK
    boolean activa
    timestamp created_at
  }
  VISITOR_SESSION {
    text id PK
  }
  USER {
    text id PK
  }
  SEARCH_RECORD {
    integer id PK
    text sesion_visitante_id FK
    text user_id FK
    integer origen_id FK
    integer destino_id FK
    date fecha_salida
    numeric costo_minimo
    numeric costo_maximo
    text tipo_vuelo
    timestamp created_at
  }
  CITY ||--o{ AIRPORT : contiene
  CITY ||--o{ AIR_ROUTE : origen
  CITY ||--o{ AIR_ROUTE : destino
  CITY ||--o{ FLIGHT : origen
  CITY ||--o{ FLIGHT : destino
  AIR_ROUTE o|--o{ FLIGHT : programa
  FLIGHT ||--o{ PROMOTION : ofrece
  FLIGHT o|--o{ NEWS : anuncia
  PROMOTION o|--o{ NEWS : anuncia
  VISITOR_SESSION o|--o{ SEARCH_RECORD : agrupa
  USER o|--o{ SEARCH_RECORD : realiza
  CITY o|--o{ SEARCH_RECORD : selecciona
~~~

AIR_ROUTE tiene unicidad para cada par dirigido de ciudades y una regla que valida las categorías de conectividad. FLIGHT debe referenciar una ruta activa cuyo origen, destino y tipo coincidan. NEWS puede apuntar a vuelo o promoción, y se desactiva cuando el elemento asociado deja de estar vigente.

### **3.3 Reservas, pasajeros, segmentos y tiquetes**

~~~mermaid
erDiagram
  USER {
    text id PK
  }
  RESERVATION_PURCHASE {
    integer id PK
    text codigo_reserva UK
    text cliente_id FK
    text tipo
    text tipo_trayecto
    text estado
    timestamp vence_en
    timestamp convertida_en
    numeric valor_total
    integer pago_id FK
    integer reemplaza_reserva_id FK
    timestamp created_at
  }
  PASSENGER {
    integer id PK
    text documento UK
    text nombres
    text apellidos
    date fecha_nacimiento
    text genero
    text telefono
    text correo
    text nombre_contacto
    text telefono_contacto
    text user_id FK
    timestamp created_at
  }
  ITINERARY {
    integer id PK
    integer reserva_compra_id FK
    text tramo
    integer origen_id FK
    integer destino_id FK
    timestamp created_at
  }
  ITINERARY_SEGMENT {
    integer id PK
    integer itinerario_id FK
    integer vuelo_id FK
    integer secuencia
    timestamp created_at
  }
  TICKET {
    integer id PK
    integer reserva_compra_id FK
    integer pasajero_id FK
    integer vuelo_id FK
    text tramo
    text clase
    text numero_silla
    boolean silla_confirmada
    integer cambios_silla
    text estado
    timestamp checkin_en
    text pdf_pasabordo
    numeric valor_pagado
    integer promocion_id FK
    integer tiquete_origen_id FK
    timestamp created_at
  }
  CITY {
    integer id PK
  }
  FLIGHT {
    integer id PK
  }
  PAYMENT {
    integer id PK
  }
  PROMOTION {
    integer id PK
  }
  USER ||--o{ RESERVATION_PURCHASE : administra
  USER o|--o{ PASSENGER : vincula
  RESERVATION_PURCHASE ||--o{ TICKET : contiene
  RESERVATION_PURCHASE ||--o{ ITINERARY : define
  RESERVATION_PURCHASE o|--o| PAYMENT : liquida
  RESERVATION_PURCHASE o|--o| RESERVATION_PURCHASE : reemplaza
  PASSENGER ||--o{ TICKET : viaja
  FLIGHT ||--o{ TICKET : asigna
  FLIGHT ||--o{ ITINERARY_SEGMENT : integra
  ITINERARY ||--|{ ITINERARY_SEGMENT : ordena
  CITY ||--o{ ITINERARY : origen_destino
  PROMOTION o|--o{ TICKET : determina_tarifa
  TICKET o|--o{ TICKET : reubica
~~~

Una reserva de ida y vuelta puede tener dos registros ITINERARY, uno por tramo. Cada uno tiene uno o dos ITINERARY_SEGMENT ordenados. Los tiquetes enlazan al pasajero con cada vuelo, de modo que una persona en conexión tiene un tiquete por segmento. valor_pagado queda guardado en cada tiquete y no cambia al modificar o desactivar una promoción.

### **3.4 Cuenta financiera, pagos, suscripciones, mensajes y correo**

~~~mermaid
erDiagram
  USER {
    text id PK
  }
  FINANCIAL_ACCOUNT {
    integer id PK
    text user_id FK
    numeric saldo
    timestamp created_at
  }
  CARD {
    integer id PK
    text user_id FK
    text tipo
    text titular
    varchar ultimos_cuatro
    text franquicia
    text token_cifrado UK
    integer mes_vencimiento
    integer anio_vencimiento
    timestamp created_at
    timestamp updated_at
  }
  PAYMENT {
    integer id PK
    text user_id FK
    integer tarjeta_id FK
    text metodo
    numeric valor
    text referencia UK
    text estado
    timestamp created_at
  }
  FINANCIAL_MOVEMENT {
    integer id PK
    integer cuenta_financiera_id FK
    text tipo
    numeric valor
    text referencia UK
    timestamp created_at
  }
  NEWS_SUBSCRIPTION {
    text user_id PK, FK
    boolean activa
    timestamp suscrito_en
    timestamp cancelado_en
  }
  MESSAGE {
    integer id PK
    text cliente_id FK
    text remitente_id FK
    text destinatario_id FK
    text texto
    boolean leido
    timestamp created_at
  }
  EMAIL_NOTIFICATION {
    integer id PK
    text destinatario
    text asunto
    text cuerpo
    text estado
    integer intentos
    timestamp created_at
  }
  USER ||--o| FINANCIAL_ACCOUNT : posee
  USER ||--o{ CARD : registra
  USER ||--o{ PAYMENT : paga
  CARD o|--o{ PAYMENT : autoriza
  FINANCIAL_ACCOUNT ||--o{ FINANCIAL_MOVEMENT : registra
  USER ||--o| NEWS_SUBSCRIPTION : configura
  USER ||--o{ MESSAGE : participa
~~~

El movimiento financiero no tiene una FK hacia pago; ambas tablas comparten una referencia única creada por la operación financiera. Los movimientos son inmutables. La autorización de tarjeta es simulada en el código y no se integra con un adquirente bancario. La tabla notificacion_correo admite los estados PENDIENTE, ENVIANDO, ENVIADO, FALLIDO y RESULTADO_INCIERTO.

### **3.5 Reglas de integridad relacional y de dominio**

| Regla | Aplicación |
| :---- | :---- |
| Identidad | El correo y nombre de usuario se comparan sin distinguir mayúsculas; el documento de perfil es único por tipo y número. El documento de pasajero es único en la tabla de pasajeros. |
| Capacidad | La reserva valida cupos y asigna una silla libre de la clase seleccionada dentro de la transacción. |
| Viajero | No se repite el mismo pasajero en el mismo vuelo; se valida edad adulta acompañante y se rechazan tiquetes activos con intervalo solapado. |
| Itinerario | La secuencia de segmento va de 1 a 2 y es única dentro del tramo; los servicios validan ciudades consecutivas y conexión temporal. |
| Promoción | Un índice único parcial impide más de una promoción activa por vuelo. Las ofertas solo cubren cupos disponibles y el tiquete preserva valor_pagado. |
| Pago | La referencia es única en pago y movimiento_financiero. La transacción conserva el mismo valor de referencia para reconciliación. El esquema vigente exige tarjeta_id para método TARJETA. |
| Tarjeta | Se guarda token HMAC y datos parciales de presentación; no se conserva PAN ni CVV. |
| Movimiento | Un trigger de PostgreSQL rechaza actualizar o borrar movimientos financieros. |
| Reservas | La conversión, cancelación y expiración se validan por estado. La limpieza programada está disponible mediante endpoint para un planificador externo; las consultas y operaciones pertinentes también liberan reservas vencidas. |

## **4\. Diagramas de clases y módulos**

### **4.1 Organización de ejecución**

La aplicación no define un modelo central de clases de dominio. Las páginas, acciones de servidor y funciones de servicio están organizadas en módulos TypeScript. Por ello, el siguiente UML usa «module» como agrupador de código y no implica que existan objetos instanciados con esos nombres.

~~~mermaid
classDiagram
  class AppRouter {
    <<module>>
    rutas Next.js
    render páginas servidor/cliente
    aplica layouts por rol
  }
  class AuthActions {
    <<module>>
    registrarCliente()
    verificarRegistroOtp()
    iniciarSesion()
    cerrarSesion()
    recuperarContrasena()
  }
  class FlightActions {
    <<module>>
    programarVuelo()
    editarVuelo()
    cancelarVuelo()
    gestionarPromocion()
  }
  class SearchActions {
    <<module>>
    buscarVuelos()
    buscarItinerarios()
    registrarBusqueda()
  }
  class ReservationActions {
    <<module>>
    crearReserva()
    pagarReserva()
    cancelarReserva()
    gestionarCheckin()
    cambiarSilla()
  }
  class FinanceActions {
    <<module>>
    gestionarTarjetas()
    consultarSaldo()
    recargarSaldo()
  }
  class AdminRootActions {
    <<module>>
    administrarUsuarios()
    consultarAuditoria()
    configurarDestinos()
  }
  class ReservationServices {
    <<module>>
    operaciones transaccionales
    validación de viajeros
    disponibilidad y asignación
    expiración de reservas
    cola de correo
  }
  class PaymentService {
    <<module>>
    autorizar tarjeta simulada
    debitar saldo
    registrar pago
    registrar movimiento
  }
  class FlightNetwork {
    <<module>>
    validar rutas activas
    construir itinerarios
    validar tiempo de escala
  }
  class SessionServices {
    <<module>>
    obtener usuario actual
    sesión visitante firmada
    permisos por rol
  }
  class DatabaseSchema {
    <<module>>
    tablas Drizzle
    claves foráneas
    índices y restricciones SQL
  }
  class PostgreSQL {
    <<external>>
    persistencia relacional
    transacciones
    constraints y triggers
  }
  AppRouter --> AuthActions
  AppRouter --> FlightActions
  AppRouter --> SearchActions
  AppRouter --> ReservationActions
  AppRouter --> FinanceActions
  AppRouter --> AdminRootActions
  AuthActions --> SessionServices
  SearchActions --> FlightNetwork
  SearchActions --> DatabaseSchema
  FlightActions --> FlightNetwork
  FlightActions --> DatabaseSchema
  ReservationActions --> ReservationServices
  ReservationActions --> PaymentService
  ReservationActions --> DatabaseSchema
  FinanceActions --> PaymentService
  FinanceActions --> DatabaseSchema
  AdminRootActions --> DatabaseSchema
  ReservationServices --> SessionServices
  ReservationServices --> DatabaseSchema
  PaymentService --> DatabaseSchema
  FlightNetwork --> DatabaseSchema
  DatabaseSchema --> PostgreSQL
~~~

### **4.2 Módulos y responsabilidades**

| Ubicación | Responsabilidad |
| :---- | :---- |
| app/*/page.tsx y app/*/layout.tsx | Rutas, carga de datos, presentación y protección de áreas |
| app/actions/auth.ts | Registro, OTP, autenticación, bloqueo de intentos, recuperación y sesión |
| app/actions/vuelos.ts | Alta, edición, cancelación, tarifas, promociones y publicación relacionada |
| app/actions/busqueda.ts | Búsqueda filtrada, disponibilidad, rutas directas y armado de conexiones |
| app/actions/reservas.ts | Reservas/compra, viajeros, tiquetes, pagos, cancelación, check-in, sillas y recomendaciones |
| app/actions/finanzas.ts | Gestión de tarjetas, consulta financiera y recargas |
| app/actions/noticias.ts y app/actions/suscripcion.ts | Noticias y estado de suscripción del cliente |
| app/actions/mensajes.ts | Conversación entre clientes y administración |
| app/actions/root.ts | Gestión privilegiada de usuarios, auditoría y seguridad |
| lib/reservas/* | Reglas, disponibilidad, operaciones, planificación de expiración y outbox de correo |
| lib/finanzas/* | Procesamiento de pagos simulado y detección de franquicia |
| lib/vuelos/red-aerea.ts | Topología de rutas, reglas y utilidades de conectividad |
| lib/session.ts y lib/visitor-session.ts | Contexto autenticado y continuidad de sesión visitante |
| lib/db/schema.ts y lib/db/index.ts | Definiciones Drizzle y acceso PostgreSQL |
| components/* | Formularios interactivos, navegación, dashboards, tarjetas, pagos y chatbot |
| app/api/cron/* | Endpoints protegidos para archivado y limpieza operativa; un planificador externo debe invocarlos |
| app/api/pasabordos/[id]/route.ts | Generación dinámica del PDF de pasabordo con token firmado |

### **4.3 Flujos transaccionales**

~~~mermaid
sequenceDiagram
  actor Cliente
  participant UI as Next.js UI
  participant Action as Server Action
  participant Rules as Dominio reservas/finanzas
  participant DB as PostgreSQL

  Cliente->>UI: Selecciona vuelo e ingresa viajeros
  UI->>Action: Crear reserva
  Action->>Rules: Validar rol, cupos, pasajeros y horarios
  Rules->>DB: Transacción de reserva, tiquetes y sillas
  DB-->>UI: Código, vigencia y total
  Cliente->>UI: Confirma pago
  UI->>Action: Pagar reserva
  Action->>Rules: Validar reserva y medio
  Rules->>DB: Pago + movimiento + conversión de reserva
  DB-->>UI: Referencia y confirmación
~~~

Si falla una validación o el pago, la transacción revierte las modificaciones que se ejecutaron dentro de ella. La transacción persiste la notificación junto con la operación. Después del commit, la aplicación intenta el envío por SMTP inmediatamente. Los fallos confirmados permanecen en outbox para reintento cuando se invoque el endpoint protegido; un resultado incierto no se reintenta automáticamente para evitar correos duplicados.

## **5\. Trazabilidad**

| Capacidad | Entidades principales | Módulos |
| :---- | :---- | :---- |
| Registro, autenticación y perfil | USER, AUTH_ACCOUNT, SESSION, VERIFICATION, PROFILE, LOGIN_ATTEMPT | auth actions, Better Auth, session services |
| Programación y disponibilidad | CITY, AIRPORT, AIR_ROUTE, FLIGHT, PROMOTION, NEWS | flight actions, search actions, flight network |
| Compra, reserva e itinerarios | RESERVATION_PURCHASE, PASSENGER, TICKET, ITINERARY, ITINERARY_SEGMENT | reservation actions y lib/reservas |
| Pagos y recargas | FINANCIAL_ACCOUNT, CARD, PAYMENT, FINANCIAL_MOVEMENT | finance actions y lib/finanzas/pagos |
| Noticias y comunicación | NEWS_SUBSCRIPTION, NEWS, MESSAGE, EMAIL_NOTIFICATION | news, subscription, message y outbox |
| Auditoría | ACTIVITY_LOG, ADMIN_AUDIT, SYSTEM_PARAMETER | root actions y lib/actividad |

## **6\. Consideraciones de despliegue**

Los endpoints /api/cron/archivar-vuelos y /api/cron/limpieza-operaciones requieren CRON_SECRET y pueden ser invocados por un planificador del hosting; el repositorio no configura la periodicidad. La búsqueda y algunas operaciones también procesan vencimientos. La limpieza atiende la outbox de correo por lotes. La aplicación depende de PostgreSQL, Better Auth, variables de correo SMTP y almacenamiento de Supabase para las cargas de imagen; cambiar de proveedor exige configurar y validar esos servicios. La integración actual de pagos es simulada y no debe interpretarse como conexión a una red bancaria.
