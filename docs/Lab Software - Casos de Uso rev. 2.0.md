# **Definición del actor   ACT-01 · Visitante**

| Actor | Visitante |  |  |  | ACT-01 |  |
| :---- | :---- | :---- | :---- | :---- | :---: | :---- |
| **Descripción** | Persona que accede al SGTA sin iniciar sesión; puede navegar y consultar vuelos, usar el chatbot, registrarse, iniciar una intención de reserva y realizar el check-in OTP de un pasajero que no sea el comprador titular. |  |  |  |  |  |
| **Características** | Público general con navegación web básica. Puede consultar vuelos, noticias y el chatbot, iniciar una intención de reserva que se conserva durante la autenticación, y consultar el check-in de un pasajero tercero con código de reserva y documento. Para persistir una reserva debe autenticarse; para el check-in del pasajero tercero se valida el correo del pasajero mediante OTP. |  |  |  |  |  |
| **Referencia** | SRS §2.3 (Visitante); RF-01, RF-07, RF-48, RF-49 y RF-51. |  |  |  |  |  |
| **Autor** | Christian Velásquez P. / Juan Rojas V. | **Fecha** | 07/10/2026 | **Versión** |  | 1.0 |

# **Definición del actor   ACT-02 · Cliente**

| Actor | Cliente |  |  |  | ACT-02 |  |
| :---- | :---- | :---- | :---- | :---- | :---: | :---- |
| **Descripción** | Usuario registrado y mayor de edad que busca, reserva y compra tiquetes aéreos, administra su información financiera y recibe las noticias de la aerolínea. |  |  |  |  |  |
| **Características** | Público general con uso básico de navegador y de comercio electrónico en computador o dispositivo móvil. Cuenta con su propio módulo de gestión financiera y puede comprar o reservar un máximo de 5 tiquetes por vuelo. |  |  |  |  |  |
| **Referencia** | SRS §2.3 (Cliente); RF-01 a RF-03, RF-07, RF-19 a RF-38, RF-40, RF-45 a RF-47 y RF-50. |  |  |  |  |  |
| **Autor** | Christian Velásquez P. / Juan Rojas V. | **Fecha** | 07/10/2026 | **Versión** |  | 1.0 |

# **Definición del actor   ACT-03 · Viajero**

| Actor | Viajero |  |  |  | ACT-03 |  |
| :---- | :---- | :---- | :---- | :---- | :---: | :---- |
| **Descripción** | Persona identificada por su documento que viaja en un vuelo; puede ser distinta del cliente que realiza la compra y no necesita una cuenta para hacer el check-in. |  |  |  |  |  |
| **Características** | Puede tener cuenta o no. Para un check-in público debe ingresar el código de reserva y su documento; si es pasajero tercero, recibe un OTP de seis dígitos en su correo registrado y no necesita cuenta. Si es el comprador titular, debe iniciar sesión. Si es menor de edad debe viajar con al menos un adulto en el mismo vuelo. |  |  |  |  |  |
| **Referencia** | SRS §1.4 (Viajero) y §2.2; RF-23, RF-26, RF-39, RF-41 y RF-43. |  |  |  |  |  |
| **Autor** | Christian Velásquez P. / Juan Rojas V. | **Fecha** | 07/10/2026 | **Versión** |  | 1.0 |

# **Definición del actor   ACT-04 · Administrador**

| Actor | Administrador |  |  |  | ACT-04 |  |
| :---- | :---- | :---- | :---- | :---- | :---: | :---- |
| **Descripción** | Usuario creado por el root con acceso al módulo de administración de vuelos, a las noticias y a la mensajería. No puede comprar ni reservar tiquetes. |  |  |  |  |  |
| **Características** | Personal operativo o comercial de la aerolínea, con manejo de ofimática y herramientas web y conocimiento de la operación de vuelos. Completa su registro con los mismos campos de un cliente. |  |  |  |  |  |
| **Referencia** | SRS §2.3 (Administrador); RF-05 a RF-09, RF-13 a RF-18 y RF-47. |  |  |  |  |  |
| **Autor** | Christian Velásquez P. / Juan Rojas V. | **Fecha** | 07/10/2026 | **Versión** |  | 1.0 |

# **Definición del actor   ACT-05 · Root**

| Actor | Root |  |  |  | ACT-05 |  |
| :---- | :---- | :---- | :---- | :---- | :---: | :---- |
| **Descripción** | Usuario único creado por defecto en el sistema; es el único que puede crear usuarios administradores y se identifica solo con un Id y una contraseña. |  |  |  |  |  |
| **Características** | Profesional o técnico en tecnologías de la información, con habilidades de administración de sistemas y manejo seguro de credenciales. No puede comprar ni reservar tiquetes. |  |  |  |  |  |
| **Referencia** | SRS §2.3 (Root); RF-04, RF-05 y RF-08. |  |  |  |  |  |
| **Autor** | Christian Velásquez P. / Juan Rojas V. | **Fecha** | 07/10/2026 | **Versión** |  | 1.0 |

# **Definición del actor   ACT-06 · Planificador de tareas**

| Actor | Planificador de tareas |  |  |  | ACT-06 |  |
| :---- | :---- | :---- | :---- | :---- | :---: | :---- |
| **Descripción** | Actor de sistema que representa los endpoints HTTP protegidos de archivado y limpieza operativa; procesa vuelos realizados, reservas vencidas y notificaciones pendientes cuando es invocado. |  |  |  |  |  |
| **Características** | Los endpoints requieren CRON_SECRET y pueden ser invocados por un planificador externo; este repositorio no fija una frecuencia. Las consultas y operaciones pertinentes también procesan vencimientos. El envío transaccional se intenta inmediatamente y la outbox conserva los fallos confirmados para reintento. |  |  |  |  |  |
| **Referencia** | SRS RF-16, RF-20, RNF-06, RNF-13 y RNF-14. |  |  |  |  |  |
| **Autor** | Christian Velásquez P. / Juan Rojas V. | **Fecha** | 07/10/2026 | **Versión** |  | 1.0 |

# **Identificador del caso de uso**

| CU\_ID | CU-01 a CU-45 |
| :---- | :---- |
| **CU\_Nombre** | **Casos de uso del Sistema de Gestión de Tiquetes Aéreos en Línea (SGTA)** |
| **NOMBRE DEL PROYECTO** | Proyecto Laboratorio de Software: Sistema de Gestión de Tiquetes Aéreos en Línea (SGTA) |
| **REALIZADO POR** | Christian Velásquez P. y Juan Rojas V. |
| **VERSIÓN** | 2.0 |
| **FECHA** | 02/12/2026 |

| Historia de revisiones |  |  |  |  |  |
| ----- | :---- | ----- | :---- | ----- | :---- |
| **Fecha** | **Versión** |  | **Cambios en la versión** |  | **Autor** |
| 07/10/2026 | 1.0 |  | Versión inicial del documento de casos de uso, derivado del SRS Rev. 1.0 (IEEE Std 830-1998) del 15/09/2026. |  | Christian Velásquez P. / Juan Rojas V. |
|  |  |  |  |  |  |

| Lista de casos de uso externos |  |  |  |  |  |
| ----- | ----- | :---- | ----- | :---- | ----- |
| **Actor Primario** |  | **Casos de uso** |  | **Identificador del caso de uso** |  |
| **Visitante** |  | Registrarse como cliente |  | **CU-01** |  |
| **Cliente, Administrador, Root** |  | Iniciar sesión |  | **CU-02** |  |
| **Cliente, Administrador, Root** |  | Cerrar sesión |  | **CU-03** |  |
| **Cliente, Administrador** |  | Editar perfil |  | **CU-04** |  |
| **Root** |  | Cambiar contraseña del root |  | **CU-05** |  |
| **Root** |  | Crear usuario administrador |  | **CU-06** |  |
| **Administrador** |  | Completar registro del administrador |  | **CU-07** |  |
| **Usuario con cuenta y perfil** |  | Recuperar acceso a la cuenta |  | **CU-08** |  |
| **Administrador** |  | Programar vuelo nacional |  | **CU-09** |  |
| **Administrador** |  | Programar vuelo internacional |  | **CU-10** |  |
| **Administrador** |  | Publicar vuelo o promoción en noticias *(incluido)* |  | **CU-11** |  |
| **Administrador** |  | Editar vuelo |  | **CU-12** |  |
| **Administrador** |  | Cancelar vuelo |  | **CU-13** |  |
| **Cliente** |  | Elegir reintegro o reubicación por vuelo cancelado |  | **CU-14** |  |
| **Administrador** |  | Consultar vuelos realizados |  | **CU-15** |  |
| **Planificador de tareas** |  | Archivar vuelos realizados |  | **CU-16** |  |
| **Administrador** |  | Aplicar promoción a cupos disponibles |  | **CU-17** |  |
| **Administrador** |  | Consultar dashboard administrativo |  | **CU-18** |  |
| **Administrador** |  | Gestionar imágenes de destinos |  | **CU-19** |  |
| **Cliente** |  | Reservar tiquetes |  | **CU-20** |  |
| **Cliente** |  | Comprar tiquetes |  | **CU-21** |  |
| **Cliente** |  | Convertir reserva en compra |  | **CU-22** |  |
| **Cliente** |  | Cancelar compra |  | **CU-23** |  |
| **Cliente** |  | Cancelar reserva |  | **CU-24** |  |
| **Cliente** |  | Consultar histórico de compras |  | **CU-25** |  |
| **Planificador de tareas** |  | Liberar reservas vencidas |  | **CU-26** |  |
| **Visitante, Cliente** |  | Reanudar intención de reserva |  | **CU-27** |  |
| **Cliente** |  | Gestionar tarjetas |  | **CU-28** |  |
| **Cliente** |  | Gestionar saldo |  | **CU-29** |  |
| **Cliente** |  | Pagar reserva *(incluido)* |  | **CU-30** |  |
| **Cliente** |  | Reintegrar dinero *(incluido)* |  | **CU-31** |  |
| **Viajero** |  | Hacer check-in como pasajero visitante |  | **CU-32** |  |
| **Cliente** |  | Hacer check-in desde la cuenta del cliente |  | **CU-33** |  |
| **Viajero** |  | Generar y enviar pasabordo *(incluido)* |  | **CU-34** |  |
| **Cliente** |  | Asignar silla inicial *(incluido)* |  | **CU-35** |  |
| **Viajero, Cliente** |  | Cambiar o confirmar silla |  | **CU-36** |  |
| **Cliente, Administrador** |  | Gestionar suscripción a noticias |  | **CU-37** |  |
| **Cliente** |  | Consultar promociones vigentes |  | **CU-38** |  |
| **Cliente, Administrador** |  | Intercambiar mensajes con administradores |  | **CU-39** |  |
| **Visitante, Cliente** |  | Buscar vuelos |  | **CU-40** |  |
| **Visitante, Cliente** |  | Buscar itinerarios con una escala |  | **CU-41** |  |
| **Cliente** |  | Recibir recomendación de vuelos |  | **CU-42** |  |
| **Visitante, Cliente** |  | Consultar al chatbot |  | **CU-43** |  |
| **Root** |  | Consultar auditoría y seguridad |  | **CU-44** |  |
| **Cliente** |  | Consultar inicio personalizado |  | **CU-45** |  |

# **Descripción del caso de uso   CU-01 · Registrarse como cliente**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-01** |  |  |  |
| **Nombre del caso de uso:** |  | **Registrarse como cliente** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Visitante** |  |  |  |
| **Descripción:** |  | Crea una cuenta de cliente con perfil y cuenta financiera; solicita ubicación de origen según el documento (país para pasaporte; departamento y municipio para documento nacional) y dirección estructurada, no lugar de nacimiento. Verifica el correo mediante OTP antes de activar el acceso. **Requisitos relacionados (SRS):** RF-01, RF-53 |  |  |
| **Disparador:** |  | El visitante selecciona «Registrarse» en la navegación principal o al intentar reservar o comprar un tiquete. |  |  |  |
| **Precondiciones:** |  | El visitante no tiene una sesión iniciada. El visitante es mayor de edad y dispone de su DNI y de un correo electrónico válido. |  |  |  |
| **Poscondiciones:** |  | La cuenta, credenciales, perfil y cuenta financiera quedan creados; antes de validar OTP permanece inactiva. Tras verificar el código, se activa la cuenta. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Registrarse». |  | **2** | Muestra el formulario con tipo y número de documento, nombres, apellidos, fecha de nacimiento, ubicación de origen según el documento (país para pasaporte; departamento y municipio para documento nacional), dirección estructurada, género, correo electrónico, usuario y contraseña; la imagen de usuario es opcional. |  |
| **3** | Diligencia los datos, carga opcionalmente su imagen y acepta el tratamiento de sus datos personales. |  | **4** | Valida el formato y la obligatoriedad de los datos, que la fecha de nacimiento no sea futura, que el visitante sea mayor de edad y que el DNI, el correo y el usuario no estén registrados. |  |
| **5** | Confirma el registro. |  | **6** | Crea la cuenta, el perfil y la cuenta financiera con estado inactivo; envía un OTP de seis dígitos al correo. |  |
| **7** | Ingresa el OTP recibido. |  | **8** | Valida y consume el código, verifica el correo y activa la cuenta. |  |
|  |  |  | **9** | Confirma la activación, vincula la intención de reserva pendiente a la cuenta y permite iniciar sesión. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 3: El visitante no carga imagen de usuario*** Continúa el registro sin imagen, pues este campo es opcional. |  |
| **FA2.1** | ***FA2 · Paso 3: El visitante cancela el registro*** Selecciona «Cancelar». |  | **FA2.2** | Descarta los datos ingresados y regresa a la pantalla de inicio. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Datos incompletos o con formato inválido*** Resalta los campos con error, indica cómo corregirlos y regresa al paso 3 conservando lo ingresado. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: DNI, correo o usuario ya registrados*** Informa cuál de los datos está duplicado, no crea la cuenta y regresa al paso 3\. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 4: El visitante es menor de edad*** Informa que solo pueden registrarse personas mayores de edad y no crea la cuenta. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-02 · Iniciar sesión**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-02** |  |  |  |
| **Nombre del caso de uso:** |  | **Iniciar sesión** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente**,  **Administrador**,  **Root** |  |  |  |
| **Descripción:** |  | Autentica cliente y administrador por usuario o correo y contraseña; root por identificador configurado. Aplica bloqueo temporal y dirige cada rol a su destino autorizado. **Requisitos relacionados (SRS):** RF-02, RF-07, RF-53, RNF-09 |  |  |
| **Disparador:** |  | El usuario selecciona «Iniciar sesión» en la navegación principal. |  |  |  |
| **Precondiciones:** |  | El usuario está registrado en el sistema. El usuario no tiene una sesión activa. |  |  |  |
| **Poscondiciones:** |  | Se crea sesión y se registra el acceso. El cliente va a su intención de reserva o a /; el administrador va a /admin/dashboard; root cambia la contraseña inicial si corresponde. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Iniciar sesión». |  | **2** | Muestra el formulario de autenticación. |  |
| **3** | Ingresa su usuario y contraseña (el root ingresa su Id y contraseña). |  | **4** | Verifica las credenciales contra la contraseña almacenada con hash. |  |
|  |  |  | **5** | Crea la sesión, identifica el rol del usuario y registra el acceso. |  |
|  |  |  | **6** | Presenta las funciones del rol: opciones de cliente, panel de administración o creación de administradores (root). |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 5: El root accede por primera vez*** Exige cambiar la contraseña inicial antes de habilitar las demás funciones (CU-05). |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Credenciales incorrectas*** Informa que el usuario o la contraseña no son correctos, sin precisar cuál, contabiliza el intento fallido y regresa al paso 3\. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Cinco intentos fallidos consecutivos*** Bloquea temporalmente la cuenta e informa al usuario que debe esperar antes de intentarlo de nuevo. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-03 · Cerrar sesión**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-03** |  |  |  |
| **Nombre del caso de uso:** |  | **Cerrar sesión** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente**,  **Administrador**,  **Root** |  |  |  |
| **Descripción:** |  | Finaliza la sesión activa de un usuario y retira el acceso a las funciones propias de su rol. **Requisitos relacionados (SRS):** RF-02, RNF-12, RNF-13 |  |  |  |
| **Disparador:** |  | El usuario selecciona «Cerrar sesión» o la sesión expira tras 30 minutos de inactividad. |  |  |  |
| **Precondiciones:** |  | El usuario tiene una sesión activa. |  |  |  |
| **Poscondiciones:** |  | La sesión queda invalidada en el servidor. El usuario vuelve a tener únicamente las funciones de visitante. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Cerrar sesión». |  | **2** | Invalida la sesión en el servidor y elimina los datos de sesión del navegador. |  |
|  |  |  | **3** | Registra el cierre de sesión en el registro de actividad. |  |
|  |  |  | **4** | Muestra la pantalla de inicio con las funciones de visitante. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 1: La sesión expira por inactividad*** No realiza ninguna acción durante 30 minutos. |  | **FA1.2** | Invalida la sesión automáticamente y solicita iniciar sesión en la siguiente acción del usuario. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: Falla la comunicación con el servidor*** Elimina localmente los datos de sesión e informa lo ocurrido; la sesión del servidor vence por inactividad. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-04 · Editar perfil**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-04** |  |  |  |
| **Nombre del caso de uso:** |  | **Editar perfil** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente**,  **Administrador** |  |  |  |
| **Descripción:** |  | Permite que un usuario registrado actualice en cualquier momento sus datos personales, su contraseña y su imagen, manteniendo la unicidad del DNI, el correo electrónico y el usuario. **Requisitos relacionados (SRS):** RF-03, RNF-07 |  |  |  |
| **Disparador:** |  | El usuario selecciona «Mi perfil» y luego «Editar». |  |  |  |
| **Precondiciones:** |  | El usuario ha iniciado sesión como cliente o administrador. |  |  |  |
| **Poscondiciones:** |  | Los datos modificados quedan almacenados. El DNI, el correo electrónico y el usuario permanecen únicos en el sistema. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Mi perfil». |  | **2** | Muestra los datos actuales del perfil en un formulario editable. |  |
| **3** | Modifica los datos que desea (datos personales, contraseña o imagen) y selecciona «Guardar». |  | **4** | Valida el formato, la obligatoriedad y la unicidad del DNI, el correo y el usuario. |  |
|  |  |  | **5** | Actualiza el perfil (almacenando con hash la contraseña si fue modificada) y registra el cambio. |  |
|  |  |  | **6** | Confirma que el perfil fue actualizado. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El usuario cambia su contraseña*** Ingresa su contraseña actual y la nueva (mínimo 8 caracteres con letras y números). |  | **FA1.2** | Verifica la contraseña actual y que la nueva cumpla la política; continúa en el paso 4\. |  |
| **FA2.1** | ***FA2 · Paso 3: El usuario cancela la edición*** Selecciona «Cancelar». |  | **FA2.2** | Descarta los cambios y muestra el perfil sin modificaciones. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Datos inválidos o duplicados*** Indica los campos con error o el dato duplicado, conserva lo ingresado y regresa al paso 3\. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: La contraseña actual es incorrecta o la nueva no cumple la política*** Rechaza el cambio de contraseña, explica el motivo y regresa al paso 3\. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-05 · Cambiar contraseña del root**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-05** |  |  |  |
| **Nombre del caso de uso:** |  | **Cambiar contraseña del root** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Root** |  |  |  |
| **Descripción:** |  | Permite al usuario root editar su contraseña. Se recomienda exigir este cambio en el primer acceso para reemplazar la contraseña inicial. **Requisitos relacionados (SRS):** RF-04, RNF-07, RNF-13 |  |  |  |
| **Disparador:** |  | El root selecciona «Cambiar contraseña» o el sistema lo exige en su primer acceso. |  |  |  |
| **Precondiciones:** |  | El root ha iniciado sesión. |  |  |  |
| **Poscondiciones:** |  | La nueva contraseña queda almacenada con hash y reemplaza a la anterior. El cambio queda registrado en el registro de actividad. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Cambiar contraseña». |  | **2** | Muestra el formulario con la contraseña actual, la nueva contraseña y su confirmación. |  |
| **3** | Ingresa los tres valores y confirma. |  | **4** | Verifica la contraseña actual, que la nueva cumpla la política (mínimo 8 caracteres con letras y números) y que coincida con la confirmación. |  |
|  |  |  | **5** | Almacena la nueva contraseña con hash y registra el cambio. |  |
|  |  |  | **6** | Confirma que la contraseña fue actualizada. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 1: Primer acceso del root*** Presenta directamente el formulario de cambio y no habilita otras funciones hasta que se complete. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: La contraseña actual es incorrecta*** Rechaza el cambio, informa el motivo y regresa al paso 3\. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: La nueva contraseña no cumple la política o no coincide con la confirmación*** Rechaza el cambio, indica el requisito incumplido y regresa al paso 3\. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-06 · Crear usuario administrador**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-06** |  |  |  |
| **Nombre del caso de uso:** |  | **Crear usuario administrador** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Root** |  |  |  |
| **Descripción:** |  | Permite al root crear cuentas de usuario con rol Administrador; ningún otro rol puede hacerlo. El administrador completa después su registro (CU-07). **Requisitos relacionados (SRS):** RF-05, RF-07, RNF-09, RNF-13 |  |  |  |
| **Disparador:** |  | El root selecciona «Crear administrador» en su panel. |  |  |  |
| **Precondiciones:** |  | El root ha iniciado sesión. |  |  |  |
| **Poscondiciones:** |  | Existe una nueva cuenta con rol Administrador, sin permisos de compra ni de reserva. La creación queda registrada en el registro de actividad. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Crear administrador». |  | **2** | Muestra el formulario con los datos de acceso: usuario y contraseña inicial. |  |
| **3** | Ingresa el usuario y la contraseña inicial del nuevo administrador y confirma. |  | **4** | Valida que el usuario no exista y que la contraseña cumpla la política. |  |
|  |  |  | **5** | Crea la cuenta con rol Administrador, almacena la contraseña con hash y registra la acción. |  |
|  |  |  | **6** | Confirma la creación e informa que el administrador debe completar su registro. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El root cancela la creación*** Selecciona «Cancelar». |  | **FA1.2** | Descarta los datos y regresa al panel del root. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 1: Un usuario sin rol root intenta acceder a la función*** Deniega el acceso tras validar el rol en el servidor e informa que la función no está disponible. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: El usuario ya existe o la contraseña no cumple la política*** Rechaza la creación, indica el motivo y regresa al paso 3\. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-07 · Completar registro del administrador**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-07** |  |  |  |
| **Nombre del caso de uso:** |  | **Completar registro del administrador** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Permite que el administrador complete su registro con los mismos campos de un cliente (incluida la imagen opcional) y los edite posteriormente. **Requisitos relacionados (SRS):** RF-06, RF-03 |  |  |  |
| **Disparador:** |  | El administrador accede con su cuenta o selecciona «Completar registro» en su perfil. |  |  |  |
| **Precondiciones:** |  | El administrador ha iniciado sesión. La cuenta fue creada por el root (CU-06). |  |  |  |
| **Poscondiciones:** |  | El perfil del administrador contiene los campos de un cliente, validados. El DNI, el correo electrónico y el usuario son únicos en el sistema. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Completar registro». |  | **2** | Muestra el formulario con los campos del perfil (tipo y número de documento, nombres, apellidos, fecha de nacimiento, ubicación de origen según el documento (país para pasaporte; departamento y municipio para documento nacional), dirección estructurada y género) y la imagen opcional. El correo y el usuario se conservan y no se editan en este formulario. |  |
| **3** | Diligencia los datos y confirma. |  | **4** | Valida el formato, la obligatoriedad y la unicidad del DNI, el correo y el usuario. |  |
|  |  |  | **5** | Guarda el perfil y confirma que el registro fue completado. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El administrador pospone el registro*** Selecciona «Completar después». |  | **FA1.2** | Mantiene el registro incompleto y habilita las funciones del rol. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Datos inválidos, incompletos o duplicados*** Indica los campos con error o el dato duplicado y regresa al paso 3 conservando lo ingresado. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-08 · Recuperar acceso a la cuenta**

| Caso de uso   ·   Módulo de usuarios |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-08** |  |  |  |
| **Nombre del caso de uso:** |  | **Recuperar acceso a la cuenta** |  |  |  |
| **Actores:** |  | **Usuario con cuenta y perfil** |  |  |  |
| **Descripción:** |  | Valida el correo y la fecha de nacimiento, envía un OTP y permite cambiar la contraseña mediante token temporal de un solo uso. |  |  |  |
| **Disparador:** |  | El actor abre /recuperar-contrasena e ingresa correo y fecha de nacimiento. |  |  |  |
| **Precondiciones:** |  | La cuenta tiene perfil y fecha de nacimiento registrados y correo válido. |  |  |  |
| **Poscondiciones:** |  | La contraseña cambia tras validar el OTP y consumir el token temporal; las sesiones activas se cierran. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **1** | El actor inicia la operación. |  | **2** | El sistema compara correo y fecha de nacimiento y envía código OTP al correo coincidente. |  |
| **3** | El actor ingresa OTP válido y la nueva contraseña. |  | **4** | El sistema consume el desafío, actualiza la contraseña y cierra sesiones existentes. |  |
| **Excepciones** |  |  |  |  |  |
|  |  |  | **EX1.1** | Si correo/fecha no coinciden, el OTP venció o el token ya se usó, no cambia la contraseña y permite reiniciar la recuperación. |  |
| **Requisitos relacionados:** |  | SRS RF-53 |  |  |  |
| **Prioridad:** |  | **Media** |  |  |  |

# **Descripción del caso de uso   CU-09 · Programar vuelo nacional**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-09** |  |  |  |
| **Nombre del caso de uso:** |  | **Programar vuelo nacional** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Programa un vuelo nacional sobre una ruta directa activa de la red colombiana. La búsqueda puede combinar rutas compatibles con una sola escala. **Requisitos relacionados (SRS):** RF-09, RF-10, RF-12 |  |  |
| **Disparador:** |  | El administrador selecciona «Programar vuelo» y elige el tipo Nacional en el panel de administración. |  |  |  |
| **Precondiciones:** |  | El actor es administrador. Origen y destino son ciudades nacionales distintas y existe una ruta activa entre ellas. |  |  |
| **Poscondiciones:** |  | Se crea vuelo PROGRAMADO con tiempos locales, tarifas por clase, capacidad inicial y noticia relacionada. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona «Programar vuelo» y elige el tipo Nacional. |  | **2** | Muestra el formulario con las ciudades del catálogo y los campos obligatorios; el código consecutivo se genera automáticamente. |  |
| **3** | Ingresa fecha y hora de salida, origen, destino y tarifa económica; opcionalmente carga una imagen alusiva. El formulario muestra la duración estimada al seleccionar origen y destino. |  | **4** | Calcula la duración con Haversine, 800 km/h y 20 minutos de maniobra; valida la salida futura, la ruta nacional activa, las ciudades distintas y los precios. |  |
| **5** | Confirma la programación. |  | **6** | Registra el vuelo con estado Programado, capacidad de 150 pasajeros y su código consecutivo. |  |
|  |  |  | **7** | Ejecuta CU-11 para publicar el vuelo en noticias y en la navegación principal, y registra la acción. |  |
|  |  |  | **8** | Informa que el vuelo fue programado e indica su código. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 3: El administrador no carga imagen alusiva*** Utiliza la imagen por defecto en la publicación del vuelo. |  |
| **FA2.1** | ***FA2 · Paso 5: El administrador cancela la programación*** Selecciona «Cancelar». |  | **FA2.2** | Descarta los datos ingresados y regresa al panel de administración. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Datos inválidos (salida pasada, origen igual a destino o precios inválidos)*** Resalta los campos con error, explica la corrección necesaria y regresa al paso 3\. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Una ciudad no pertenece al catálogo de capitales*** Rechaza la ciudad, muestra las opciones válidas y regresa al paso 3\. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 1: Un usuario sin rol administrador intenta acceder a la función*** Deniega el acceso tras validar el rol en el servidor e informa que la función no está disponible. |  |
| **Inclusiones:** |  | «include» **CU-11 · Publicar vuelo o promoción en noticias** |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-10 · Programar vuelo internacional**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-10** |  |  |  |
| **Nombre del caso de uso:** |  | **Programar vuelo internacional** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Programa un vuelo internacional directo según rutas activas; los extremos colombianos habilitados son Bogotá o Medellín. Desde otras ciudades se requiere una escala. **Requisitos relacionados (SRS):** RF-09, RF-11, RF-12, RF-52 |  |  |
| **Disparador:** |  | El administrador selecciona «Programar vuelo» y elige el tipo Internacional en el panel de administración. |  |  |  |
| **Precondiciones:** |  | El actor es administrador. Existe una ruta internacional directa activa entre el hub colombiano permitido y una ciudad internacional del catálogo. |  |  |
| **Poscondiciones:** |  | El vuelo PROGRAMADO guarda horas locales, tarifas y capacidades por clase. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona «Programar vuelo» y elige el tipo Internacional. |  | **2** | Muestra el formulario con las ciudades de origen y de destino autorizadas y los campos obligatorios. |  |
| **3** | Ingresa fecha y hora de salida, sentido, origen, destino y tarifas; opcionalmente carga una imagen alusiva. El formulario muestra la duración estimada al seleccionar origen y destino. |  | **4** | Calcula la duración con Haversine, 800 km/h y 20 minutos de maniobra; valida la salida futura, el sentido, la ruta activa autorizada y los precios. |  |
|  |  |  | **5** | Calcula la llegada usando la duración estimada y la zona horaria del destino, incluidos sus cambios de horario. |  |
| **6** | Revisa la llegada calculada y confirma la programación. |  | **7** | Registra el vuelo directo con estado Programado, capacidad de 250 pasajeros y su código consecutivo. |  |
|  |  |  | **8** | Ejecuta CU-11 para publicar el vuelo en noticias y en la navegación principal, y registra la acción. |  |
|  |  |  | **9** | Informa que el vuelo fue programado e indica su código. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: Programación de un vuelo en sentido REGRESO*** Selecciona el sentido Extranjero → Colombia; los catálogos de origen y destino se ajustan a ese sentido. |  | **FA1.2** | Valida la ruta directa activa; el vuelo se programa de forma independiente y no queda vinculado a una salida de ida. |  |
| **FA2.1** | ***FA2 · Paso 6: El administrador cancela la programación*** Selecciona «Cancelar». |  | **FA2.2** | Descarta los datos ingresados y regresa al panel de administración. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Origen o destino no autorizado*** Rechaza la ruta, muestra las ciudades autorizadas y regresa al paso 3\. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Datos inválidos (salida pasada o precios inválidos)*** Resalta los campos con error, explica la corrección necesaria y regresa al paso 3\. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 5: No hay datos de huso horario para el destino*** Informa que no puede calcular la llegada y no registra el vuelo. |  |
|  |  |  | **EX4.1** | ***EX4 · Paso 1: Un usuario sin rol administrador intenta acceder a la función*** Deniega el acceso tras validar el rol en el servidor e informa que la función no está disponible. |  |
| **Inclusiones:** |  | «include» **CU-11 · Publicar vuelo o promoción en noticias** |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-11 · Publicar vuelo o promoción en noticias**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-11** |  |  |  |
| **Nombre del caso de uso:** |  | **Publicar vuelo o promoción en noticias** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Agrega un vuelo recién programado al submódulo de noticias y muestra en la navegación principal una imagen alusiva con su información (origen, destino, fecha, hora y costo). También anuncia en noticias las promociones aplicadas a un vuelo. **Requisitos relacionados (SRS):** RF-17, RF-18 |  |  |  |
| **Disparador:** |  | Se programa un vuelo (CU-09 o CU-10) o se aplica una promoción (CU-17). |  |  |  |
| **Precondiciones:** |  | Existe un vuelo en estado Programado recién registrado o con una promoción recién aplicada. |  |  |  |
| **Poscondiciones:** |  | El vuelo aparece en el submódulo de noticias. La navegación principal muestra la imagen del vuelo con su información. Las promociones quedan anunciadas en el submódulo de noticias. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Confirma la programación de un vuelo (CU-09 o CU-10), con o sin imagen alusiva. |  | **2** | Selecciona la imagen cargada por el administrador o, si no hay, la imagen por defecto. |  |
|  |  |  | **3** | Crea la noticia de tipo vuelo con origen, destino, fecha, hora, costo e imagen. |  |
|  |  |  | **4** | Publica la noticia en el submódulo de noticias y la muestra en la navegación principal. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 1: Se anuncia una promoción (CU-17)*** Confirma la promoción aplicada a un vuelo. |  | **FA1.2** | Crea la noticia de tipo promoción con el vuelo, el valor promocional, los cupos cubiertos y la vigencia, y la publica en noticias. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: La imagen cargada no tiene un formato admitido*** Descarta la imagen, utiliza la imagen por defecto e informa al administrador. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Falla la publicación de la noticia*** Mantiene el vuelo programado, registra el error, reintenta la publicación e informa al administrador. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-12 · Editar vuelo**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-12** |  |  |  |
| **Nombre del caso de uso:** |  | **Editar vuelo** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Permite editar los datos de un vuelo siempre que no haya sucedido y no tenga tiquetes vendidos ni reservas vigentes (supuesto 3 del Apéndice D del SRS). **Requisitos relacionados (SRS):** RF-13, RF-12, RF-07, RNF-13 |  |  |  |
| **Disparador:** |  | El administrador selecciona «Editar» sobre un vuelo programado. |  |  |  |
| **Precondiciones:** |  | El actor es administrador. El vuelo existe, está PROGRAMADO, no tiene tiquetes vendidos ni reservas vigentes y los cambios conservan una ruta activa. |  |  |
| **Poscondiciones:** |  | El vuelo queda editado. El servidor bloquea ventas o reservas activas; primera clase se recalcula a 1,5 veces la económica mientras no se edite manualmente y nunca puede ser inferior. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Busca y selecciona el vuelo que desea editar. |  | **2** | Verifica que el vuelo no haya sucedido y que no tenga tiquetes vendidos ni reservas vigentes. |  |
|  |  |  | **3** | Muestra el formulario con los datos actuales del vuelo. |  |
| **4** | Modifica los datos necesarios y selecciona «Guardar». |  | **5** | Valida las reglas de programación, calcula de nuevo la duración según la ruta y comprueba que la salida sea futura, la ruta esté activa y los precios sean válidos. |  |
|  |  |  | **6** | Recalcula la hora y fecha de llegada en la zona local del destino. |  |
|  |  |  | **7** | Guarda los cambios, actualiza la noticia asociada y registra la acción. |  |
|  |  |  | **8** | Confirma que el vuelo fue actualizado. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 4: El administrador cancela la edición*** Selecciona «Cancelar». |  | **FA1.2** | Descarta los cambios y muestra el vuelo sin modificaciones. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: El vuelo tiene tiquetes vendidos o reservas vigentes*** Rechaza la edición e informa el motivo. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 2: El vuelo ya sucedió*** Rechaza la edición e informa que los vuelos realizados no pueden modificarse. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 5: Datos inválidos*** Resalta los campos con error, explica la corrección necesaria y regresa al paso 4\. |  |
|  |  |  | **EX4.1** | ***EX4 · Paso 1: Un usuario sin rol administrador intenta acceder a la función*** Deniega el acceso tras validar el rol en el servidor e informa que la función no está disponible. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-13 · Cancelar vuelo**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-13** |  |  |  |
| **Nombre del caso de uso:** |  | **Cancelar vuelo** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Permite cancelar un vuelo que aún no se ha realizado: cambia su estado a Cancelado, lo conserva en el histórico y notifica por correo electrónico a los viajeros afectados. **Requisitos relacionados (SRS):** RF-14, RF-07, RNF-13, RNF-17 |  |  |  |
| **Disparador:** |  | El administrador selecciona «Cancelar vuelo» sobre un vuelo programado. |  |  |  |
| **Precondiciones:** |  | El administrador ha iniciado sesión. El vuelo está en estado Programado y aún no se ha realizado. |  |  |  |
| **Poscondiciones:** |  | El vuelo queda CANCELADO; se desactivan noticias y promociones y se cancelan reservas vigentes. Los tiquetes PAGADOS se conservan con su valor para resolverlos con cada cliente; se encola la notificación. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona el vuelo que desea cancelar. |  | **2** | Verifica que el vuelo no se haya realizado y muestra su resumen, junto con el número de tiquetes vendidos y de reservas vigentes. |  |
| **3** | Selecciona «Cancelar vuelo» y confirma la acción. |  | **4** | Cambia el estado del vuelo a Cancelado y lo conserva en el histórico. |  |
|  |  |  | **5** | Cancela las reservas vigentes del vuelo y libera sus cupos. |  |
|  |  |  | **6** | Envía un correo electrónico a cada viajero con tiquete comprado, informando la cancelación e invitándolo a elegir reintegro o reubicación. |  |
|  |  |  | **7** | Registra la cancelación en el registro de actividad y la confirma al administrador. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El administrador desiste de la cancelación*** Selecciona «Volver». |  | **FA1.2** | Cierra el diálogo sin modificar el vuelo. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: El vuelo ya se realizó o ya estaba cancelado*** Rechaza la cancelación e informa el estado actual del vuelo. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 6: Falla el servicio de correo electrónico*** Mantiene el vuelo cancelado, registra los envíos pendientes y los reintenta hasta lograrlos. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 1: Un usuario sin rol administrador intenta acceder a la función*** Deniega el acceso tras validar el rol en el servidor e informa que la función no está disponible. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-14 · Elegir reintegro o reubicación por vuelo cancelado**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-14** |  |  |  |
| **Nombre del caso de uso:** |  | **Elegir reintegro o reubicación por vuelo cancelado** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Permite al cliente cuyo vuelo fue cancelado optar entre el reintegro del dinero y la reubicación de sus viajeros en un vuelo de otra fecha y hora con el mismo origen y destino. **Requisitos relacionados (SRS):** RF-15, RF-38, RNF-14 |  |  |  |
| **Disparador:** |  | El cliente recibe la notificación de cancelación y accede a «Mis compras y reservas» para resolver el tiquete afectado. |  |  |  |
| **Precondiciones:** |  | El cliente ha iniciado sesión. El cliente tiene tiquetes comprados en un vuelo en estado Cancelado que aún no ha resuelto. |  |  |  |
| **Poscondiciones:** |  | Cada tiquete afectado queda reintegrado (valor acreditado al saldo) o reubicado en otro vuelo. Si hubo reintegro, el movimiento queda registrado en el módulo de gestión financiera. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Accede a «Mis compras y reservas» y selecciona el tiquete afectado por la cancelación. |  | **2** | Muestra el detalle del tiquete y las opciones «Reintegro» y «Reubicación». |  |
| **3** | Selecciona «Reintegro». |  | **4** | Muestra el valor pagado que será reintegrado y solicita confirmación. |  |
| **5** | Confirma el reintegro. |  | **6** | Ejecuta CU-31 para acreditar el valor pagado al saldo del cliente. |  |
|  |  |  | **7** | Marca el tiquete como reintegrado por cancelación de vuelo, libera la silla y muestra el comprobante. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente elige la reubicación*** Selecciona «Reubicación». |  | **FA1.2** | Lista los vuelos con el mismo origen y destino, de otra fecha y hora, con cupos disponibles en la clase comprada. |  |
| **FA1.3** | Selecciona el vuelo de reemplazo y confirma. |  | **FA1.4** | Reubica al viajero, asigna su silla (CU-35), informa cualquier diferencia de valor y envía por correo la nueva confirmación. |  |
| **FA2.1** | ***FA2 · Paso 5: El cliente no confirma el reintegro*** Selecciona «Volver». |  | **FA2.2** | Mantiene el tiquete pendiente de resolución. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 3: No existen vuelos alternativos con cupos*** Informa que no hay vuelos de reubicación disponibles y ofrece únicamente el reintegro. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 6: Falla la operación financiera*** Revierte la operación (todo o nada), informa el error y mantiene el tiquete pendiente de resolución. |  |
| **Inclusiones:** |  | «include» **CU-31 · Reintegrar dinero** «include» **CU-35 · Asignar silla inicial**  *(en el flujo alternativo de reubicación)* |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-15 · Consultar vuelos realizados**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-15** |  |  |  |
| **Nombre del caso de uso:** |  | **Consultar vuelos realizados** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Permite al administrador consultar el archivo de vuelos realizados, que no pueden ser modificados. **Requisitos relacionados (SRS):** RF-16, RF-07 |  |  |  |
| **Disparador:** |  | El administrador selecciona «Vuelos realizados» en el panel de administración. |  |  |  |
| **Precondiciones:** |  | El administrador ha iniciado sesión. |  |  |  |
| **Poscondiciones:** |  | El administrador visualiza los vuelos realizados sin posibilidad de modificarlos. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona «Vuelos realizados» en el panel de administración. |  | **2** | Lista los vuelos realizados (código, origen, destino, fecha, hora, tipo y costo), del más reciente al más antiguo. |  |
| **3** | Aplica, si lo desea, filtros por código, fecha, origen o destino. |  | **4** | Muestra los vuelos realizados que cumplen los filtros. |  |
| **5** | Selecciona un vuelo para ver su detalle. |  | **6** | Muestra el detalle del vuelo en modo de solo lectura, sin opciones de edición ni de cancelación. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 2: Aún no hay vuelos realizados*** Informa que el archivo de vuelos realizados está vacío. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Ningún vuelo cumple los filtros*** Informa que no hay resultados y permite modificar los filtros. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 1: Un usuario sin rol administrador intenta acceder a la función*** Deniega el acceso tras validar el rol en el servidor e informa que la función no está disponible. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-16 · Archivar vuelos realizados**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-16** |  |  |  |
| **Nombre del caso de uso:** |  | **Archivar vuelos realizados** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Planificador de tareas** |  |  |  |
| **Descripción:** |  | Una tarea programada cambia a REALIZADO los vuelos PROGRAMADO cuya llegada local ya ocurrió y desactiva sus noticias. **Requisitos relacionados (SRS):** RF-16, RNF-13, RNF-14 |  |  |
| **Disparador:** |  | El endpoint protegido /api/cron/archivar-vuelos puede ser invocado por un planificador externo; las consultas operativas también sincronizan vuelos cuya llegada ya ocurrió. |  |  |
| **Precondiciones:** |  | El endpoint recibe CRON_SECRET y hay vuelos cuya hora local de llegada ya transcurrió. |  |  |
| **Poscondiciones:** |  | El vuelo queda REALIZADO y no admite nuevas operaciones. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | El endpoint o una consulta operativa inicia la sincronización de vuelos realizados. |  | **2** | Identifica los vuelos PROGRAMADO cuya fecha y hora local de llegada ya transcurrieron. |  |
|  |  |  | **3** | Cambia el estado de cada vuelo a Realizado y lo almacena en la categoría de vuelos realizados. |  |
|  |  |  | **4** | Bloquea la edición, la cancelación y la venta del vuelo. |  |
|  |  |  | **5** | Registra la operación en el registro de actividad. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 2: No hay vuelos por archivar*** Finaliza la verificación sin realizar cambios. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 3: Falla la actualización de un vuelo*** Revierte ese vuelo, registra el error, lo reintenta en la siguiente verificación y continúa con los demás vuelos. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-17 · Aplicar promoción a cupos disponibles**

| Caso de uso   ·   Módulo de administración de vuelos |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-17** |  |  |  |
| **Nombre del caso de uso:** |  | **Aplicar promoción a cupos disponibles** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | El administrador aplica una promoción a cupos libres de una clase y define su tarifa y vencimiento. Se permiten promociones de una en una por vuelo. **Requisitos relacionados (SRS):** RF-18 |  |  |
| **Disparador:** |  | El administrador selecciona «Editar tiquetes» y luego «Aplicar promoción» sobre un vuelo programado. |  |  |  |
| **Precondiciones:** |  | El administrador ha iniciado sesión. El vuelo está en estado Programado y tiene cupos disponibles. |  |  |  |
| **Poscondiciones:** |  | Los cupos libres recuperan tarifa base al agotarse o desactivarse; los tiquetes vendidos conservan el valor pagado. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona el vuelo y la opción «Editar tiquetes». |  | **2** | Muestra el costo actual por persona y los cupos disponibles por clase. |  |
| **3** | Selecciona «Aplicar promoción» e ingresa el valor promocional por persona, el número de cupos cubiertos y la vigencia. |  | **4** | Valida que el valor promocional sea mayor que cero y menor que el costo vigente, que los cupos no excedan los disponibles y que la vigencia sea futura. |  |
| **5** | Confirma la promoción. |  | **6** | Guarda la promoción solo para los cupos disponibles; los tiquetes vendidos conservan el valor pagado. |  |
|  |  |  | **7** | Ejecuta CU-11 para anunciar la promoción en el submódulo de noticias y registra la acción. |  |
|  |  |  | **8** | Confirma que la promoción fue aplicada. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El administrador cancela la promoción*** Selecciona «Cancelar». |  | **FA1.2** | Descarta los datos ingresados y muestra el vuelo sin cambios. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: El vuelo no tiene cupos disponibles*** Informa que no hay cupos para promocionar y no permite aplicar la promoción. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Valores inválidos (valor no menor al costo, cupos superiores a los disponibles o vigencia pasada)*** Indica los campos con error, explica la corrección y regresa al paso 3\. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 1: Un usuario sin rol administrador intenta acceder a la función*** Deniega el acceso tras validar el rol en el servidor e informa que la función no está disponible. |  |
| **Inclusiones:** |  | «include» **CU-11 · Publicar vuelo o promoción en noticias** |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-18 · Consultar dashboard administrativo**

| Caso de uso   ·   Módulo de administración |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-18** |  |  |  |
| **Nombre del caso de uso:** |  | **Consultar dashboard administrativo** |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Presenta resumen operativo y accesos rápidos. |  |  |  |
| **Disparador:** |  | El administrador abre /admin/dashboard. |  |  |  |
| **Precondiciones:** |  | La cuenta está activa y tiene rol administrador. |  |  |  |
| **Poscondiciones:** |  | Se muestran indicadores y accesos autorizados. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **1** | El actor inicia la operación. |  | **2** | El sistema valida sesión, permisos y datos necesarios. |  |
| **3** | El actor confirma los datos válidos. |  | **4** | El sistema persiste la operación y muestra su resultado. |  |
| **Excepciones** |  |  |  |  |  |
|  |  |  | **EX1.1** | Si falla la validación o el servicio requerido, informa el motivo y no guarda cambios parciales. |  |
| **Requisitos relacionados:** |  | SRS RF-55 |  |  |  |
| **Prioridad:** |  | **Media** |  |  |  |

# **Descripción del caso de uso   CU-19 · Gestionar imágenes de destinos**

| Caso de uso   ·   Módulo de administración |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-19** |  |  |  |
| **Nombre del caso de uso:** |  | **Gestionar imágenes de destinos** |  |  |  |
| **Actores:** |  | **Administrador** |  |  |  |
| **Descripción:** |  | Permite asociar, reemplazar o quitar la imagen de cada ciudad del catálogo; no modifica datos de ciudades, aeropuertos ni rutas. |  |  |  |
| **Disparador:** |  | El administrador abre /admin/configuracion/destinos. |  |  |  |
| **Precondiciones:** |  | La ciudad pertenece al catálogo y el actor tiene permiso. |  |  |  |
| **Poscondiciones:** |  | La referencia de imagen queda asociada a la ciudad. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **1** | El actor inicia la operación. |  | **2** | El sistema valida sesión, permisos y datos necesarios. |  |
| **3** | El actor confirma los datos válidos. |  | **4** | El sistema persiste la operación y muestra su resultado. |  |
| **Excepciones** |  |  |  |  |  |
|  |  |  | **EX1.1** | Si falla la validación o el servicio requerido, informa el motivo y no guarda cambios parciales. |  |
| **Requisitos relacionados:** |  | SRS RF-55 |  |  |  |
| **Prioridad:** |  | **Media** |  |  |  |

# **Descripción del caso de uso   CU-20 · Reservar tiquetes**

| Caso de uso   ·   Módulo de compra y reserva de tiquetes |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-20** |  |  |  |
| **Nombre del caso de uso:** |  | **Reservar tiquetes** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | El cliente crea una reserva con viajeros, clase y trayecto. Cada tramo puede ser directo o tener una escala; se retienen cupos hasta el vencimiento. **Requisitos relacionados (SRS):** RF-19, RF-23 a RF-29, RF-52, RF-56 |  |  |
| **Disparador:** |  | El cliente selecciona «Reservar» sobre un vuelo, desde los resultados de búsqueda o la navegación principal. |  |  |  |
| **Precondiciones:** |  | El actor ha iniciado sesión con rol Cliente (el root y el administrador no pueden reservar). El vuelo está en estado Programado y tiene cupos disponibles en la clase deseada. |  |  |  |
| **Poscondiciones:** |  | Se crea reserva_compra de tipo RESERVA, se asignan sillas y se retienen cupos. Vence como máximo en 24 horas o una hora antes de la salida más próxima. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona «Reservar» sobre el vuelo deseado. |  | **2** | Verifica el rol del usuario y la disponibilidad de cupos, y solicita la cantidad de tiquetes, la clase de servicio (primera o económica) y el tipo de trayecto (único o completo). |  |
| **3** | Indica la cantidad de tiquetes (máximo 5), la clase de servicio y el tipo de trayecto. |  | **4** | Valida que la suma de compras y reservas vigentes del cliente en el vuelo no supere 5 tiquetes y que existan cupos suficientes en la clase elegida. |  |
|  |  |  | **5** | Muestra el formulario de datos de cada viajero (documento, nombres, apellidos, fecha de nacimiento, género, teléfono, correo electrónico, y nombre y teléfono de un contacto), todos obligatorios. |  |
| **6** | Diligencia los datos de todos los viajeros y confirma la reserva. |  | **7** | Valida que los datos estén completos, que ningún documento se repita en el vuelo y que los menores viajen con al menos un adulto. |  |
|  |  |  | **8** | Retiene los cupos de forma atómica, asigna las sillas (CU-35) y calcula el vencimiento de la reserva. |  |
|  |  |  | **9** | Genera el código de reserva y muestra el resumen con la fecha y hora de vencimiento. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente elige el trayecto completo (origen–destino–origen)*** Selecciona además el vuelo de regreso. |  | **FA1.2** | Aplica las validaciones de cupos, límite de tiquetes y sillas de forma independiente en cada uno de los dos vuelos. |  |
| **FA2.1** | ***FA2 · Paso 6: El cliente desiste de la reserva*** Selecciona «Cancelar». |  | **FA2.2** | Descarta los datos ingresados y no retiene cupos. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 1: Visitante sin sesión iniciada*** Solicita registrarse (CU-01) o iniciar sesión (CU-02) antes de continuar con la reserva o la compra. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 2: Rol no autorizado (root o administrador)*** Rechaza la operación e informa que el root y el administrador no pueden reservar ni comprar tiquetes con ese rol (RF-08). |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 4: Se supera el límite de 5 tiquetes por vuelo*** Rechaza la cantidad solicitada, informa cuántos tiquetes puede aún reservar o comprar en ese vuelo y regresa al paso 3\. |  |
|  |  |  | **EX4.1** | ***EX4 · Paso 4: Cupos insuficientes en la clase elegida (incluida la concurrencia)*** Informa los cupos disponibles de la clase, no retiene ninguno y regresa al paso 3\. |  |
|  |  |  | **EX5.1** | ***EX5 · Paso 7: Viajero duplicado en el vuelo*** Rechaza los datos, indica el documento repetido (un viajero no puede aparecer dos veces en el mismo vuelo) y regresa al formulario de viajeros. |  |
|  |  |  | **EX6.1** | ***EX6 · Paso 7: Menor de edad sin un viajero adulto*** Rechaza los datos e informa que los menores de 18 años no pueden ser viajeros únicos: debe incluirse al menos un adulto en el mismo vuelo. |  |
| **Inclusiones:** |  | «include» **CU-35 · Asignar silla inicial** |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-21 · Comprar tiquetes**

| Caso de uso   ·   Módulo de compra y reserva de tiquetes |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-21** |  |  |  |
| **Nombre del caso de uso:** |  | **Comprar tiquetes** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | El cliente inicia la compra desde un vuelo. El flujo compartido registra viajeros y crea una reserva persistida; al pagarla se convierte en compra. No existe entidad carrito independiente. **Requisitos relacionados (SRS):** RF-21 a RF-30, RF-52, RF-54, RF-56 |  |  |
| **Disparador:** |  | El cliente selecciona «Comprar» sobre un vuelo, desde los resultados de búsqueda o la navegación principal. |  |  |  |
| **Precondiciones:** |  | El actor ha iniciado sesión con rol Cliente (el root y el administrador no pueden comprar). El vuelo está en estado Programado y tiene cupos disponibles en la clase deseada. |  |  |  |
| **Poscondiciones:** |  | La reserva queda COMPRA/PAGADA con viajeros, sillas y valores; el pago se registra y se encolan correos de confirmación. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona «Comprar» sobre el vuelo deseado. |  | **2** | Verifica el rol del usuario y la disponibilidad de cupos, y solicita la cantidad de tiquetes, la clase de servicio (primera o económica) y el tipo de trayecto (único o completo). |  |
| **3** | Indica la cantidad de tiquetes (máximo 5), la clase de servicio y el tipo de trayecto. |  | **4** | Valida que la suma de compras y reservas vigentes del cliente en el vuelo no supere 5 tiquetes y que existan cupos suficientes en la clase elegida. |  |
|  |  |  | **5** | Muestra el formulario de datos de cada viajero (documento, nombres, apellidos, fecha de nacimiento, género, teléfono, correo electrónico, y nombre y teléfono de un contacto), todos obligatorios. |  |
| **6** | Diligencia los datos de los viajeros y confirma la creación de la reserva. |  | **7** | Valida que ningún documento se repita en el vuelo y que los menores viajen con al menos un adulto. |  |
|  |  |  | **8** | Crea una reserva persistida, asigna sillas y retiene cupos hasta 24 horas o una hora antes de la salida más próxima. |  |
| **9** | Revisa la reserva y continúa a la pasarela para pagarla. |  | **10** | Muestra los términos y condiciones de compra, cancelación y reintegro, y solicita elegir el medio de pago (saldo o tarjeta registrada). |  |
| **11** | Acepta los términos, elige el medio de pago y confirma. |  | **12** | Ejecuta CU-30 para procesar el pago. |  |
|  |  |  | **13** | Confirma la compra, vende los cupos y asigna las sillas de forma aleatoria dentro de la clase elegida (CU-35). |  |
|  |  |  | **14** | Genera el código de reserva, lo envía por correo electrónico a todos los viajeros y muestra la confirmación. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente elige el trayecto completo (origen–destino–origen)*** Selecciona además el vuelo de regreso. |  | **FA1.2** | Aplica las validaciones de cupos, límite de tiquetes y sillas de forma independiente en cada uno de los dos vuelos. |  |
| **FA2.1** | ***FA2 · Paso 9: El cliente cambia los viajeros antes del pago*** Cancela la reserva y crea otra con los datos corregidos. |  | **FA2.2** | Vuelve a validar las reglas, recalcula el total, actualiza la retención de cupos y regresa al paso 9\. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 1: Visitante sin sesión iniciada*** Solicita registrarse (CU-01) o iniciar sesión (CU-02) antes de continuar con la reserva o la compra. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 2: Rol no autorizado (root o administrador)*** Rechaza la operación e informa que el root y el administrador no pueden reservar ni comprar tiquetes con ese rol (RF-08). |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 4: Se supera el límite de 5 tiquetes por vuelo*** Rechaza la cantidad solicitada, informa cuántos tiquetes puede aún reservar o comprar en ese vuelo y regresa al paso 3\. |  |
|  |  |  | **EX4.1** | ***EX4 · Paso 4: Cupos insuficientes en la clase elegida (incluida la concurrencia)*** Informa los cupos disponibles de la clase, no retiene ninguno y regresa al paso 3\. |  |
|  |  |  | **EX5.1** | ***EX5 · Paso 7: Viajero duplicado en el vuelo*** Rechaza los datos, indica el documento repetido (un viajero no puede aparecer dos veces en el mismo vuelo) y regresa al formulario de viajeros. |  |
|  |  |  | **EX6.1** | ***EX6 · Paso 7: Menor de edad sin un viajero adulto*** Rechaza los datos e informa que los menores de 18 años no pueden ser viajeros únicos: debe incluirse al menos un adulto en el mismo vuelo. |  |
|  |  |  | **EX7.1** | ***EX7 · Paso 11: Venció el tiempo de retención de los cupos*** Informa que los cupos fueron liberados y que debe iniciar nuevamente la compra. |  |
|  |  |  | **EX8.1** | ***EX8 · Paso 12: El pago es rechazado (saldo o tarjeta insuficiente)*** Rechaza la compra, libera los cupos retenidos e informa el motivo. |  |
|  |  |  | **EX9.1** | ***EX9 · Paso 14: Falla el servicio de correo electrónico*** Mantiene la compra, registra el envío pendiente y lo reintenta; el código puede consultarse en «Mis compras y reservas». |  |
| **Inclusiones:** |  | «include» **CU-30 · Pagar reserva** «include» **CU-35 · Asignar silla inicial** |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-22 · Convertir reserva en compra**

| Caso de uso   ·   Módulo de compra y reserva de tiquetes |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-22** |  |  |  |
| **Nombre del caso de uso:** |  | **Convertir reserva en compra** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | El cliente paga una reserva propia vigente desde la pasarela segura. La operación conserva sus tiquetes y sillas. **Requisitos relacionados (SRS):** RF-33, RF-30, RF-37 |  |  |
| **Disparador:** |  | El cliente selecciona «Pagar reserva» en «Mis compras y reservas». |  |  |  |
| **Precondiciones:** |  | El cliente autenticado es propietario de la reserva, que sigue vigente y se autoriza mediante contexto firmado. |  |  |
| **Poscondiciones:** |  | La reserva pasa a COMPRA/PAGADA; los tiquetes y sillas no se reasignan y pago y movimiento financiero usan la misma referencia cuando hay movimiento. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona una reserva vigente y la opción «Pagar reserva». |  | **2** | Muestra el detalle de la reserva (vuelo, viajeros, sillas, valor total y vencimiento) y los términos y condiciones. |  |
| **3** | Acepta los términos, elige el medio de pago y confirma. |  | **4** | Ejecuta CU-30 para procesar el pago. |  |
|  |  |  | **5** | Convierte la reserva en compra y conserva los cupos y las sillas asignados. |  |
|  |  |  | **6** | Envía por correo electrónico el código de reserva a todos los viajeros y muestra la confirmación. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente desiste del pago*** Selecciona «Volver». |  | **FA1.2** | Mantiene la reserva vigente hasta su vencimiento. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: La reserva ya venció o fue cancelada*** Informa que la reserva ya no está vigente y que sus cupos pueden haber sido liberados; sugiere realizar una nueva búsqueda. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: El pago es rechazado*** Informa el motivo y mantiene la reserva vigente hasta su vencimiento. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 6: Falla el servicio de correo electrónico*** Mantiene la compra, registra el envío pendiente y lo reintenta. |  |
| **Inclusiones:** |  | «include» **CU-30 · Pagar reserva** |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-23 · Cancelar compra**

| Caso de uso   ·   Módulo de compra y reserva de tiquetes |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-23** |  |  |  |
| **Nombre del caso de uso:** |  | **Cancelar compra** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Permite al cliente cancelar una compra hasta 1 hora antes de la salida del vuelo; el sistema reintegra el dinero, libera los cupos y marca la compra como Cancelada. **Requisitos relacionados (SRS):** RF-31, RF-38, RNF-14 |  |  |  |
| **Disparador:** |  | El cliente selecciona «Cancelar compra» en «Mis compras y reservas». |  |  |  |
| **Precondiciones:** |  | La compra pertenece al cliente, todos sus vuelos están PROGRAMADO, no existe check-in y falta al menos una hora para cada salida. |  |  |
| **Poscondiciones:** |  | Se cancelan los tiquetes y se acredita a la cuenta financiera el valor pagado, con movimiento asociado. No se permite doble reintegro. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la compra que desea cancelar. |  | **2** | Verifica que falte al menos 1 hora para la salida del vuelo y muestra el detalle de la compra y el valor que será reintegrado. |  |
| **3** | Confirma la cancelación. |  | **4** | Cambia el estado de la compra a Cancelada y libera sus cupos y sillas. |  |
|  |  |  | **5** | Ejecuta CU-31 para reintegrar el dinero. |  |
|  |  |  | **6** | Confirma la cancelación e informa el valor reintegrado y el nuevo saldo. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente desiste de la cancelación*** Selecciona «Volver». |  | **FA1.2** | Mantiene la compra sin cambios. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: Faltan menos de 60 minutos para la salida del vuelo*** No permite la cancelación e informa que el plazo máximo es 1 hora antes del vuelo. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 2: La compra ya está cancelada o el vuelo ya se realizó*** Rechaza la operación e informa el estado actual de la compra. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 5: Falla el reintegro*** Revierte la cancelación (todo o nada), informa el error y mantiene la compra activa. |  |
| **Inclusiones:** |  | «include» **CU-31 · Reintegrar dinero** |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-24 · Cancelar reserva**

| Caso de uso   ·   Módulo de compra y reserva de tiquetes |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-24** |  |  |  |
| **Nombre del caso de uso:** |  | **Cancelar reserva** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Permite al cliente cancelar una reserva mientras esté vigente (hasta 24 horas); el sistema libera los cupos retenidos. **Requisitos relacionados (SRS):** RF-32, RNF-13 |  |  |  |
| **Disparador:** |  | El cliente selecciona «Cancelar reserva» en «Mis compras y reservas». |  |  |  |
| **Precondiciones:** |  | El cliente ha iniciado sesión. La reserva está Vigente. |  |  |  |
| **Poscondiciones:** |  | La reserva queda en estado Cancelada. Los cupos y las sillas retenidos quedan libres. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la reserva vigente que desea cancelar. |  | **2** | Muestra el detalle de la reserva y solicita confirmación. |  |
| **3** | Confirma la cancelación. |  | **4** | Cambia el estado de la reserva a Cancelada y libera los cupos y las sillas. |  |
|  |  |  | **5** | Registra la acción y confirma la cancelación. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente desiste de la cancelación*** Selecciona «Volver». |  | **FA1.2** | Mantiene la reserva vigente. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: La reserva ya venció o fue convertida en compra*** Informa que la reserva ya no está vigente; si fue comprada, indica que debe cancelarla como compra (CU-23). |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-25 · Consultar histórico de compras**

| Caso de uso   ·   Módulo de compra y reserva de tiquetes |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-25** |  |  |  |
| **Nombre del caso de uso:** |  | **Consultar histórico de compras** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | El cliente consulta sus reservas en /mis-reservas y sus tiquetes comprados en /mis-vuelos, con estados, tramos, sillas, valor y acciones disponibles según cada registro. **Requisitos relacionados (SRS):** RF-34 |  |  |
| **Disparador:** |  | El cliente selecciona «Mis compras y reservas». |  |  |  |
| **Precondiciones:** |  | El cliente ha iniciado sesión. |  |  |  |
| **Poscondiciones:** |  | El cliente visualiza sus compras y reservas con su estado actual. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Mis compras y reservas». |  | **2** | Muestra el listado de compras realizadas y canceladas (fecha, vuelo, viajeros, valor y estado) y las reservas vigentes. |  |
| **3** | Aplica, si lo desea, filtros por estado, fecha o vuelo. |  | **4** | Muestra los registros que cumplen los filtros. |  |
| **5** | Selecciona una compra o reserva. |  | **6** | Muestra el detalle: viajeros, clase, sillas, código de reserva, valor pagado y las acciones disponibles según su estado (pagar, cancelar, check-in o cambio de silla). |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 2: El cliente aún no tiene compras ni reservas*** Informa que no hay registros e invita a buscar vuelos (CU-40). |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: Error al consultar la información*** Informa el problema con un mensaje claro y permite reintentar la consulta. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-26 · Liberar reservas vencidas**

| Caso de uso   ·   Módulo de compra y reserva de tiquetes |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-26** |  |  |  |
| **Nombre del caso de uso:** |  | **Liberar reservas vencidas** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Planificador de tareas** |  |  |  |
| **Descripción:** |  | Una tarea cron expira reservas vencidas y procesa la cola de correos pendientes. **Requisitos relacionados (SRS):** RF-20, RF-30, RNF-06, RNF-17 |  |  |
| **Disparador:** |  | El endpoint protegido /api/cron/limpieza-operaciones procesa la limpieza cuando es invocado con CRON_SECRET; la periodicidad depende del planificador del despliegue. |  |  |
| **Precondiciones:** |  | Existen reservas Vigentes cuyo plazo de vigencia ya venció. |  |  |  |
| **Poscondiciones:** |  | Las reservas vencidas liberan cupos. Los mensajes no entregados permanecen en cola con hasta cinco intentos. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | El endpoint de limpieza inicia el procesamiento de vencimientos y notificaciones pendientes. |  | **2** | Identifica las reservas Vigentes cuyo vencimiento ya transcurrió. |  |
|  |  |  | **3** | Marca cada reserva como Expirada. |  |
|  |  |  | **4** | Libera los cupos y las sillas retenidos por cada reserva. |  |
|  |  |  | **5** | Registra la operación en el registro de actividad. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 2: No hay reservas vencidas*** Finaliza la verificación sin realizar cambios. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Falla la liberación de una reserva*** Revierte esa reserva, registra el error, la reintenta en la siguiente ejecución y continúa con las demás. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-27 · Reanudar intención de reserva**

| Caso de uso   ·   Módulo de reserva y compra |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-27** |  |  |  |
| **Nombre del caso de uso:** |  | **Reanudar intención de reserva** |  |  |  |
| **Actores:** |  | **Visitante, Cliente** |  |  |  |
| **Descripción:** |  | Recupera una intención temporal después de iniciar sesión o verificar el correo. |  |  |  |
| **Disparador:** |  | El visitante elige reservar y debe autenticarse. |  |  |  |
| **Precondiciones:** |  | La intención visitante firmada sigue vigente. |  |  |  |
| **Poscondiciones:** |  | Se recuperan vuelos y viajeros; los cupos se retienen solo al crear la reserva autenticada. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **1** | El actor inicia la operación. |  | **2** | El sistema valida sesión, permisos y datos necesarios. |  |
| **3** | El actor confirma los datos válidos. |  | **4** | El sistema persiste la operación y muestra su resultado. |  |
| **Excepciones** |  |  |  |  |  |
|  |  |  | **EX1.1** | Si falla la validación o el servicio requerido, informa el motivo y no guarda cambios parciales. |  |
| **Requisitos relacionados:** |  | SRS RF-54 |  |  |  |
| **Prioridad:** |  | **Media** |  |  |  |

# **Descripción del caso de uso   CU-28 · Gestionar tarjetas**

| Caso de uso   ·   Módulo de gestión financiera |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-28** |  |  |  |
| **Nombre del caso de uso:** |  | **Gestionar tarjetas** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Permite registrar y eliminar tarjetas guardando token HMAC, franquicia, titular, tipo, vencimiento y últimos cuatro dígitos, sin almacenar PAN ni CVV. **Requisitos relacionados (SRS):** RF-35, RNF-10 |  |  |
| **Disparador:** |  | El cliente selecciona «Gestión financiera» y luego «Tarjetas». |  |  |  |
| **Precondiciones:** |  | El cliente ha iniciado sesión. |  |  |  |
| **Poscondiciones:** |  | La tarjeta queda asociada al cliente y disponible para recargas y pagos. El número completo no se puede recuperar del token. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona «Gestión financiera» y luego «Tarjetas». |  | **2** | Muestra las tarjetas registradas (últimos cuatro dígitos) y la opción «Agregar tarjeta». |  |
| **3** | Selecciona «Agregar tarjeta» e ingresa el tipo (crédito o débito), el titular, el número y el vencimiento. |  | **4** | Valida el formato del número, el tipo de tarjeta y que no esté vencida. |  |
|  |  |  | **5** | Almacena la tarjeta creando un token HMAC y guardando franquicia y últimos cuatro, sin guardar el CVV, y registra la acción. |  |
|  |  |  | **6** | Muestra la tarjeta agregada con sus últimos cuatro dígitos. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente revisa sus tarjetas*** Conserva el medio o decide eliminarlo. |  | **FA1.2** | Mantiene la tarjeta registrada sin cambios. |  |
| **FA2.1** | ***FA2 · Paso 3: El cliente elimina una tarjeta*** Selecciona «Eliminar» sobre una tarjeta y confirma. |  | **FA2.2** | Elimina la tarjeta y deja de ofrecerla como medio de pago. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Número con formato inválido, tarjeta vencida o datos incompletos*** Indica el campo con error y regresa al paso 3 sin almacenar la tarjeta. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-29 · Gestionar saldo**

| Caso de uso   ·   Módulo de gestión financiera |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-29** |  |  |  |
| **Nombre del caso de uso:** |  | **Gestionar saldo** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Permite consultar saldo y movimientos y recargar con una tarjeta registrada. Cada recarga genera pago y movimiento RECARGA con referencia. **Requisitos relacionados (SRS):** RF-36 |  |  |
| **Disparador:** |  | El cliente selecciona «Gestión financiera» y luego «Saldo». |  |  |  |
| **Precondiciones:** |  | El cliente autenticado tiene cuenta financiera; para recargar requiere una tarjeta registrada. |  |  |
| **Poscondiciones:** |  | El cliente visualiza su saldo y sus movimientos actualizados. Si agregó saldo, el saldo aumenta y queda un movimiento de recarga que no puede modificarse. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona «Gestión financiera» y luego «Saldo». |  | **2** | Muestra el saldo actual y los movimientos (fecha, tipo, valor y referencia). |  |
| **3** | Aplica, si lo desea, filtros por fecha o tipo de movimiento. |  | **4** | Muestra los movimientos que cumplen los filtros. |  |
| **5** | Selecciona «Agregar saldo», ingresa el valor y elige una tarjeta registrada. |  | **6** | Valida que el valor sea mayor que cero y que la tarjeta sea válida. |  |
|  |  |  | **7** | Acredita el valor al saldo de forma atómica y registra el movimiento de recarga. |  |
|  |  |  | **8** | Muestra el nuevo saldo. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 5: El cliente solo consulta su saldo*** Sale de la pantalla sin agregar saldo. |  | **FA1.2** | Conserva el saldo y los movimientos sin cambios. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 5: El cliente no tiene tarjetas registradas*** Informa que debe registrar una tarjeta y lo dirige a la gestión de tarjetas (CU-28). |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 6: El valor ingresado no es válido*** Indica que el valor debe ser un número mayor que cero y regresa al paso 5\. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 7: La tarjeta es rechazada o falla la operación*** Revierte la operación (todo o nada), no modifica el saldo e informa el motivo. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-30 · Pagar reserva**

| Caso de uso   ·   Módulo de gestión financiera |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-30** |  |  |  |
| **Nombre del caso de uso:** |  | **Pagar reserva** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Procesa pagos de reservas con saldo o tarjeta registrada mediante autorización simulada. Los pagos aceptados se guardan en pago y movimiento_financiero con la misma referencia. **Requisitos relacionados (SRS):** RF-37, RNF-10, RNF-14 |  |  |
| **Disparador:** |  | El cliente confirma el pago en la compra (CU-21) o en la conversión de una reserva (CU-22). |  |  |  |
| **Precondiciones:** |  | El cliente ha iniciado sesión. Existe una reserva vigente pendiente de pago, con cupos retenidos. |  |  |  |
| **Poscondiciones:** |  | La reserva se convierte en compra; el pago queda contabilizado. Solo se debita el saldo cuando se elige saldo y no se contacta un procesador bancario. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Elige el medio de pago: saldo o tarjeta registrada. |  | **2** | Calcula el valor total (con las promociones vigentes aplicadas) y verifica los fondos o la validez de la tarjeta. |  |
| **3** | Confirma el pago. |  | **4** | Ejecuta el débito de forma atómica a través del módulo de gestión financiera. |  |
|  |  |  | **5** | Registra el movimiento (fecha, tipo, valor y referencia) y devuelve el resultado al caso de uso que lo invocó. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 1: El cliente necesita agregar saldo antes de pagar*** Selecciona «Agregar saldo». |  | **FA1.2** | Abre la gestión de saldo (CU-29) y, al terminar, regresa al paso 1 con el saldo actualizado. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: Saldo insuficiente*** Informa que el saldo no alcanza, sugiere agregar saldo o usar una tarjeta, rechaza la compra y mantiene la reserva vigente hasta su vencimiento. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: La tarjeta es rechazada o falla la operación*** Revierte la operación (todo o nada), no modifica ningún dato financiero, rechaza la compra y mantiene la reserva vigente hasta su vencimiento. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-31 · Reintegrar dinero**

| Caso de uso   ·   Módulo de gestión financiera |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-31** |  |  |  |
| **Nombre del caso de uso:** |  | **Reintegrar dinero** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Devuelve al cliente el valor pagado cuando se cancela una compra, o cuando se cancela un vuelo y el pasajero opta por el reintegro, acreditándolo a su saldo y registrando el movimiento. **Requisitos relacionados (SRS):** RF-38, RNF-13, RNF-14 |  |  |  |
| **Disparador:** |  | La cancelación de una compra (CU-23) o la elección de reintegro por vuelo cancelado (CU-14) solicita el reintegro. |  |  |  |
| **Precondiciones:** |  | Existe una compra o un tiquete pagado, elegible para reintegro y aún no reintegrado. La cuenta financiera del cliente está activa. |  |  |  |
| **Poscondiciones:** |  | El reintegro se acredita al saldo de la cuenta financiera y genera un movimiento con referencia. No se devuelve directamente a la tarjeta. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Confirma la cancelación de la compra o elige el reintegro (desde CU-23 o CU-14). |  | **2** | Determina el valor pagado por los tiquetes afectados, sin considerar el valor actual del vuelo. |  |
|  |  |  | **3** | Acredita el valor al saldo del cliente de forma atómica. |  |
|  |  |  | **4** | Registra el movimiento de tipo reintegro con fecha, valor y referencia a la compra. |  |
|  |  |  | **5** | Informa el valor reintegrado y el saldo resultante. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El cliente solicita información del reintegro*** Consulta el saldo al que se acreditará el valor. |  | **FA1.2** | Confirma que el sistema acredita el reintegro a la cuenta financiera y registra el movimiento. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: El tiquete o la compra ya fue reintegrado*** Rechaza la operación para evitar un doble reintegro e informa el estado actual. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 3: Falla la operación financiera*** Revierte la operación (todo o nada), deja el caso de uso invocante sin cambios y lo informa al cliente. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-32 · Hacer check-in como pasajero visitante**

| Caso de uso   ·   Módulo de check-in |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-32** |  |  |  |
| **Nombre del caso de uso:** |  | **Hacer check-in como pasajero visitante** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Viajero** |  |  |  |
| **Descripción:** |  | Permite que un pasajero tercero complete el check-in sin tener cuenta: debe presentar el código de reserva y su documento, y confirmar un OTP enviado al correo registrado. Si el documento pertenece al comprador titular, el sistema exige iniciar sesión para continuar por la ruta autenticada. **Requisitos relacionados (SRS):** RF-39, RF-41, RF-44, RNF-22 |  |  |  |
| **Disparador:** |  | El viajero selecciona «Check-in» en la navegación principal. |  |  |  |
| **Precondiciones:** |  | El tiquete es de una compra PAGADA y ACTIVA, el vuelo está PROGRAMADO y está dentro de la ventana de check-in (24 horas antes hasta 60 minutos antes por defecto). |  |  |
| **Poscondiciones:** |  | Se marca el check-in, se genera token firmado para el pasabordo y se encola el correo; la silla ya no se puede cambiar. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | El pasajero ingresa el código de reserva y su número de documento. |  | **2** | Valida que el código identifique una compra pagada y activa con un tiquete del documento ingresado. |  |
| **3** | Si es pasajero tercero, solicita el OTP para el correo registrado del pasajero; si el documento coincide con el comprador titular, redirige al inicio de sesión. |  | **4** | Valida el OTP de seis dígitos y su expiración de 15 minutos, vuelve a verificar compra, vuelo y ventana, registra el check-in y bloquea los cambios de silla. |  |
|  |  |  | **5** | Genera el token del pasabordo, intenta enviar inmediatamente el correo con el PDF adjunto y conserva la notificación en outbox si se requiere reintento. |  |
|  |  |  | **6** | Muestra la confirmación y el enlace de descarga del pasabordo. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El viajero desea cambiar o confirmar su silla antes del check-in*** Selecciona «Cambiar o confirmar silla». |  | **FA1.2** | Presenta el mapa de sillas (CU-36) y, al terminar, regresa al paso 3\. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: El código no existe o el documento no pertenece a un viajero con compra vigente en el vuelo*** Informa que no hay un tiquete comprado asociado y solicita verificar los datos. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 2: El tiquete corresponde a una reserva sin pagar*** Informa que el check-in aplica solo a tiquetes comprados y que la reserva debe pagarse primero (CU-22). |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 2: El vuelo está cancelado*** Informa la cancelación y remite al cliente a elegir reintegro o reubicación (CU-14). |  |
|  |  |  | **EX4.1** | ***EX4 · Paso 4: La ventana de check-in no está abierta*** Informa las fechas y horas en que el check-in estará disponible o en que cerró. |  |
| **Inclusiones:** |  | «include» **CU-34 · Generar y enviar pasabordo** |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-33 · Hacer check-in desde la cuenta del cliente**

| Caso de uso   ·   Módulo de check-in |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-33** |  |  |  |
| **Nombre del caso de uso:** |  | **Hacer check-in desde la cuenta del cliente** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Permite que el cliente autenticado gestione el check-in de los tiquetes de compras asociadas a su cuenta. La búsqueda se puede filtrar por código de reserva o documento; se exige el código de reserva al confirmar. **Requisitos relacionados (SRS):** RF-40, RF-41, RF-44, RNF-22 |  |  |  |
| **Disparador:** |  | El cliente selecciona «Check-in» sobre una compra en «Mis compras y reservas». |  |  |  |
| **Precondiciones:** |  | El cliente ha iniciado sesión. La compra incluye tiquetes de un vuelo no cancelado, con check-in pendiente. La ventana de check-in del vuelo está abierta. |  |  |  |
| **Poscondiciones:** |  | Los tiquetes seleccionados quedan con check-in realizado y sus sillas bloqueadas para cambios. Se genera un PDF por pasajero, se envía a su correo como adjunto con enlace firmado, y la pantalla permite descargarlo. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la compra y la opción «Check-in». |  | **2** | Muestra los tiquetes de la compra con check-in pendiente y autocompleta los datos de los viajeros que son usuarios registrados. |  |
| **3** | Selecciona los tiquetes elegibles e ingresa el código de reserva requerido para confirmar. |  | **4** | Verifica la propiedad, el código de reserva, la ventana y el estado de cada tiquete; registra el check-in y bloquea los cambios de silla. |  |
|  |  |  | **5** | Ejecuta CU-34 por cada viajero para generar y enviar su pasabordo. |  |
|  |  |  | **6** | Muestra la confirmación con los pasabordos disponibles para descarga. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El viajero desea cambiar o confirmar su silla antes del check-in*** Selecciona «Cambiar o confirmar silla». |  | **FA1.2** | Presenta el mapa de sillas (CU-36) y, al terminar, regresa al paso 3\. |  |
|  |  |  | **FA2.1** | ***FA2 · Paso 2: El pasajero ya completó el check-in visitante*** Lo muestra como completado y ofrece descargar su pasabordo sin repetir el check-in. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: La compra no tiene tiquetes disponibles para check-in*** Informa que el check-in aplica solo a tiquetes comprados con check-in pendiente. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 2: El vuelo está cancelado*** Informa la cancelación y dirige al cliente a elegir reintegro o reubicación (CU-14). |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 4: La ventana de check-in no está abierta*** Informa las fechas y horas en que el check-in estará disponible o en que cerró. |  |
| **Inclusiones:** |  | «include» **CU-34 · Generar y enviar pasabordo** |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-34 · Generar y enviar pasabordo**

| Caso de uso   ·   Módulo de check-in |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-34** |  |  |  |
| **Nombre del caso de uso:** |  | **Generar y enviar pasabordo** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Viajero** |  |  |  |
| **Descripción:** |  | Genera dinámicamente el pasabordo PDF mediante el endpoint protegido con token firmado. El correo individual de cada pasajero incluye el PDF adjunto y el enlace de descarga; el envío se intenta inmediatamente y la outbox persistida queda como respaldo. La base de datos guarda el token, no el archivo. **Requisitos relacionados (SRS):** RF-41 |  |  |
| **Disparador:** |  | Se confirma el check-in en CU-32 o en CU-33. |  |  |  |
| **Precondiciones:** |  | El tiquete tiene el check-in confirmado. El generador de PDF y el servicio de correo electrónico están disponibles. |  |  |  |
| **Poscondiciones:** |  | Existe un PDF con el viajero, el vuelo, la fecha y hora, el origen y destino, la clase, la silla y el código de reserva. El pasabordo fue enviado al correo del viajero y está disponible para descarga. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Confirma el check-in (CU-32 o CU-33). |  | **2** | Reúne los datos del viajero, del vuelo y de la silla asignada. |  |
|  |  |  | **3** | Genera el PDF del pasabordo con viajero, vuelo, fecha y hora, origen y destino, clase, silla y código de reserva. |  |
|  |  |  | **4** | Intenta enviar inmediatamente el correo individual al pasajero con el PDF adjunto y el enlace firmado; si la entrega falla, deja la notificación en la outbox. |  |
|  |  |  | **5** | Habilita la descarga del pasabordo en la pantalla de confirmación. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 5: El viajero descarga el pasabordo*** Selecciona «Descargar pasabordo». |  | **FA1.2** | Genera el PDF de forma dinámica y lo entrega por el endpoint protegido. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 3: Falla el generador de PDF*** Mantiene el check-in realizado, informa que el pasabordo no pudo generarse y permite reintentar la generación. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Falla el servicio de correo electrónico*** Mantiene el pasabordo disponible para descarga, registra el envío pendiente y lo reintenta. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-35 · Asignar silla inicial**

| Caso de uso   ·   Módulo de cambio o confirmación de silla |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-35** |  |  |  |
| **Nombre del caso de uso:** |  | **Asignar silla inicial** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Asigna de forma aleatoria una silla libre a cada viajero, dentro del rango de la clase elegida, al momento de la compra, la reserva o la reubicación. **Requisitos relacionados (SRS):** RF-42, RF-27, RF-29, RNF-14 |  |  |  |
| **Disparador:** |  | La creación de una reserva asigna una silla libre de la clase elegida. El pago posterior conserva la asignación. |  |  |
| **Precondiciones:** |  | El cliente eligió la clase de servicio de cada tiquete. Existen sillas libres en la clase elegida del vuelo. |  |  |  |
| **Poscondiciones:** |  | Cada viajero tiene asignada una silla única y libre del vuelo, dentro del rango de su clase. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Confirma la reserva, la compra o la reubicación indicando la clase de servicio. |  | **2** | Determina el rango de sillas según el tipo de vuelo: nacional (1–25 primera clase, 26–150 económica) o internacional (1–50 primera clase, 51–250 económica). |  |
|  |  |  | **3** | Selecciona de forma aleatoria una silla libre dentro del rango de la clase elegida para cada viajero. |  |
|  |  |  | **4** | Reserva las sillas de forma atómica para evitar asignaciones duplicadas por concurrencia. |  |
|  |  |  | **5** | Asocia cada silla al tiquete de su viajero. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 3: El trayecto es completo (dos vuelos)*** Asigna las sillas de forma independiente en cada uno de los dos vuelos. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 3: No quedan sillas libres en la clase elegida*** Rechaza la operación, no asigna sillas ni retiene cupos, e informa al cliente. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Otra operación tomó la misma silla al mismo tiempo*** Descarta la silla en conflicto y repite la selección aleatoria con otra silla libre. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-36 · Cambiar o confirmar silla**

| Caso de uso   ·   Módulo de cambio o confirmación de silla |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-36** |  |  |  |
| **Nombre del caso de uso:** |  | **Cambiar o confirmar silla** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Viajero**,  **Cliente** |  |  |  |
| **Descripción:** |  | Permite confirmar la silla asignada o cambiarla una sola vez por otra libre de la misma clase, mediante un mapa de sillas gráfico e interactivo. Después del check-in no se permiten cambios. **Requisitos relacionados (SRS):** RF-43, RF-44, RF-42, RNF-04 |  |  |  |
| **Disparador:** |  | El viajero o el cliente selecciona «Cambiar o confirmar silla» sobre un tiquete. |  |  |  |
| **Precondiciones:** |  | El tiquete corresponde a una compra de un vuelo que no está cancelado ni realizado. El tiquete no tiene el check-in realizado. |  |  |  |
| **Poscondiciones:** |  | El cliente confirma la silla asignada o la cambia una vez por una libre de la misma clase. Tras check-in no puede cambiarla. |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Ingresa con su código de reserva o desde «Mis compras y reservas» y selecciona «Cambiar o confirmar silla». |  | **2** | Muestra el mapa gráfico de la cabina de la clase comprada, distinguiendo las sillas libres, las ocupadas, la asignada y la seleccionada. |  |
| **3** | Selecciona una silla libre. |  | **4** | Valida que la silla esté libre, que sea de la misma clase y que el tiquete no haya usado su único cambio. |  |
| **5** | Confirma el cambio. |  | **6** | Libera la silla anterior, asigna la nueva de forma atómica y registra el cambio realizado. |  |
|  |  |  | **7** | Muestra la nueva silla y actualiza el mapa de sillas. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El viajero confirma la silla asignada*** Selecciona «Confirmar silla asignada». |  | **FA1.2** | Registra la confirmación sin contarla como cambio. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: El tiquete ya tiene el check-in realizado*** Bloquea cualquier cambio e informa que después del check-in no se permiten cambios de silla. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 2: El tiquete ya usó su único cambio de silla*** Informa que no hay más cambios disponibles y solo permite confirmar la silla actual. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 4: La silla elegida es de otra clase*** Rechaza la selección e indica que solo puede elegir sillas de la clase comprada. |  |
|  |  |  | **EX4.1** | ***EX4 · Paso 6: Otro usuario ocupó la silla al mismo tiempo*** Informa que la silla ya no está libre, actualiza el mapa y regresa al paso 3\. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-37 · Gestionar suscripción a noticias**

| Caso de uso   ·   Módulo de noticias y mensajería |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-37** |  |  |  |
| **Nombre del caso de uso:** |  | **Gestionar suscripción a noticias** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |
| **Descripción:** |  | El cliente activa o cancela su propia suscripción. El estado suscripcion_noticias.activa controla la visibilidad del catálogo de promociones. **Requisitos relacionados (SRS):** RF-45 |  |  |
| **Disparador:** |  | El usuario selecciona «Noticias» y luego «Suscribirme». |  |  |  |
| **Precondiciones:** |  | El actor inició sesión con rol Cliente. |  |  |
| **Poscondiciones:** |  | El usuario queda suscrito al sistema de noticias. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Selecciona la opción «Noticias». |  | **2** | Muestra el estado de su suscripción (no suscrito) y la opción «Suscribirme». |  |
| **3** | Selecciona «Suscribirme». |  | **4** | Registra la suscripción en el perfil del usuario. |  |
|  |  |  | **5** | Confirma la suscripción y muestra las promociones vigentes (CU-38). |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El usuario cancela su suscripción*** Selecciona «Cancelar suscripción» y confirma. |  | **FA1.2** | Desactiva la suscripción y confirma que dejará de recibir las noticias de promociones. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 1: Visitante sin sesión iniciada*** Solicita iniciar sesión (CU-02) o registrarse (CU-01), pues solo los usuarios registrados pueden suscribirse. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Falla al registrar la suscripción*** Informa el problema con un mensaje claro y permite reintentar. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-38 · Consultar promociones vigentes**

| Caso de uso   ·   Módulo de noticias y mensajería |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-38** |  |  |  |
| **Nombre del caso de uso:** |  | **Consultar promociones vigentes** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | El catálogo de promociones está disponible solo para clientes con suscripción activa. Se excluyen promociones vencidas, desactivadas o sin cupos. **Requisitos relacionados (SRS):** RF-46, RF-18 |  |  |
| **Disparador:** |  | El usuario suscrito accede a «Noticias». |  |  |  |
| **Precondiciones:** |  | El cliente inició sesión y tiene suscripcion_noticias.activa = true. |  |  |
| **Poscondiciones:** |  | El usuario visualiza las promociones y los vuelos programados vigentes. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Accede a la sección «Noticias». |  | **2** | Verifica que el usuario esté suscrito. |  |
|  |  |  | **3** | Consulta las promociones y los vuelos programados vigentes, excluyendo las promociones vencidas o sin cupos. |  |
|  |  |  | **4** | Muestra la lista con el vuelo, el valor promocional, los cupos y la vigencia. |  |
| **5** | Selecciona una promoción. |  | **6** | Muestra el detalle del vuelo con las opciones de reservar o comprar. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 6: El cliente decide reservar o comprar*** Selecciona «Reservar» o «Comprar». |  | **FA1.2** | Inicia la reserva (CU-20) o la compra (CU-21) del vuelo seleccionado. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 2: El usuario no está suscrito*** Ofrece suscribirse al sistema de noticias (CU-37) y no muestra las promociones. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 3: No hay promociones vigentes*** Informa que por ahora no hay promociones disponibles y muestra los vuelos programados. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-39 · Intercambiar mensajes con administradores**

| Caso de uso   ·   Módulo de noticias y mensajería |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-39** |  |  |  |
| **Nombre del caso de uso:** |  | **Intercambiar mensajes con administradores** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente**,  **Administrador** |  |  |  |
| **Descripción:** |  | Permite que los usuarios registrados intercambien mensajes con los administradores, quienes pueden consultar y responder las conversaciones, que quedan almacenadas. **Requisitos relacionados (SRS):** RF-47 |  |  |  |
| **Disparador:** |  | El cliente selecciona «Mensajes» y luego «Nuevo mensaje», o el administrador abre una conversación pendiente de su bandeja. |  |  |  |
| **Precondiciones:** |  | El usuario ha iniciado sesión como cliente o administrador. |  |  |  |
| **Poscondiciones:** |  | Cada mensaje queda almacenado con remitente, destinatario, texto, fecha y estado. La conversación queda visible para el cliente y para los administradores. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | (Cliente) Selecciona «Mensajes» y «Nuevo mensaje». |  | **2** | Muestra el historial de conversaciones y el formulario para escribir el mensaje. |  |
| **3** | (Cliente) Escribe el mensaje y lo envía. |  | **4** | Valida que el mensaje no esté vacío, lo almacena con remitente, destinatario, fecha y estado «No leído», y lo pone a disposición de los administradores. |  |
| **5** | (Administrador) Abre la conversación pendiente desde su bandeja. |  | **6** | Muestra la conversación completa y marca el mensaje como leído. |  |
| **7** | (Administrador) Escribe la respuesta y la envía. |  | **8** | Almacena la respuesta y la muestra en la conversación del cliente. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 1: El cliente continúa una conversación existente*** Selecciona una conversación del historial. |  | **FA1.2** | Muestra los mensajes anteriores y permite escribir un nuevo mensaje. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: El mensaje está vacío*** Indica que debe escribir un texto y regresa al paso 3\. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Falla el almacenamiento del mensaje*** Informa el problema, conserva el texto escrito y permite reintentar el envío. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-40 · Buscar vuelos**

| Caso de uso   ·   Módulo de búsqueda |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-40** |  |  |  |
| **Nombre del caso de uso:** |  | **Buscar vuelos** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Visitante**,  **Cliente** |  |  |  |
| **Descripción:** |  | Busca vuelos directos e itinerarios de hasta dos segmentos dentro de la red habilitada. Al inicio muestra vuelos futuros PROGRAMADO con cupos y filtros soportados; guarda las búsquedas. **Requisitos relacionados (SRS):** RF-48, RF-49, RF-52 |  |  |
| **Disparador:** |  | El actor accede a «Buscar vuelos» desde la navegación principal. |  |  |  |
| **Precondiciones:** |  | Existen vuelos programados en el sistema. |  |  |  |
| **Poscondiciones:** |  | El actor visualiza los vuelos que cumplen los criterios, con sus cupos y promociones. Si el actor es cliente, la búsqueda queda registrada como insumo del módulo de recomendación. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Accede a «Buscar vuelos». |  | **2** | Muestra los filtros disponibles: código de vuelo, origen, destino, fecha de salida, intervalo horario, precio mínimo y máximo y tipo de vuelo. La fecha de llegada y la duración se muestran en los resultados, no son filtros. |  |
| **3** | Ingresa uno o varios criterios y selecciona «Buscar». |  | **4** | Consulta los vuelos programados que cumplen todos los criterios ingresados. |  |
|  |  |  | **5** | Muestra los resultados con los datos del vuelo, los cupos disponibles por clase y las promociones vigentes. |  |
|  |  |  | **6** | Si el actor es cliente, registra la búsqueda (usuario, criterios y fecha). |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El actor busca sin ingresar criterios*** Selecciona «Buscar» sin completar ningún filtro. |  | **FA1.2** | Lista todos los vuelos programados con cupos disponibles. |  |
| **FA2.1** | ***FA2 · Paso 6: El cliente decide reservar o comprar un vuelo*** Selecciona «Reservar» o «Comprar» sobre un resultado. |  | **FA2.2** | Inicia la reserva (CU-20) o la compra (CU-21) del vuelo seleccionado. |  |
| **FA3.1** | ***FA3 · Paso 6: El visitante intenta reservar o comprar*** Selecciona «Reservar» o «Comprar» sobre un resultado. |  | **FA3.2** | Solicita registrarse (CU-01) o iniciar sesión (CU-02) antes de continuar. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: Ningún vuelo cumple los criterios*** Informa que no hay resultados y sugiere ampliar o modificar los criterios. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: Algún criterio tiene un formato inválido*** Indica el campo con error (por ejemplo, una fecha mal escrita o un costo no numérico) y regresa al paso 3\. |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Alta**  |  |  |  |

# **Descripción del caso de uso   CU-41 · Buscar itinerarios con una escala**

| Caso de uso   ·   Módulo de búsqueda |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-41** |  |  |  |
| **Nombre del caso de uso:** |  | **Buscar itinerarios con una escala** |  |  |  |
| **Actores:** |  | **Visitante, Cliente** |  |  |  |
| **Descripción:** |  | Combina vuelos activos en un itinerario de máximo dos segmentos. |  |  |  |
| **Disparador:** |  | La búsqueda no encuentra vuelo directo adecuado. |  |  |  |
| **Precondiciones:** |  | Hay vuelos futuros disponibles y segmentos con ciudad de conexión común. |  |  |  |
| **Poscondiciones:** |  | Se presenta conexión si cumple continuidad y tiempo configurado. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **1** | El actor inicia la operación. |  | **2** | El sistema valida sesión, permisos y datos necesarios. |  |
| **3** | El actor confirma los datos válidos. |  | **4** | El sistema persiste la operación y muestra su resultado. |  |
| **Excepciones** |  |  |  |  |  |
|  |  |  | **EX1.1** | Si falla la validación o el servicio requerido, informa el motivo y no guarda cambios parciales. |  |
| **Requisitos relacionados:** |  | SRS RF-52 |  |  |  |
| **Prioridad:** |  | **Media** |  |  |  |

# **Descripción del caso de uso   CU-42 · Recibir recomendación de vuelos**

| Caso de uso   ·   Módulo de recomendación |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-42** |  |  |  |
| **Nombre del caso de uso:** |  | **Recibir recomendación de vuelos** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Recomienda vuelos mediante reglas deterministas sobre hasta 100 búsquedas y 100 tiquetes comprados recientes; una compra pesa el doble, prioriza cuatro rutas y muestra hasta ocho vuelos. **Requisitos relacionados (SRS):** RF-50 |  |  |
| **Disparador:** |  | El cliente accede a la sección de recomendaciones. |  |  |  |
| **Precondiciones:** |  | El cliente ha iniciado sesión. |  |  |  |
| **Poscondiciones:** |  | El cliente visualiza vuelos recomendados con cupos disponibles. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Accede a la sección «Recomendados para ti». |  | **2** | Consulta el historial de compras y de búsquedas registradas del cliente. |  |
|  |  |  | **3** | Calcula la frecuencia de las rutas (origen–destino) buscadas o compradas. |  |
|  |  |  | **4** | Selecciona los vuelos programados con cupos disponibles en las rutas de mayor frecuencia. |  |
|  |  |  | **5** | Muestra los vuelos recomendados con sus datos, cupos y promociones vigentes. |  |
| **6** | Selecciona un vuelo recomendado. |  | **7** | Muestra el detalle del vuelo con las opciones de reservar o comprar. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **FA1.1** | ***FA1 · Paso 2: El cliente aún no tiene compras ni búsquedas*** Muestra los próximos vuelos programados con cupos disponibles, en lugar de recomendaciones personalizadas. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: No hay vuelos disponibles en las rutas frecuentes*** Informa que por ahora no hay recomendaciones y ofrece usar la búsqueda de vuelos (CU-40). |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-43 · Consultar al chatbot**

| Caso de uso   ·   Módulo de chatbot |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-43** |  |  |  |
| **Nombre del caso de uso:** |  | **Consultar al chatbot** |  |  |  |
| **Creado por:** |  | Christian Velásquez P. / Juan Rojas V. | **Última actualización por:** |  | Christian Velásquez P. / Juan Rojas V. |
| **Fecha de creación:** |  | 07/10/2026 | **Fecha de última actualización:** |  | 02/12/2026 |
| **Descripción del caso de uso** |  |  |  |  |  |
| **Actores:** |  | **Visitante**,  **Cliente** |  |  |  |
| **Descripción:** |  | El asistente local responde por coincidencia de palabras clave y opciones predeterminadas. Enlaza procesos del sitio, no usa IA generativa ni consulta información privada de otros usuarios. **Requisitos relacionados (SRS):** RF-51 |  |  |
| **Disparador:** |  | El actor abre la ventana del chatbot, disponible desde todas las pantallas. |  |  |  |
| **Precondiciones:** |  | La ventana del chatbot está disponible en la pantalla actual. |  |  |  |
| **Poscondiciones:** |  | El actor recibe respuesta o guía para su consulta. No se divulgaron datos personales de otros usuarios. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **1** | Abre la ventana del chatbot. |  | **2** | Muestra un saludo y las opciones frecuentes: vuelos, reservas, compras, check-in y cancelaciones. |  |
| **3** | Escribe su pregunta o selecciona una de las opciones. |  | **4** | Identifica la intención entre las predefinidas (preguntas frecuentes y guía de pasos). |  |
|  |  |  | **5** | Responde con la información solicitada o guía al actor por los pasos de búsqueda o compra, enlazando las pantallas correspondientes. |  |
| **6** | Cierra la ventana del chatbot. |  | **7** | Finaliza la conversación y conserva la ventana disponible para una nueva consulta. |  |
| **Flujos alternativos** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
| **FA1.1** | ***FA1 · Paso 3: El actor pide ayuda para comprar un tiquete*** Solicita orientación para comprar un tiquete. |  | **FA1.2** | Guía paso a paso hacia la búsqueda (CU-40) y la compra (CU-21) sin ejecutar la compra por el actor. |  |
| **Excepciones** |  |  |  |  |  |
| **No** | **Actor** |  | **No** | **Acción** |  |
|  |  |  | **EX1.1** | ***EX1 · Paso 4: No reconoce la intención de la consulta*** Informa que no entendió la pregunta y vuelve a ofrecer las opciones frecuentes. |  |
|  |  |  | **EX2.1** | ***EX2 · Paso 4: El actor solicita datos personales de otro usuario*** Rechaza la solicitud e informa que no puede mostrar esa información. |  |
|  |  |  | **EX3.1** | ***EX3 · Paso 5: Un visitante pide comprar un tiquete*** Explica que para reservar o comprar debe registrarse (CU-01) o iniciar sesión (CU-02). |  |
| **Inclusiones:** |  | Ninguna |  |  |  |
| **Prioridad:** |  |  **Media**  |  |  |  |

# **Descripción del caso de uso   CU-44 · Consultar auditoría y seguridad**

| Caso de uso   ·   Módulo de root |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-44** |  |  |  |
| **Nombre del caso de uso:** |  | **Consultar auditoría y seguridad** |  |  |  |
| **Actores:** |  | **Root** |  |  |  |
| **Descripción:** |  | Permite revisar registros de auditoría y gestionar cuentas/seguridad administrativa. |  |  |  |
| **Disparador:** |  | Root abre las secciones privilegiadas. |  |  |  |
| **Precondiciones:** |  | La sesión tiene rol Root. |  |  |  |
| **Poscondiciones:** |  | La actividad y cambios sensibles quedan registrados y solo visibles para root. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **1** | El actor inicia la operación. |  | **2** | El sistema valida sesión, permisos y datos necesarios. |  |
| **3** | El actor confirma los datos válidos. |  | **4** | El sistema persiste la operación y muestra su resultado. |  |
| **Excepciones** |  |  |  |  |  |
|  |  |  | **EX1.1** | Si falla la validación o el servicio requerido, informa el motivo y no guarda cambios parciales. |  |
| **Requisitos relacionados:** |  | SRS RF-55 |  |  |  |
| **Prioridad:** |  | **Media** |  |  |  |


# **Descripción del caso de uso   CU-45 · Consultar inicio personalizado del cliente**

| Caso de uso   ·   Módulo de navegación |  |  |  |  |  |
| ----- | :---- | :---- | ----- | :---- | :---- |
| **ID del caso de uso:** |  | **CU-45** |  |  |  |
| **Nombre del caso de uso:** |  | **Consultar inicio personalizado del cliente** |  |  |  |
| **Actores:** |  | **Cliente** |  |  |  |
| **Descripción:** |  | Muestra una bienvenida con el nombre del cliente, vuelos recomendados y accesos a sus módulos. **Requisitos relacionados (SRS):** RF-57 |  |  |  |
| **Disparador:** |  | El cliente autenticado accede a la ruta raíz /. |  |  |  |
| **Precondiciones:** |  | El actor tiene sesión activa con rol Cliente. |  |  |  |
| **Poscondiciones:** |  | Se visualiza el panel autenticado y no la experiencia pública de visitante. |  |  |  |
| **Flujo Normal** |  |  |  |  |  |
| **1** | El cliente abre la página inicial. |  | **2** | El sistema valida la sesión y rol. |  |
| **3** | — |  | **4** | Presenta bienvenida, vuelos recomendados, búsqueda, reservas, vuelos, finanzas, noticias y soporte. |  |
| **Excepciones** |  |  |  |  |  |
|  |  |  | **EX1.1** | Si la sesión expiró, presenta la experiencia pública e invita a iniciar sesión. |  |
| **Requisitos relacionados:** |  | SRS RF-57 |  |  |  |
| **Prioridad:** |  | **Alta** |  |  |  |

