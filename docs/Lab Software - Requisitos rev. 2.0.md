  
**Especificación de requisitos de software**

**Proyecto:** Sistema de gestión de compra y reserva de tiquetes aéreos en línea

Producto: Sistema de Gestión de Tiquetes Aéreos en Línea (Colombian Airways)

**Revisión 2.0**

Diciembre de 2026

*Documento elaborado conforme al estándar IEEE Std 830-1998 (Recommended Practice for Software Requirements Specifications).*

**Historial de revisiones**

| Fecha | Revisión | Descripción | Autor |
| :---- | :---- | :---- | :---- |
| 15/09/2026 | 1.0 | Versión inicial de la especificación de requisitos de software | \[Nombre del autor\] |
| 02/12/2026 | 2.0 | Especificación de requisitos, operación y modelo de información | Equipo Colombian Airways |
|  |  |  |  |
|  |  |  |  |

Documento validado por las partes en fecha: \[dd/mm/aaaa\]

| Por el cliente | Por la empresa suministradora |
| ----- | ----- |
|  \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_  |  Christian Velasquez P.
\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_  |
| Fdo. \[Nombre del representante del cliente\] | Fdo. Christian Velasquez Perdomo |

1. # **Introducción**

Este documento presenta la Especificación de Requisitos de Software (SRS) del **Sistema de gestión de compra y reserva de tiquetes aéreos en línea**, elaborada conforme al estándar IEEE Std 830-1998. Reúne los requisitos funcionales, no funcionales y de interfaz que debe cumplir el sistema, a partir del enunciado del Proyecto Laboratorio de Software.

1. ## **Propósito**

El propósito de este documento es describir de forma completa, no ambigua y verificable qué debe hacer el sistema web de gestión, reserva y compra de tiquetes aéreos de la aerolínea. Sirve como base de acuerdo entre el cliente y el equipo de desarrollo, y como punto de partida para el diseño, la implementación y las pruebas.

El documento está dirigido a:

* **Cliente (aerolínea):** para validar que los requisitos reflejan sus necesidades de negocio.

* **Equipo de desarrollo:** para diseñar e implementar el sistema.

* **Equipo de pruebas:** para derivar casos de prueba y verificar el cumplimiento.

* **Administradores del sistema:** para conocer las capacidades y restricciones de la operación.

  2. ## **Alcance**

El producto a desarrollar se denomina **Sistema de Gestión de Tiquetes Aéreos en Línea (SGTA)**. Es una aplicación web responsive para programar vuelos, gestionar itinerarios, buscar, reservar y comprar tiquetes, administrar pagos internos, realizar check-in, gestionar sillas y atender operaciones de clientes y administradores.

El SGTA comprende los siguientes módulos:

* Usuarios.

* Administración de vuelos.

* Compra y reserva de tiquetes.

* Gestión financiera.

* Check-in y cambio de silla.

* Noticias y mensajería.

* Búsqueda.

* Recomendación.

* Chatbot.

Quedan fuera del alcance de esta versión:

* La integración con pasarelas de pago o entidades financieras reales; la gestión financiera se trata como un módulo interno.

* Los vuelos con escalas o conexiones (solo se manejan vuelos directos).

* Servicios complementarios como equipaje, alojamiento o alquiler de vehículos.

* Aplicaciones móviles nativas; el acceso desde dispositivos móviles se atiende con diseño responsive.

Esta SRS es consistente con el enunciado del proyecto (Ref. \[1\]), que es el único documento de mayor nivel disponible. El entorno afectado comprende la operación comercial de la aerolínea (programación y venta de vuelos), la atención al cliente (noticias, mensajería y chatbot) y el proceso de abordaje (check-in y pasabordo).

3. ## **Personal involucrado**

Se relaciona a continuación el personal involucrado en el desarrollo del sistema.

| Nombre | Cesar Augusto Jaramillo Acevedo |
| :---- | :---- |
| **Rol** | Cliente |
| **Categoría profesional** | Representante de la aerolínea |
| **Responsabilidades** | Definir y validar los requisitos del sistema; aprobar esta especificación. |
| **Información de contacto** | swokosky@utp.edu.co |
| **Aprobación** |  \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |

| Nombre | Christian Velásquez Perdomo |
| :---- | :---- |
| **Rol** | Desarrollador |
| **Categoría profesional** | Estudiante, Ingeniería de Sistemas y Computación |
| **Responsabilidades** | Elaborar y mantener esta especificación; diseñar, implementar y probar el sistema. |
| **Información de contacto** | christian.velasquez1@utp.edu.co |
| **Aprobación** |             Christian Velasquez P. \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |

| Nombre | Juan Alejandro Rojas Valencia |
| :---- | :---- |
| **Rol** | Desarrollador |
| **Categoría profesional** | Estudiante, Ingeniería de Sistemas y Computación |
| **Responsabilidades** | Elaborar y mantener esta especificación; diseñar, implementar y probar el sistema. |
| **Información de contacto** | alejandro.rojas1@utp.edu.com |
| **Aprobación** |                     Juan Rojas V. \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ |

4. ## **Definiciones, acrónimos y abreviaturas**

Términos necesarios para interpretar este documento:

| Término | Definición |
| :---- | :---- |
| Administrador | Usuario con privilegios para gestionar el módulo de administración de vuelos; solo puede ser creado por el root. |
| Check-in | Confirmación de presencia del viajero en un vuelo, previa al abordaje, tras la cual se emite el pasabordo. |
| Chatbot | Asistente conversacional automatizado que apoya los procesos de búsqueda y compra de tiquetes. |
| Cliente | Usuario registrado que puede buscar, reservar y comprar tiquetes. |
| Código de reserva | Código generado al completar una compra, enviado por correo a los viajeros y usado para el check-in. |
| Cupo | Silla disponible de un vuelo que puede ser reservada o comprada. |
| HTTPS / TLS | Protocolo de comunicación web cifrado / protocolo criptográfico de transporte seguro. |
| IEEE Std 830-1998 | Práctica recomendada por el IEEE para la especificación de requisitos de software. |
| Pasabordo | Documento PDF que acredita el check-in del viajero e indica vuelo, silla y clase. |
| Promoción | Reducción del valor del tiquete por persona, aplicable solo a los cupos disponibles de un vuelo. |
| RBAC | Control de acceso basado en roles. |
| Reserva | Retención de cupos sin pago, con vigencia máxima de 24 horas. |
| Responsive | Diseño web que adapta su presentación al tamaño de pantalla del dispositivo. |
| RF / RNF | Requisito funcional / requisito no funcional. |
| Root | Usuario creado por defecto en el sistema; es el único que puede crear administradores. |
| SGTA | Sistema de Gestión de Tiquetes Aéreos en Línea, el producto descrito en este documento. |
| SMTP | Protocolo estándar para el envío de correo electrónico. |
| SRS | Software Requirements Specification (Especificación de requisitos de software). |
| Tiquete | Derecho de un viajero a ocupar una silla de un vuelo en una clase de servicio determinada. |
| Trayecto único / completo | Único: origen–destino. Completo: origen–destino–origen (ida y regreso). |
| Viajero | Persona que viaja en un vuelo, identificada por su documento; puede ser distinta del cliente que compra. |
| Visitante | Usuario sin registrar que solo puede buscar vuelos. |
| Vuelo directo | Vuelo sin escalas entre el origen y el destino. |
| Vuelo nacional / internacional | Nacional: entre capitales principales del país. Internacional: de las ciudades de origen autorizadas a las ciudades de destino autorizadas. |

5. ## **Referencias**

| Referencia | Título | Ruta | Fecha | Autor |
| :---- | :---- | :---- | :---- | :---- |
| \[1\] | Proyecto Laboratorio de Software: Sistema de gestión de compra y reserva de tiquetes aéreos en línea (enunciado) | Proyecto\_Lab\_Soft\_2026-02.pdf | 2026-02 | Docente del curso |
| \[2\] | IEEE Std 830-1998, IEEE Recommended Practice for Software Requirements Specifications | NA | 1998 | IEEE |
| \[3\] | Plantilla de formato de la Especificación de requisitos de software (basada en IEEE Std 830-1998) | plantilla\_ieee.doc | NA | Coloriuris (qualitatis.org) |

   6. ## **Resumen**

El resto del documento se organiza de la siguiente manera:

* **Sección 2 – Descripción general:** perspectiva y funcionalidad del producto, usuarios, restricciones, suposiciones y evolución previsible.

* **Sección 3 – Requisitos específicos:** interfaces (3.1), requisitos funcionales por módulo (3.2), requisitos no funcionales (3.3) y otros requisitos (3.4).

* **Sección 4 – Apéndices:** parámetros del sistema, información a almacenar, matriz resumen de requisitos y puntos por aclarar con el cliente.

**Convenciones.** Los requisitos funcionales se identifican como RF-nn y los no funcionales como RNF-nn. La prioridad se expresa como Alta/Esencial, Media/Deseado o Baja/Opcional. Los textos resaltados en amarillo y entre corchetes son datos pendientes de completar o valores que requieren validación con el cliente.

2. # **Descripción general**

Esta sección describe los factores que afectan al producto y a sus requisitos, sin detallar los requisitos mismos, que se presentan en la sección 3\.

1. ## **Perspectiva del producto**

El SGTA es un producto independiente: un sistema web autónomo que no forma parte de un sistema mayor. Interactúa con los actores humanos (visitante, cliente, administrador y root), con un servicio de correo electrónico para el envío de códigos de reserva y pasabordos, y con servicios de apoyo (base de datos, generación de PDF y datos de husos horarios). La Figura 1 muestra el contexto del sistema y sus módulos.

![Diagrama de contexto: cuatro actores, los diez módulos del SGTA y cuatro servicios externos.][image1]

*Figura 1\. Contexto y módulos del SGTA*

2. ## **Funcionalidad del producto**

El SGTA ofrece las siguientes funcionalidades principales, organizadas por módulo:

| Módulo | Funcionalidad | Actores |
| :---- | :---- | :---- |
| Usuarios | Registro y edición de perfil, autenticación y gestión de roles (root, administrador, cliente y visitante). | Todos |
| Administración de vuelos | Programación, edición y cancelación de vuelos nacionales e internacionales; promociones; archivo de vuelos realizados. | Administrador |
| Compra y reserva de tiquetes | Reserva persistida (hasta 24 h o hasta una hora antes de la salida), pago y conversión a compra, con hasta 5 tiquetes por cliente y vuelo, código de reserva, cancelación e histórico. | Cliente |
| Gestión financiera | Registro de tarjetas, saldo, pagos y reintegros. | Cliente |
| Check-in y cambio de silla | Cliente, viajero | Check-in con código o documento, enlace seguro al PDF y gestión de silla desde Mis vuelos. |
| Noticias y mensajería | Noticias de vuelos, suscripción de clientes, ofertas restringidas y mensajería con administradores. | Cliente, administrador |
| Búsqueda | Consulta de vuelos y conexiones por filtros disponibles y rutas activas. | Visitante, cliente |
| Itinerarios | Composición de vuelos directos y de una escala según la red activa. | Visitante, cliente |
| Recomendación | Sugerencia determinista de vuelos a partir de búsquedas y tiquetes comprados. | Cliente |
| Chatbot | Asistencia en los procesos de búsqueda y compra. | Visitante, cliente |

Las funcionalidades se detallan mediante requisitos, casos de uso e historias de usuario que describen actores y reglas del sistema.

3. ## **Características de los usuarios**

| Tipo de usuario | Root |
| :---- | :---- |
| **Formación** | Profesional o técnico en tecnologías de la información. |
| **Habilidades** | Administración de sistemas y manejo seguro de credenciales. |
| **Actividades** | Gestionar su contraseña y crear usuarios administradores. |

| Tipo de usuario | Administrador |
| :---- | :---- |
| **Formación** | Personal operativo o comercial de la aerolínea. |
| **Habilidades** | Ofimática y herramientas web; conocimiento de la operación de vuelos. |
| **Actividades** | Programar, editar y cancelar vuelos; aplicar promociones; consultar vuelos realizados; atender mensajes. |

| Tipo de usuario | Cliente |
| :---- | :---- |
| **Formación** | Público general, sin formación técnica específica. |
| **Habilidades** | Uso básico de navegador y de comercio electrónico en computador o dispositivo móvil. |
| **Actividades** | Buscar, reservar, comprar y cancelar tiquetes; hacer check-in; cambiar silla; gestionar su información financiera; consultar noticias. |

| Tipo de usuario | Visitante |
| :---- | :---- |
| **Formación** | Público general, sin formación técnica específica. |
| **Habilidades** | Navegación web básica. |
| **Actividades** | Buscar vuelos, usar el chatbot y registrarse como cliente. |

   4. ## **Restricciones**

* **Plataforma:** sistema web con diseño responsive.

* **Vuelos nacionales:** el catálogo contiene 32 capitales departamentales, pero los vuelos directos solo se programan sobre rutas activas permitidas.

* **Vuelos internacionales:** los tramos directos nacionales-internacionales usan Bogotá o Medellín como hubs y destinos activos del catálogo. Otras ciudades se conectan mediante una escala permitida.

* **Capacidad inicial:** 25 sillas de primera y 125 económicas en vuelos nacionales; 50 de primera y 200 económicas en internacionales. La disponibilidad se calcula contra los tiquetes activos.

* **Compra y reserva:** máximo 5 tiquetes por cliente y vuelo; la reserva vence a las 24 horas o una hora antes de la salida más próxima, lo que ocurra primero; compras cancelables con al menos 60 minutos de antelación; si hay menores, debe viajar un adulto en el mismo grupo.

* **Roles:** el root y el administrador no pueden comprar ni reservar; solo el root crea administradores.

* **Sillas:** asignación inicial aleatoria; un solo cambio por tiquete y ninguno después del check-in.

* **Desarrollo:** el enunciado no impone metodología, lenguaje ni plataforma; el equipo adoptará una arquitectura modular y principios de código limpio (ver Mantenibilidad).

  5. ## **Suposiciones y dependencias**

* El servicio de correo electrónico está disponible para enviar códigos de reserva y pasabordos; si no lo estuviera, deberían revisarse los requisitos de notificación.

* La gestión financiera opera de forma interna o simulada, sin conexión a pasarelas de pago reales (por motivos académicos).

* Se dispone de datos confiables de husos horarios (incluido el horario de verano) para calcular la hora local de llegada de los vuelos internacionales.

* Los usuarios cuentan con un navegador web moderno y conexión a Internet.

* Las capitales de los vuelos nacionales se definen en un catálogo parametrizable.

* Los supuestos adoptados para resolver ambigüedades del enunciado se listan en el Apéndice D; si cambian, deben revisarse los requisitos asociados.

  6. ## **Evolución previsible del sistema**

Se identifican las siguientes mejoras para analizar e implementar en el futuro:

* Integración con pasarelas de pago y entidades financieras reales.

* Vuelos con escalas y conexiones.

* Nuevas rutas y ciudades, mediante la parametrización del catálogo.

* Aplicaciones móviles nativas.

* Recomendaciones con técnicas de aprendizaje automático y chatbot con comprensión avanzada de lenguaje natural.

* Servicios complementarios (equipaje, mejoras de clase, asistencia especial).

* Reportes de ventas, ocupación y uso del sistema.

* Soporte multilenguaje y multimoneda.

3. # **Requisitos específicos**

Esta sección detalla los requisitos que debe cumplir el SGTA con el nivel de detalle necesario para diseñarlo y probarlo. Cada requisito tiene un identificador único (RF-nn o RNF-nn) para facilitar su seguimiento, trazabilidad y validación. Los requisitos funcionales se describen con la tabla de la plantilla (número, nombre, tipo, fuente y prioridad) seguida de su descripción.

1. ## **Requisitos comunes de los interfaces**

Las entradas del sistema son los datos que los usuarios ingresan mediante la interfaz web (formularios, selecciones e imágenes). Las salidas son pantallas, correos electrónicos (código de reserva, pasabordo y notificaciones) y documentos PDF.

1. ### **Interfaces de usuario**

El SGTA se presenta mediante las siguientes pantallas principales:

| Pantalla | Usuarios | Descripción |
| :---- | :---- | :---- |
| Inicio y navegación principal | Visitante, cliente, administrador, root | Inicio público para visitantes; bienvenida personalizada, vuelos recomendados y accesos de cuenta para clientes; panel administrativo y panel root por rol. |
| Registro e inicio de sesión | Todos | Formularios de registro de clientes y de autenticación, con validación de datos. |
| Búsqueda y resultados | Visitante, cliente | Filtros por cualquier campo del vuelo; resultados con cupos disponibles y promociones. |
| Reserva y compra | Cliente | Viajeros, clase, trayecto e itinerario, reserva persistida, pago y confirmación. |
| Mis compras y reservas | Cliente | Histórico de compras realizadas y canceladas, reservas vigentes y cancelación. |
| Gestión financiera | Cliente | Tarjetas registradas, saldo y movimientos. |
| Check-in | Cliente, viajero tercero | Consulta pública con reserva, documento y OTP, o gestión autenticada del comprador; envío y descarga del pasabordo. |
| Mapa de sillas | Cliente, viajero | Representación gráfica e interactiva de la cabina para confirmar o cambiar la silla. |
| Noticias y mensajería | Cliente, administrador | Noticias, promociones visibles a clientes suscritos y conversación con administración. |
| Paneles de gestión | Administrador, root | Dashboard de administrador y gestión de vuelos/noticias/mensajes; root administra cuentas, seguridad y auditoría. |
| Chatbot | Visitante, cliente | Ventana de conversación accesible desde todas las pantallas. |

Requisitos generales de la interfaz:

* Diseño responsive, utilizable en anchos de pantalla desde 360 px hasta 1920 px.

* Idioma español; fechas en formato dd/mm/aaaa y horas en formato de 24 horas, indicando la hora local del lugar al que se refieren.

* La interfaz se construye con componentes reutilizables, identidad visual propia y diseños adaptados a escritorio y móvil.

* Mensajes de error claros que indiquen qué falló y cómo corregirlo.

  2. ### **Interfaces de hardware**

No aplica (NA). El SGTA no define interfaces directas con componentes de hardware específicos. Los usuarios acceden desde un computador, tablet o smartphone mediante un navegador web, y el servidor se aloja en infraestructura estándar, sin controladores ni dispositivos especiales.

3. ### **Interfaces de software**

El producto se integra con los siguientes servicios de software:

| Producto | Propósito | Definición de la interfaz |
| :---- | :---- | :---- |
| Servicio de correo electrónico (SMTP) | Enviar OTP, confirmaciones, pasabordos y notificaciones. | OTP y notificaciones transaccionales se intentan de inmediato; la outbox conserva fallos confirmados para reintento. |
| PostgreSQL administrado por Supabase | Persistir usuarios, vuelos, reservas, tiquetes y finanzas. | Drizzle ORM, migraciones SQL, restricciones y transacciones. |
| Generador de PDF | Producir pasabordos de viajeros con check-in. | Renderiza el documento bajo demanda a partir del tiquete y un token firmado. |
| Zonas horarias IANA | Convertir horas locales de salida y llegada a instantes comparables. | Conversión mediante la zona asociada a cada ciudad. |
| Almacenamiento de imágenes | Guardar imágenes de destinos y vuelos. | Carga autenticada al almacenamiento configurado. |

4. ### **Interfaces de comunicación**

* **Cliente–servidor:** HTTPS (TLS 1.2 o superior) para todo el tráfico de la aplicación.

* **Correo electrónico:** SMTP con TLS.

* **Chatbot y mensajería:** HTTPS (o WebSocket seguro) para la interacción en tiempo casi real.

* **Formato de intercambio:** JSON entre el navegador y el servidor, si la arquitectura incluye una API.

  2. ## **Requisitos funcionales**

Los requisitos funcionales se organizan por módulo, siguiendo la estructura del enunciado. La información que el sistema debe almacenar se describe en el Apéndice B. Los requisitos marcados como Restricción son reglas de negocio impuestas por el enunciado.

1. ### **Módulo de usuarios**

| Número de requisito | RF-01 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Registro de clientes |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema deberá permitir que un visitante se registre como cliente mediante un formulario con validación de los datos ingresados.

* Datos obligatorios: tipo y número de documento, nombres, apellidos, fecha de nacimiento, ubicación de origen según el documento (país para pasaporte; departamento y municipio para documento nacional), dirección estructurada, género, correo electrónico, usuario y contraseña.

* Dato opcional: imagen de usuario.

* El tipo y número de documento, el correo electrónico y el nombre de usuario deberán ser únicos en el sistema.

* La fecha de nacimiento no podrá ser futura y el correo electrónico deberá tener un formato válido.

* La cuenta permanece inactiva hasta verificar el correo con un OTP de seis dígitos, de un solo uso y con vigencia de 15 minutos.

* Solo podrán registrarse como clientes personas mayores de edad.

| Número de requisito | RF-02 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Inicio y cierre de sesión |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Derivado del enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema deberá autenticar a los usuarios registrados mediante usuario y contraseña (Id y contraseña en el caso del root), permitir el cierre de sesión y habilitar las funciones propias de su rol.

| Número de requisito | RF-03 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Edición del perfil |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Todo usuario registrado podrá editar su perfil en cualquier momento (datos personales, contraseña e imagen), manteniendo la unicidad del DNI, el correo electrónico y el usuario.

| Número de requisito | RF-04 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Usuario root por defecto |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema deberá crear por defecto un único usuario root, identificado solo con un Id y una contraseña. El root podrá editar su contraseña.

* Se recomienda exigir el cambio de la contraseña inicial en el primer acceso.

| Número de requisito | RF-05 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Creación de administradores |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Solo el usuario root podrá crear usuarios administradores; ningún otro rol podrá hacerlo.

| Número de requisito | RF-06 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Registro completo del administrador |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

El usuario administrador podrá completar su registro con los mismos campos que un cliente (incluida la imagen opcional) y editarlos posteriormente.

| Número de requisito | RF-07 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Control de acceso por rol |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema deberá restringir las funciones disponibles según el rol del usuario, validando los permisos en el servidor:

* **Visitante:** búsqueda de vuelos, chatbot y registro.

* **Cliente:** búsqueda, reserva, compra, cancelación, check-in, cambio de silla, histórico, perfil, gestión financiera, noticias y mensajería.

* **Administrador:** módulo de administración de vuelos, noticias, mensajería y perfil.

* **Root:** creación de administradores y gestión de su contraseña.

| Número de requisito | RF-08 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Prohibición de comprar y reservar para root y administrador |  |  |
| **Tipo** | ☐ Requisito | ☒ **Restricción** |  |
| **Fuente del requisito** | Enunciado – Módulo de usuarios |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

En ninguna circunstancia un usuario root o administrador podrá comprar o reservar tiquetes con ese rol.

2. ### **Módulo de administración de vuelos**

| Número de requisito | RF-09 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Registro de vuelos y datos obligatorios |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El administrador, único rol con acceso a este módulo, podrá programar vuelos nacionales e internacionales. Todo vuelo deberá tener los siguientes datos obligatorios:

* Código consecutivo de vuelo, autogenerado por el sistema.

* Fecha y hora local de salida, origen, destino y tarifas; el sistema calcula y almacena la duración estimada según las ciudades seleccionadas.

* Costo del vuelo por persona.

* En vuelos internacionales, fecha y hora de llegada expresadas en la hora local del destino.

* Validaciones: la salida debe ser futura, el origen y el destino deben ser distintos, la ruta debe estar activa y los precios deben ser válidos. La duración no se ingresa manualmente: se calcula con Haversine, 800 km/h y 20 minutos de maniobra.

| Número de requisito | RF-10 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Programación de vuelos nacionales |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El catálogo contiene las 32 capitales departamentales de Colombia. La programación nacional solo admite pares origen-destino que tengan una ruta directa activa en la red aérea.

| Número de requisito | RF-11 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Programación de vuelos internacionales |  |  |
| **Tipo** | ☐ Requisito | ☒ **Restricción** |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Los vuelos internacionales se programan como tramos directos que cumplen una ruta activa. Los extremos colombianos autorizados son Bogotá y Medellín y los destinos se eligen del catálogo internacional; desde otras ciudades se pueden consultar itinerarios de hasta una escala. La opción de sentido REGRESO programa por separado un vuelo desde el exterior hacia Colombia; el sistema no lo vincula a un vuelo de ida.

| Número de requisito | RF-12 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Cálculo de la llegada en hora local del destino |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Para vuelos nacionales e internacionales, el servidor calcula la duración con las coordenadas de origen y destino mediante Haversine, una velocidad promedio de 800 km/h y 20 minutos de maniobra. Calcula la fecha y hora de llegada desde la salida local y expresa la llegada en la zona IANA del destino.

| Número de requisito | RF-13 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Edición de vuelos |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El administrador podrá editar un vuelo solo si está PROGRAMADO y no tiene tiquetes vendidos ni reservas vigentes. El sistema bloqueará tanto la interfaz como la operación del servidor en los demás casos y validará de nuevo la ruta, los horarios y los precios.

| Número de requisito | RF-14 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Cancelación de vuelos |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El administrador podrá cancelar vuelos que aún no se hayan realizado. Al cancelarlo, el sistema deberá cambiar su estado a Cancelado, conservarlo en el histórico y notificar por correo electrónico a los viajeros afectados.

| Número de requisito | RF-15 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Reintegro o reubicación por cancelación de vuelo |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Cuando se cancele un vuelo con tiquetes vendidos, el sistema deberá ofrecer a cada pasajero afectado el reintegro del dinero o su reubicación en un vuelo de otra fecha y hora.

* El reintegro se registra en el módulo de gestión financiera.

* La reubicación se hace en un vuelo con el mismo origen y destino y con cupos disponibles (ver Apéndice D, punto 14).

| Número de requisito | RF-16 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Archivo de vuelos realizados |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

La sincronización cambia a REALIZADO los vuelos PROGRAMADO cuya llegada local ya ocurrió. Se expone mediante /api/cron/archivar-vuelos, protegido por CRON_SECRET, y también se ejecuta al consultar vistas operativas; la periodicidad depende de un planificador externo, no configurado en el repositorio.

| Número de requisito | RF-17 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Publicación del vuelo en noticias y navegación principal |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

Al programar un vuelo, el sistema deberá agregarlo al submódulo de noticias y mostrar en la navegación principal una imagen alusiva al vuelo junto con su información (origen, destino, fecha, hora y costo).

* La imagen la carga el administrador; si no se carga, se usa una imagen por defecto (ver Apéndice D, punto 20).

| Número de requisito | RF-18 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Promociones sobre cupos disponibles |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de administración de vuelos |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

El administrador podrá activar como máximo una promoción por vuelo. La promoción aplica a cupos libres de una clase, tiene tarifa, cantidad de cupos y vencimiento anterior o igual a la salida. Al desactivarla o agotarse, los cupos restantes vuelven a la tarifa base; cada tiquete conserva su valor_pagado.

* Datos de la promoción: valor promocional por persona, número de cupos cubiertos y vigencia.

  3. ### **Módulo de compra y reserva de tiquetes**

| Número de requisito | RF-19 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Reserva de tiquetes |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Un cliente registrado podrá reservar tiquetes. La reserva retiene los cupos hasta por 24 horas sin requerir pago y genera un código para su gestión.

| Número de requisito | RF-20 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Liberación automática de reservas |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Al llegar vence_en, el sistema marca la reserva como expirada y libera los cupos durante la limpieza periódica. El vence_en es el menor entre creación más 24 horas y una hora antes de la salida más próxima.

* Si el vuelo sale en menos de 24 horas, la vigencia se acorta (ver Apéndice D, punto 12).

| Número de requisito | RF-21 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Compra de tiquetes |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El cliente selecciona un vuelo o itinerario, ingresa viajeros y clase, crea una reserva persistida y luego paga esa reserva para convertirla en compra.

| Número de requisito | RF-22 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Flujo persistido de compra y reserva |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema no mantiene entidades carrito ni item_carrito. El botón Comprar inicia el mismo formulario de viajeros y creación de reserva que el botón Reservar. La entidad reserva_compra conserva temporalmente el itinerario, viajeros, clase, sillas, total y vencimiento. Al pagar una reserva vigente, se convierte atómicamente en compra y sus tiquetes pasan a pagados.

* Los cupos se retienen cuando se crea la reserva autenticada. La intención visitante previa no retiene cupos.

| Número de requisito | RF-23 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Datos de los viajeros |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Para cada compra o reserva, el cliente deberá aportar los siguientes datos de cada viajero, todos obligatorios:

* Documento, nombres, apellidos, fecha de nacimiento y género.

* Teléfono y correo electrónico.

* Nombre y teléfono de un contacto.

| Número de requisito | RF-24 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Límite de cinco tiquetes por vuelo |  |  |
| **Tipo** | ☐ Requisito | ☒ **Restricción** |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Un cliente solo podrá tener hasta 5 tiquetes por vuelo considerando sus compras y reservas activas. El cálculo se aplica por cada vuelo del itinerario.

| Número de requisito | RF-25 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Unicidad del viajero por vuelo |  |  |
| **Tipo** | ☐ Requisito | ☒ **Restricción** |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El documento del viajero no se puede repetir entre dos tiquetes del mismo vuelo, incluso si pertenecen a clientes distintos. La validación se realiza en el servidor al reservar o comprar.



| Número de requisito | RF-26 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Restricción para viajeros menores de edad |  |  |
| **Tipo** | ☐ Requisito | ☒ **Restricción** |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

La edad se calcula en la fecha de salida de cada tramo. Si el grupo incluye al menos un menor de 18 años, debe incluir al menos un adulto en el mismo vuelo.

* Se considera menor a quien tiene menos de 18 años en la fecha del vuelo.

| Número de requisito | RF-27 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Selección de clase de servicio |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

La reserva permite escoger primera clase o económica y asigna una silla libre del rango de la clase. El pago posterior conserva la asignación.

| Número de requisito | RF-28 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Tipo de trayecto |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El cliente podrá reservar o comprar un trayecto sencillo o de ida y regreso. Cada tramo puede contener un vuelo directo o una conexión de una escala, y los segmentos deben ser continuos y cumplir la regla de tiempo mínimo y máximo de conexión.

* En el trayecto completo se seleccionan dos vuelos y cada uno cuenta de forma independiente en cupos, límites y sillas.

| Número de requisito | RF-29 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Control de capacidad y cupos |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema deberá controlar la capacidad de cada vuelo (150 pasajeros en nacionales y 250 en internacionales) y evitar la venta o reserva de cupos inexistentes, incluso con usuarios concurrentes.

| Número de requisito | RF-30 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Código de reserva y notificación por correo |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

La compra recibe un código de reserva compartido por sus pasajeros y crea una notificación individual para cada uno. Se intenta enviar inmediatamente después de confirmar la operación; los fallos confirmados quedan en la outbox para reintento.

* Se genera un código por compra, compartido por sus viajeros (ver Apéndice D, punto 9).

| Número de requisito | RF-31 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Cancelación de compras |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El cliente podrá cancelar una compra mientras todos los vuelos estén PROGRAMADO, no haya check-in y falte al menos una hora para cada salida. El sistema cancela tiquetes y acredita el valor pagado a su saldo.

| Número de requisito | RF-32 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Cancelación de reservas |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El cliente podrá cancelar una reserva mientras esté vigente (hasta 24 horas). Al cancelar, el sistema deberá liberar los cupos.

| Número de requisito | RF-33 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Conversión de reserva en compra |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Derivado del enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

El cliente podrá pagar una reserva vigente antes de que expire, convirtiéndola en compra y conservando los cupos y las sillas asignados.

| Número de requisito | RF-34 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Histórico de compras |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de compra y reserva de tiquetes |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

El cliente podrá consultar el histórico de sus compras realizadas o canceladas, con fecha, vuelo, viajeros, valor y estado.

4. ### **Módulo de gestión financiera**

| Número de requisito | RF-35 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Registro de tarjetas |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de gestión financiera |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El cliente podrá registrar y eliminar tarjetas de crédito y débito, con validación de número, franquicia y vencimiento.

* Por seguridad, no se almacena el PAN ni el CVV; se guarda un token HMAC, la franquicia y los últimos cuatro dígitos.

| Número de requisito | RF-36 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Gestión de saldo |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de gestión financiera |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Cada cliente tiene una cuenta financiera en COP. Puede consultar saldo y movimientos y recargar con una tarjeta registrada; las recargas y débitos se guardan con referencia.

| Número de requisito | RF-37 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Pago de compras |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de gestión financiera |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Al pagar una reserva vigente, la operación es transaccional. Se admite saldo o tarjeta registrada; el simulador interno autoriza tarjetas sin contactar un procesador externo. Cada pago aceptado crea un registro pago y un movimiento financiero con una referencia común. El esquema requiere tarjeta_id para persistir método TARJETA.

* El pago es interno o simulado (ver Apéndice D, punto 16).

| Número de requisito | RF-38 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Reintegros |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de gestión financiera |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Al cancelar una compra elegible, el sistema cancela sus tiquetes y acredita a la cuenta financiera del cliente el valor pagado, registrando el movimiento.

* El reintegro se acredita al saldo del cliente (ver Apéndice D, punto 13).

  5. ### **Módulo de check-in**

| Número de requisito | RF-39 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Check-in público para pasajero tercero |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de check-in y cambio de silla |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Un pasajero tercero puede iniciar el check-in sin cuenta ingresando conjuntamente el código de reserva y su documento. Si el documento coincide con el perfil del comprador titular, debe iniciar sesión; en caso contrario, acredita su identidad con un OTP enviado al correo registrado del pasajero.

* El check-in solo aplica a tiquetes de compras pagadas, activos y asociados a vuelos en estado PROGRAMADO; no aplica a reservas, vuelos cancelados ni vuelos realizados.

* La ventana predeterminada abre 24 horas antes y cierra 60 minutos antes; ambos valores se consultan como parámetros del sistema.

* El OTP contiene seis dígitos, vence a los 15 minutos y se valida en el servidor.

* El comprador titular continúa el check-in después de autenticarse. El check-in no revela si existe una compra cuando los datos no coinciden.

| Número de requisito | RF-40 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Check-in autenticado del comprador |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de check-in y cambio de silla |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

El cliente autenticado puede consultar y gestionar los tiquetes asociados a sus compras, filtrarlos por código de reserva o documento y confirmar el check-in ingresando el código de reserva correspondiente. Cada pasajero recibe la notificación de su propio pasabordo.

| Número de requisito | RF-41 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Pasabordo en PDF |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de check-in y cambio de silla |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Una vez confirmado el check-in, el sistema genera dinámicamente el pasabordo PDF y lo envía como adjunto individual al correo del pasajero, junto con un enlace firmado de descarga. El envío se intenta inmediatamente; si falla, queda en la outbox persistida para respaldo.

* El PDF incluye viajero, vuelo, fecha y hora, origen y destino, clase, silla y código de reserva; el archivo no se conserva como blob en la tabla.

  6. ### **Módulo de cambio o confirmación de silla**

| Número de requisito | RF-42 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Distribución de sillas y asignación inicial |  |  |
| **Tipo** | ☐ Requisito | ☒ **Restricción** |  |
| **Fuente del requisito** | Enunciado – Módulo de check-in y cambio de silla |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema maneja la distribución inicial de sillas y asigna de forma aleatoria una silla libre de la clase elegida al crear la reserva:

* Vuelos nacionales (150 pasajeros): sillas 1 a 25 de primera clase y 26 a 150 de clase económica.

* Vuelos internacionales (250 pasajeros): sillas 1 a 50 de primera clase y 51 a 250 de clase económica.

| Número de requisito | RF-43 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Cambio o confirmación gráfica de silla |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de check-in y cambio de silla |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El cliente podrá confirmar la silla asignada o cambiarla una vez mediante el mapa gráfico de sillas en Mis vuelos. La elección debe ser libre y de la misma clase.

* El cambio se limita a sillas libres de la misma clase comprada (ver Apéndice D, punto 15).

| Número de requisito | RF-44 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Límite de un cambio y bloqueo tras el check-in |  |  |
| **Tipo** | ☐ Requisito | ☒ **Restricción** |  |
| **Fuente del requisito** | Enunciado – Módulo de check-in y cambio de silla |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

La silla solo podrá cambiarse una vez por tiquete y, después de realizar el check-in, no se permitirán cambios de silla.

* Confirmar la silla asignada no cuenta como cambio.

  7. ### **Módulo de noticias y mensajería**

| Número de requisito | RF-45 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Suscripción al sistema de noticias |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de noticias |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

Los clientes registrados podrán suscribirse al sistema de noticias y cancelar su suscripción. La suscripción activa habilita el catálogo de promociones.

| Número de requisito | RF-46 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Consulta de promociones vigentes |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de noticias |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

El catálogo de promociones se muestra a clientes autenticados con suscripción activa y excluye promociones vencidas, inactivas o sin cupos.

| Número de requisito | RF-47 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Mensajería con administradores |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de noticias |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

Los usuarios registrados podrán intercambiar mensajes con los administradores, quienes podrán consultar y responder las conversaciones, que quedarán almacenadas.

8. ### **Módulo de búsqueda**

| Número de requisito | RF-48 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Búsqueda por cualquier criterio |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de búsqueda |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Visitantes y clientes podrán filtrar vuelos por código, origen, destino, fecha de salida, intervalo horario, precio mínimo y máximo y tipo de vuelo. La duración y la llegada se muestran en los resultados y no forman parte de los filtros.

* La vista inicial lista vuelos futuros PROGRAMADO con cupos. Las ciudades válidas se filtran según la categoría nacional o internacional.

| Número de requisito | RF-49 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Presentación de resultados |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de búsqueda |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

Los resultados muestran los datos de vuelo, itinerario, cupos por clase y promociones vigentes. Para reservar o comprar, el visitante debe iniciar sesión o registrarse.

9. ### **Módulo de recomendación**

| Número de requisito | RF-50 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Recomendación de vuelos |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de recomendación |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

El sistema aplica una regla determinista a las búsquedas recientes y los tiquetes comprados del cliente. Considera hasta 100 búsquedas y 100 tiquetes; pondera una compra como dos ocurrencias, selecciona hasta cuatro rutas frecuentes y presenta hasta ocho vuelos futuros con cupos. Sin historial muestra vuelos disponibles; si hay historial pero no hay vuelos en esas rutas, no sustituye la recomendación por resultados genéricos.

  10. ### **Módulo de chatbot**

| Número de requisito | RF-51 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Asistente de apoyo a la búsqueda y las operaciones |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Enunciado – Módulo de chatbot |  |  |
| **Prioridad del requisito** | ☐ Alta/Esencial | ☒ **Media/Deseado** | ☐ Baja/Opcional |

La interfaz ofrece un asistente local basado en palabras clave y respuestas predeterminadas para orientar sobre búsqueda y operaciones del cliente.

* Responde preguntas frecuentes sobre vuelos, reservas, compras, check-in y cancelaciones.

* Guía al usuario en los pasos de búsqueda y compra.

* No muestra datos personales de otros usuarios ni ejecuta compras en nombre de visitantes sin registro.

| Número de requisito | RF-52 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Búsqueda de itinerarios con una escala |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Reglas de la red aérea del sistema |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

La búsqueda puede combinar como máximo dos vuelos, siempre que el primer destino sea el origen del segundo. La espera debe estar entre los parámetros TIEMPO_MINIMO_ESCALA_MINUTOS y TIEMPO_MAXIMO_ESCALA_MINUTOS (60 y 360 minutos por defecto).

| Número de requisito | RF-53 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Verificación de registro y recuperación de acceso |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Módulo de identidad y seguridad |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El registro verifica el correo mediante un OTP de seis dígitos y 15 minutos antes de activar la cuenta. La recuperación valida el correo y la fecha de nacimiento del perfil, luego envía un desafío temporal; los códigos vencidos o consumidos no se pueden reutilizar.

| Número de requisito | RF-54 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Reanudación de intención de reserva |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Flujo de visitantes y sesión |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El sistema conserva temporalmente la selección e información del visitante mediante una sesión firmada. Después de autenticar o verificar el registro vincula la sesión al cliente y permite continuar; la reserva que retiene cupos se crea después de iniciar sesión.

| Número de requisito | RF-55 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Panel y configuración administrativa |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Módulos de administración |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

El administrador autenticado dispone de un dashboard con resúmenes y accesos a vuelos, noticias y mensajes, y puede actualizar las imágenes asociadas a destinos. Root crea y activa o desactiva cuentas administrativas, cambia su contraseña y consulta la auditoría de acciones administrativas.

| Número de requisito | RF-56 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Control de solapamiento de vuelos por viajero |  |  |
| **Tipo** | ☒ **Restricción** | ☐ Requisito |  |
| **Fuente del requisito** | Reglas de integridad de viajeros |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Al reservar o comprar, el sistema impide que un documento con tiquete ACTIVO tenga otro tiquete en un vuelo distinto cuyo intervalo [salida, llegada] se solape. La comparación convierte la hora local de cada ciudad a un instante y se ejecuta en el servidor durante la operación.

| Número de requisito | RF-57 |  |  |
| :---- | :---- | :---- | :---- |
| **Nombre de requisito** | Inicio personalizado del cliente |  |  |
| **Tipo** | ☒ **Requisito** | ☐ Restricción |  |
| **Fuente del requisito** | Navegación de cliente |  |  |
| **Prioridad del requisito** | ☒ **Alta/Esencial** | ☐ Media/Deseado | ☐ Baja/Opcional |

Cuando un cliente autenticado visita la raíz, el sistema presenta una bienvenida con su nombre, imagen de fondo, vuelos recomendados, accesos a búsqueda, vuelos, reservas, finanzas, noticias y soporte. La vista pública de visitante permanece diferenciada.

3. ## **Requisitos no funcionales**

Los requisitos no funcionales se expresan, siempre que es posible, con criterios medibles. Se identifican como RNF-nn y se agrupan por atributo de calidad. Las cifras de rendimiento, concurrencia, disponibilidad, respaldo y cobertura especifican objetivos de aceptación; deben verificarse mediante medición del entorno, no solo por inspección del código.

1. ### **Requisitos de rendimiento**

*Los umbrales de rendimiento siguientes son objetivos propuestos, no resultados medidos ni garantías del sistema. Su cumplimiento depende de pruebas de carga y del entorno de despliegue.*

| Número | Requisito | Prioridad |
| :---- | :---- | :---- |
| RNF-01 | **Tiempo de respuesta de la búsqueda** El 95 % de las búsquedas de vuelos deberá responder en menos de 3 segundos, con un catálogo de hasta 10 000 vuelos. | Alta |
| RNF-02 | **Tiempo de respuesta de reserva y compra** El 95 % de las operaciones de reserva y compra deberá completarse en menos de 5 segundos, sin contar el tiempo de interacción del usuario. | Alta |
| RNF-03 | **Concurrencia** El sistema deberá soportar al menos 500 usuarios conectados simultáneamente, sin que los tiempos anteriores aumenten más de un 20 %. | Media |
| RNF-04 | **Carga del mapa de sillas** El mapa de sillas deberá cargarse en menos de 2 segundos y reflejar la ocupación actualizada del vuelo. | Media |
| RNF-05 | **Envío transaccional de correos** La aplicación intenta enviar inmediatamente las confirmaciones de compra y los pasabordos después de confirmar la operación; los fallos confirmados se conservan en notificacion_correo para un nuevo intento cuando se invoque el endpoint protegido de limpieza. El tiempo del respaldo depende de la frecuencia configurada por el planificador externo y de la disponibilidad SMTP. | Media |
| RNF-06 | **Liberación de reservas** Las reservas se liberan al procesar su vencimiento. La búsqueda y las operaciones de reserva/pago ejecutan esa limpieza; el endpoint protegido /api/cron/limpieza-operaciones permite al planificador externo procesar vencimientos sin tráfico de usuario. No hay una frecuencia del planificador definida en el repositorio. | Alta |

2. ### **Seguridad**

| Número | Requisito | Prioridad |
| :---- | :---- | :---- |
| RNF-07 | **Contraseñas** Las contraseñas deberán almacenarse con un algoritmo de hash adaptativo con sal (por ejemplo, bcrypt o Argon2), nunca en texto plano, y tener al menos 8 caracteres con letras y números. | Alta |
| RNF-08 | **Comunicaciones cifradas** El despliegue público debe servirse mediante HTTPS (TLS 1.2 o superior); TLS depende del proveedor y de la configuración del entorno. El desarrollo local puede utilizar HTTP. | Alta |
| RNF-09 | **Control de acceso** Los permisos por rol deberán verificarse en el servidor en cada solicitud, y no solo ocultarse en la interfaz. Las funciones de administración de vuelos solo estarán disponibles en módulos accesibles al rol administrador. | Alta |
| RNF-10 | **Datos de tarjetas** No se almacenan PAN ni CVV; se conserva token HMAC, franquicia y últimos cuatro dígitos. Solo se muestra la numeración parcial. | Alta |
| RNF-11 | **Protección contra ataques** El sistema deberá protegerse contra las vulnerabilidades web más comunes (inyección SQL, XSS y CSRF) mediante consultas parametrizadas y validación y codificación de las entradas. | Alta |
| RNF-12 | **Control de sesiones** La sesión deberá expirar tras 30 minutos de inactividad y la cuenta deberá bloquearse temporalmente tras 5 intentos fallidos de acceso. | Media |
| RNF-13 | **Registro de actividad y auditoría** Las acciones instrumentadas registran actor, fecha, tipo y detalle en las tablas de actividad o auditoría. La aplicación no define una política de retención; la conservación y las copias de seguridad dependen del proveedor de PostgreSQL elegido para el despliegue. | Alta |
| RNF-14 | **Integridad de la información crítica** Las operaciones de compra, pago, reintegro y asignación de sillas deberán ser transaccionales (todo o nada) y verificar la consistencia de saldos y cupos. | Alta |

   3. ### **Fiabilidad**

| Número | Requisito | Prioridad |
| :---- | :---- | :---- |
| RNF-15 | **Estabilidad operativa** El repositorio no instrumenta ni garantiza un tiempo medio entre fallos; la disponibilidad y recuperación dependen del hosting, PostgreSQL y SMTP configurados. | Media |
| RNF-16 | **Persistencia ante fallos** Las operaciones críticas usan transacciones de PostgreSQL para conservar la consistencia. La frecuencia de copias de seguridad, el RPO y el RTO corresponden al servicio PostgreSQL del despliegue; la aplicación no configura ni garantiza esos valores. | Alta |
| RNF-17 | **Manejo de situaciones anormales** Ante errores de negocio o fallos confirmados de correo, el sistema informa el resultado y conserva la consistencia transaccional; los correos con fallo confirmado pueden reintentarse desde la outbox. Si el servidor SMTP acepta el mensaje pero la respuesta se pierde, el resultado queda como incierto y no se reintenta automáticamente para evitar duplicados. | Media |

      4. ### **Disponibilidad**

| Número | Requisito | Prioridad |
| :---- | :---- | :---- |
| RNF-18 | **Disponibilidad del servicio** La disponibilidad depende del hosting, PostgreSQL, SMTP y almacenamiento configurados. Debe observarse con métricas del entorno desplegado; la aplicación no establece un SLA mensual propio. | Alta |
| RNF-19 | **Mantenimiento del despliegue** Las ventanas de mantenimiento, interrupciones y avisos a usuarios se administran desde el proveedor y el equipo que opera el despliegue; la aplicación no contiene un calendario de mantenimiento. | Media |

      5. ### **Mantenibilidad**

El mantenimiento correctivo y evolutivo del código estará a cargo del equipo de desarrollo; la actualización de contenidos (noticias, promociones y catálogos) estará a cargo de los administradores. Las tareas técnicas se programarán en horas de baja demanda.

| Número | Requisito | Prioridad |
| :---- | :---- | :---- |
| RNF-20 | **Arquitectura modular** El sistema se construirá con una arquitectura modular, con un módulo por cada módulo funcional del enunciado, bajo acoplamiento, alta cohesión e interfaces explícitas entre módulos. | Alta |
| RNF-21 | **Código limpio** El código deberá seguir principios de código limpio: nombres significativos, funciones pequeñas con una única responsabilidad, sin duplicación (DRY), sin valores “mágicos” y con un estilo uniforme verificado por una herramienta de análisis estático. | Alta |
| RNF-22 | **Parámetros de operación** La ventana de check-in, la duración máxima de reservas, los límites de intentos y otros valores numéricos disponibles en parametro_sistema pueden ajustarse sin cambiar el código. La red de rutas, el esquema y las capacidades de cada vuelo se administran en sus catálogos y registros. | Alta |
| RNF-23 | **Pruebas automatizadas** El proyecto incluye una suite de regresión en tests/iteraciones-2-3.test.ts, ejecutable con el script test. No se configura ni publica un umbral o informe de cobertura. | Media |
| RNF-24 | **Documentación técnica** El proyecto deberá documentar su arquitectura, instalación y operación para facilitar su mantenimiento. | Media |

6. ### **Portabilidad**

| Número | Requisito | Prioridad |
| :---- | :---- | :---- |
| RNF-25 | **Diseño responsive** La interfaz deberá adaptarse a pantallas de 360 px a 1920 px de ancho, sin pérdida de funcionalidad. | Alta |
| RNF-26 | **Compatibilidad de navegadores** El sistema deberá funcionar en las dos últimas versiones de Chrome, Edge, Firefox y Safari. | Alta |
| RNF-27 | **Portabilidad de plataforma** La aplicación se implementa en Next.js y actualmente integra servicios PostgreSQL/Supabase, SMTP y tareas cron del despliegue. Una migración a otro proveedor requiere configurar esos servicios y variables de entorno. | Media |
| RNF-28 | **Persistencia relacional** El acceso a datos se implementa con Drizzle ORM sobre PostgreSQL; las migraciones y restricciones SQL forman parte del despliegue de la base de datos. | Baja |

   4. ## **Otros requisitos**

Requisitos culturales, legales y de otra índole que no encajan en las secciones anteriores:

| Número | Requisito | Prioridad |
| :---- | :---- | :---- |
| RNF-29 | **Idioma y formatos** La interfaz y los mensajes estarán en español; las fechas se mostrarán como dd/mm/aaaa y las horas en formato de 24 horas, con indicación de la hora local de cada ciudad. | Media |
| RNF-30 | **Accesibilidad** La interfaz deberá aspirar al nivel AA de las pautas WCAG 2.1 (contraste, navegación por teclado y textos alternativos). | Baja |
| RNF-31 | **Protección de datos personales** El formulario de registro solicita la aceptación del tratamiento de datos. La política de privacidad, el tratamiento de solicitudes y el cumplimiento legal deben mantenerse también en los procedimientos operativos de la aerolínea. | Alta |
| RNF-32 | **Información de pagos** La autorización de tarjetas es simulada y no se conecta con una red bancaria. La aplicación no persiste PAN ni CVV; la tarjeta se representa con un token HMAC, franquicia y últimos cuatro dígitos. | Media |
| RNF-33 | **Moneda y valores** Los costos se expresarán en una moneda única parametrizable, con formato de miles y decimales consistente COP. | Media |
| RNF-34 | **Condiciones del servicio** El sistema deberá mostrar los términos y condiciones de compra, cancelación y reintegro antes de confirmar una compra. | Media |

4. # **Apéndices**

Información relevante para la SRS que no forma parte de los requisitos propiamente dichos.

## **Apéndice A. Parámetros del sistema**

Valores y reglas observados en la operación:

| Parámetro | Valor | Origen |
| :---- | :---- | :---- |
| Capacidad inicial de un vuelo nacional | 150 pasajeros: 25 de primera clase y 125 de económica | Inicialización del vuelo |
| Capacidad inicial de un vuelo internacional | 250 pasajeros: 50 de primera clase y 200 de económica | Inicialización del vuelo |
| Vigencia máxima de una reserva | 24 horas | Enunciado |
| Máximo de tiquetes por cliente y vuelo | 5 | Enunciado |
| Plazo para cancelar una compra | Hasta 1 hora antes de la salida del vuelo | Enunciado |
| Cambios de silla por tiquete | 1 (y ninguno después del check-in) | Enunciado |
| Extremos colombianos para rutas internacionales directas | Bogotá y Medellín | Red de rutas activas |
| Destinos internacionales | Ciudades activas marcadas como destino internacional | Catálogo de ciudades |
| Segmentos máximos por itinerario | 2 vuelos (una escala); conexión mínima 60 y máxima 360 minutos por defecto | Red aérea y parámetros de sistema |
| Clases de servicio | Primera clase y económica | Enunciado |
| Tipos de usuario | Root, administrador, cliente y visitante | Enunciado |
| Mayoría de edad | 18 años | Supuesto |
| Vencimiento de reserva | Mínimo entre 24 horas desde la creación y 1 hora antes de la salida más próxima | Operación de reservas |

## **Apéndice B. Información a almacenar**

El esquema PostgreSQL se organiza en las siguientes entidades y columnas principales:

| Grupo | Entidades y datos persistidos |
| :---- | :---- |
| Identidad y sesión | user (id, name, email, emailVerified, image, username, displayUsername, role, mustChangePassword, active, createdAt, updatedAt); session (id, expiresAt, token, createdAt, updatedAt, ipAddress, userAgent, userId); account (id, accountId, providerId, userId, accessToken, refreshToken, idToken, expiry fields, scope, password, timestamps); verification (id, identifier, value, expiresAt, timestamps); perfil (user_id, tipo_documento, numero_documento, país y ubicación de origen, nombres, apellidos, fecha_nacimiento, dirección estructurada, género, consentimiento, registro_completo). |
| Finanzas | cuenta_financiera (id, user_id, saldo, created_at); tarjeta (id, user_id, tipo, titular, ultimos_cuatro, franquicia, token_cifrado, mes_vencimiento, anio_vencimiento, timestamps); pago (id, user_id, tarjeta_id nullable, metodo, valor, referencia, estado, created_at); movimiento_financiero (id, cuenta_financiera_id, tipo, valor, referencia, created_at). |
| Seguridad y operación | intento_login (identificador, intentos, bloqueado_hasta, updated_at); registro_actividad (id, user_id, accion, detalle, created_at); auditoria_admin (id, datos del administrador, acción, módulo, entidad, registro, valores anteriores/nuevos, IP y fecha); parametro_sistema (clave, valor, descripción); notificacion_correo (id, destinatario, asunto, cuerpo, estado, intentos, created_at). |
| Noticias y comunicación | suscripcion_noticias (user_id, activa, suscrito_en, cancelado_en); mensaje (id, cliente_id, remitente_id, destinatario_id, texto, leido, created_at); noticia (id, titulo, contenido, tipo, vuelo_id, promocion_id, activa, created_at). |
| Geografía y vuelos | ciudad (id, nombre, país, zona_horaria_iana, indicadores de capital y origen/destino internacional, categoría de conectividad, imagen_url, created_at); aeropuerto (id, ciudad_id, código, nombre, zona_horaria_iana, principal, activo, created_at); ruta_aerea (id, origen_id, destino_id, tipo, frecuencia_diaria_minima, activa, created_at); vuelo (id, ruta_id nullable, codigo_vuelo, origen_id, destino_id, salida, llegada, tiempo_vuelo_minutos, tarifas por persona y por clase, capacidades por clase, tipo_vuelo, estado, imagen_url, fecha_archivo, created_at). |
| Búsqueda y sesión visitante | sesion_visitante (id, token, user_id nullable, expires_at, created_at); busqueda_registrada (id, sesion_visitante_id, user_id nullable, origen_id, destino_id, fecha_salida, costo_minimo, costo_maximo, tipo_vuelo, created_at). |
| Reservas e itinerarios | pasajero (id, documento, nombres, apellidos, fecha_nacimiento, género, teléfono, correo, nombre y teléfono de contacto, user_id nullable, created_at); reserva_compra (id, codigo_reserva, cliente_id, tipo, tipo_trayecto, estado, vence_en, convertida_en, valor_total, pago_id nullable, reemplaza_reserva_id nullable, created_at); itinerario (id, reserva_compra_id, tramo, origen_id, destino_id, created_at); itinerario_segmento (id, itinerario_id, vuelo_id, secuencia, created_at); tiquete (id, reserva_compra_id, pasajero_id, vuelo_id, tramo, clase, numero_silla, silla_confirmada, cambios_silla, estado, checkin_en, pdf_pasabordo, valor_pagado, promocion_id nullable, tiquete_origen_id nullable, created_at). |
| Promociones | promocion (id, vuelo_id, valor_promocional, cupos_cubiertos, cupos_disponibles, fecha_expiracion, activa, created_at). |

No existen tablas carrito ni item_carrito. Las credenciales externas de Better Auth se guardan en account; los datos de tarjeta se reducen a token HMAC, franquicia y últimos cuatro dígitos. Las fechas y horas de salida y llegada se conservan en hora local junto con la zona IANA de las ciudades para convertirlas al comparar instantes.

## **Apéndice C. Matriz resumen de requisitos**

Relación de los 91 requisitos de esta especificación, para su seguimiento y trazabilidad:

| Número | Requisito | Módulo o atributo | Prioridad |
| :---- | :---- | :---- | :---- |
| RF-01 | Registro de clientes | Módulo de usuarios | Alta |
| RF-02 | Inicio y cierre de sesión | Módulo de usuarios | Alta |
| RF-03 | Edición del perfil | Módulo de usuarios | Alta |
| RF-04 | Usuario root por defecto | Módulo de usuarios | Alta |
| RF-05 | Creación de administradores | Módulo de usuarios | Alta |
| RF-06 | Registro completo del administrador | Módulo de usuarios | Media |
| RF-07 | Control de acceso por rol | Módulo de usuarios | Alta |
| RF-08 | Prohibición de comprar y reservar para root y administrador | Módulo de usuarios | Alta |
| RF-09 | Registro de vuelos y datos obligatorios | Módulo de administración de vuelos | Alta |
| RF-10 | Programación de vuelos nacionales | Módulo de administración de vuelos | Alta |
| RF-11 | Programación de vuelos internacionales según rutas directas habilitadas | Módulo de administración de vuelos | Alta |
| RF-12 | Cálculo de la llegada en hora local del destino | Módulo de administración de vuelos | Alta |
| RF-13 | Edición de vuelos | Módulo de administración de vuelos | Alta |
| RF-14 | Cancelación de vuelos | Módulo de administración de vuelos | Alta |
| RF-15 | Reintegro o reubicación por cancelación de vuelo | Módulo de administración de vuelos | Alta |
| RF-16 | Archivo de vuelos realizados | Módulo de administración de vuelos | Alta |
| RF-17 | Publicación del vuelo en noticias y navegación principal | Módulo de administración de vuelos | Media |
| RF-18 | Promociones sobre cupos disponibles | Módulo de administración de vuelos | Media |
| RF-19 | Reserva de tiquetes | Módulo de compra y reserva de tiquetes | Alta |
| RF-20 | Liberación automática de reservas | Módulo de compra y reserva de tiquetes | Alta |
| RF-21 | Compra de tiquetes | Módulo de compra y reserva de tiquetes | Alta |
| RF-22 | Flujo de compra mediante reserva persistida | Módulo de compra y reserva de tiquetes | Alta |
| RF-23 | Datos de los viajeros | Módulo de compra y reserva de tiquetes | Alta |
| RF-24 | Límite de cinco tiquetes por vuelo | Módulo de compra y reserva de tiquetes | Alta |
| RF-25 | Unicidad de viajeros y prevención de solapamientos | Módulo de compra y reserva de tiquetes | Alta |
| RF-26 | Restricción para viajeros menores de edad | Módulo de compra y reserva de tiquetes | Alta |
| RF-27 | Selección de clase de servicio | Módulo de compra y reserva de tiquetes | Alta |
| RF-28 | Tipo de trayecto | Módulo de compra y reserva de tiquetes | Alta |
| RF-29 | Control de capacidad y cupos | Módulo de compra y reserva de tiquetes | Alta |
| RF-30 | Código de reserva y notificación por correo | Módulo de compra y reserva de tiquetes | Alta |
| RF-31 | Cancelación de compras | Módulo de compra y reserva de tiquetes | Alta |
| RF-32 | Cancelación de reservas | Módulo de compra y reserva de tiquetes | Alta |
| RF-33 | Conversión de reserva en compra | Módulo de compra y reserva de tiquetes | Media |
| RF-34 | Histórico de compras | Módulo de compra y reserva de tiquetes | Media |
| RF-35 | Registro de tarjetas | Módulo de gestión financiera | Alta |
| RF-36 | Gestión de saldo | Módulo de gestión financiera | Alta |
| RF-37 | Pago de compras | Módulo de gestión financiera | Alta |
| RF-38 | Reintegros | Módulo de gestión financiera | Alta |
| RF-39 | Check-in público para pasajero tercero | Módulo de check-in | Alta |
| RF-40 | Check-in autenticado del comprador | Módulo de check-in | Media |
| RF-41 | Pasabordo en PDF | Módulo de check-in | Alta |
| RF-42 | Distribución de sillas y asignación inicial | Módulo de cambio o confirmación de silla | Alta |
| RF-43 | Cambio o confirmación gráfica de silla | Módulo de cambio o confirmación de silla | Alta |
| RF-44 | Límite de un cambio y bloqueo tras el check-in | Módulo de cambio o confirmación de silla | Alta |
| RF-45 | Suscripción al sistema de noticias | Módulo de noticias y mensajería | Media |
| RF-46 | Consulta de promociones vigentes | Módulo de noticias y mensajería | Media |
| RF-47 | Mensajería con administradores | Módulo de noticias y mensajería | Media |
| RF-48 | Búsqueda por cualquier criterio | Módulo de búsqueda | Alta |
| RF-49 | Presentación de resultados | Módulo de búsqueda | Media |
| RF-50 | Recomendación de vuelos | Módulo de recomendación | Media |
| RF-51 | Chatbot de apoyo a la búsqueda y la compra | Módulo de chatbot | Media |
| RF-52 | Búsqueda de itinerarios con una escala | Búsqueda y rutas aéreas | Alta |
| RF-53 | Verificación de registro y recuperación de acceso | Módulo de usuarios | Alta |
| RF-54 | Reanudación de intención de reserva | Sesión visitante y reservas | Alta |
| RF-55 | Panel y configuración administrativa | Administración | Alta |
| RF-56 | Control de solapamiento de vuelos por viajero | Compra y reserva | Alta |
| RF-57 | Inicio personalizado del cliente | Navegación de cliente | Alta |
| RNF-01 | Tiempo de respuesta de la búsqueda | Requisitos de rendimiento | Alta |
| RNF-02 | Tiempo de respuesta de reserva y compra | Requisitos de rendimiento | Alta |
| RNF-03 | Concurrencia | Requisitos de rendimiento | Media |
| RNF-04 | Carga del mapa de sillas | Requisitos de rendimiento | Media |
| RNF-05 | Envío de correos | Requisitos de rendimiento | Media |
| RNF-06 | Liberación de reservas | Requisitos de rendimiento | Alta |
| RNF-07 | Contraseñas | Seguridad | Alta |
| RNF-08 | Comunicaciones cifradas | Seguridad | Alta |
| RNF-09 | Control de acceso | Seguridad | Alta |
| RNF-10 | Datos de tarjetas | Seguridad | Alta |
| RNF-11 | Protección contra ataques | Seguridad | Alta |
| RNF-12 | Control de sesiones | Seguridad | Media |
| RNF-13 | Registro de actividad (logs) | Seguridad | Alta |
| RNF-14 | Integridad de la información crítica | Seguridad | Alta |
| RNF-15 | Tiempo medio entre fallos | Fiabilidad | Media |
| RNF-16 | Persistencia ante fallos | Fiabilidad | Alta |
| RNF-17 | Manejo de situaciones anormales | Fiabilidad | Media |
| RNF-18 | Disponibilidad del servicio | Disponibilidad | Alta |
| RNF-19 | Mantenimiento programado | Disponibilidad | Media |
| RNF-20 | Arquitectura modular | Mantenibilidad | Alta |
| RNF-21 | Código limpio | Mantenibilidad | Alta |
| RNF-22 | Parámetros configurables | Mantenibilidad | Alta |
| RNF-23 | Pruebas automatizadas | Mantenibilidad | Media |
| RNF-24 | Documentación técnica | Mantenibilidad | Media |
| RNF-25 | Diseño responsive | Portabilidad | Alta |
| RNF-26 | Compatibilidad de navegadores | Portabilidad | Alta |
| RNF-27 | Portabilidad de plataforma y servicios externos | Portabilidad | Media |
| RNF-28 | Persistencia relacional en PostgreSQL | Persistencia | Baja |
| RNF-29 | Idioma y formatos | Otros requisitos | Media |
| RNF-30 | Accesibilidad | Otros requisitos | Baja |
| RNF-31 | Protección de datos personales | Otros requisitos | Alta |
| RNF-32 | Información de pagos | Otros requisitos | Media |
| RNF-33 | Moneda y valores | Otros requisitos | Media |
| RNF-34 | Condiciones del servicio | Otros requisitos | Media |

## **Apéndice E. Componentes de aplicación y acceso**

La aplicación utiliza Next.js App Router con componentes React y acciones de servidor. Las reglas transaccionales se concentran en funciones TypeScript bajo app/actions y lib; la persistencia usa Drizzle ORM sobre PostgreSQL/Supabase, la identidad se integra mediante Better Auth, y el envío de correo mediante SMTP inmediato y una outbox persistida de respaldo. Las imágenes se cargan a almacenamiento Supabase.

| Área | Rutas principales |
| :---- | :---- |
| Acceso y perfil | /iniciar-sesion, /registro, /recuperar-contrasena, /perfil, /configuracion/preferencias |
| Cliente y vuelos | /, /vuelos, /vuelos/[vueloId], /itinerarios/[segmentos], /recomendados |
| Reserva y pago | /reservar/[vueloId], /reservar/confirmacion, /comprar/[vueloId] (redirige al flujo compartido), /pasarela-pago, /pasarela-pago/confirmacion, /mis-reservas, /mis-vuelos |
| Servicios al viajero | /check-in, /noticias, /noticias/promociones, /mensajes |
| Gestión financiera | /gestion-financiera (pestañas), /gestion-financiera/saldo y /gestion-financiera/tarjetas |
| Administración | /admin/dashboard, /admin/vuelos (incluye la vista ?vista=realizados), /admin/vuelos/[id], /admin/vuelos/[id]/editar, /admin/vuelos/[id]/promocion, /admin/configuracion/destinos, /admin/noticias, /admin/mensajes |
| Root | /root, /root/administradores, /root/gestion-usuarios, /root/auditoria, /root/seguridad, /root/cambiar-contrasena |

La raíz muestra la experiencia de visitante o el inicio personalizado al cliente autenticado. El administrador tiene un dashboard propio; las rutas de administración y root validan permisos en servidor.

## **Apéndice D. Reglas de operación y decisiones del dominio**

| N.º | Tema | Regla |
| :---- | :---- | :---- |
| 1 | Red nacional | La red contiene las capitales departamentales de Colombia, pero solo se ofrecen las aristas directas activas de ruta_aerea; no todo par de ciudades tiene vuelo directo. |
| 2 | Red internacional | Las rutas directas entre Colombia y el exterior usan Bogotá o Medellín. Desde otras ciudades se construye como máximo una escala. |
| 3 | Itinerarios | Un itinerario contiene uno o dos vuelos. Los segmentos deben compartir ciudad de conexión y cumplir el tiempo mínimo y máximo configurado. |
| 4 | Hora local | Los vuelos guardan la salida y llegada en hora local de sus extremos. La zona IANA permite convertirlas a instantes comparables, incluidos cambios horarios. |
| 5 | Clases y tarifas | Cada vuelo contiene tarifas económicas y de primera clase. La tarifa de primera clase es al menos la económica; inicialmente se propone como 1,5 veces la económica hasta cambio manual. |
| 6 | Capacidad inicial | Un vuelo nacional inicia con 25 sillas de primera y 125 económicas; uno internacional, con 50 de primera y 200 económicas. La capacidad efectiva se guarda en el vuelo. |
| 7 | Reservas | Los cupos se retienen al crear una reserva autenticada. Vence en el menor plazo entre 24 horas desde la creación y una hora antes de la salida más próxima del itinerario. |
| 8 | Máximo de tiquetes | El cliente puede tener hasta cinco tiquetes por vuelo sumando compras y reservas activas. |
| 9 | Viajero único y solapamientos | El documento no se repite en el mismo vuelo; además, no se permite que el viajero tenga otro tiquete ACTIVO para un vuelo distinto con intervalos traslapados. |
| 10 | Edad | La edad se evalúa para la fecha de cada vuelo. Si viaja un menor, el grupo de ese vuelo incluye al menos un adulto. |
| 11 | Compra | La interfaz de Comprar y Reservar comparte el formulario. La operación crea una reserva y la posterior aceptación del pago convierte la entidad en compra. |
| 12 | Cancelación de compra | Se permite si todos los tramos aún están PROGRAMADO, no se ha hecho check-in y falta al menos una hora para cada salida. El reintegro se acredita al saldo interno. |
| 13 | Pago | La autorización de tarjeta es simulada localmente. Se registra el pago y, cuando hay cuenta financiera, su movimiento con referencia idéntica; el saldo solo se debita si se eligió saldo. |
| 14 | Tarjetas | Se almacena un token HMAC, franquicia y últimos cuatro dígitos. No se persisten PAN ni CVV. |
| 15 | Promociones | Una promoción activa por vuelo, aplicada a clase y cupos libres. Desactivarla restaura el precio base de los cupos que aún no se han vendido; el valor pagado de tiquetes vendidos no cambia. |
| 16 | Check-in | El check-in está disponible por defecto desde 24 horas hasta 60 minutos antes de la salida. El pasajero tercero presenta código de reserva y documento y verifica un OTP por correo; el comprador titular inicia sesión. El pasabordo PDF se genera dinámicamente con token firmado y se adjunta al correo del pasajero. |
| 17 | Sillas | La asignación inicial ocurre al crear la reserva. Cada tiquete permite como máximo un cambio de silla dentro de su clase; tras el check-in no se cambia. |
| 18 | Correo | Compra y check-in crean notificaciones persistidas y realizan un intento SMTP inmediato después de confirmar la operación. Los fallos confirmados quedan en outbox para reintento cuando se invoque el endpoint protegido; la frecuencia depende del planificador externo. Un error de SMTP no revierte la compra ni el check-in. |
| 19 | Recomendaciones | Se analizan hasta 100 búsquedas y 100 tiquetes comprados; una compra pesa el doble que una búsqueda. Se priorizan cuatro rutas y se devuelven hasta ocho vuelos. |
| 20 | Mensajes de ayuda | El chatbot actual usa coincidencia de palabras clave y textos predefinidos; no es una integración con IA generativa. |
| 21 | Operación y medición | Los resultados de rendimiento, disponibilidad y capacidad dependen del entorno de despliegue. La aplicación ofrece transacciones y validaciones; los niveles operativos se determinan con configuración y medición del hosting y de los servicios externos. |


[image1]: <data:image/png;base64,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> "Figura 1. Contexto y módulos del SGTA"
