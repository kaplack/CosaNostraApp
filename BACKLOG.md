# CosaNostraApp Backlog

## Estado Actual: MVP operativo para piloto local

Objetivo: operar pedidos reales de una pizzeria pequena, manteniendo pedidos sin registro, pagos manuales y constructor visual de pizzas personalizadas.

## Contexto de Producto / Continuidad

Estoy trabajando en CosaNostraApp, monorepo PERN con frontend React/Vite y backend Express/Sequelize/PostgreSQL. Antes de proponer cambios, revisar este `BACKLOG.md` y el codigo actual.

El MVP ya tiene carta, pedidos sin registro, login opcional de cliente, admin, pagos Yape/Plin/efectivo, S3, builder de pizza personalizada y pizzas guardadas. La idea es continuar desde este backlog actual.

Decisiones base:

- Cosa Nostra es una pizzeria pequena, aprox. 30 pedidos semanales.
- El cliente siempre debe poder pedir sin registrarse.
- El login de cliente es opcional y sirve para historial, direcciones y pizzas guardadas.
- `Crea tu pizza` es el diferencial principal y debe tener prioridad visual en el home.
- El builder debe ser mobile-first.
- Las imagenes de insumos deben ser PNG/WebP con transparencia.
- S3 usa prefijos para organizar assets: `pizza_img/`, `ingredient_img/`, `payment_proofs/`, `payment_qr/`.
- La opcion de prioridad queda oculta por ahora.

### 1. Operacion de pedidos y pagos

- [x] Crear pedidos con estado `pending`.
- [x] Admin acepta o cancela pedidos.
- [x] Estados publicos:
  - `pending`: Pendiente de aceptacion.
  - `preparing`: En preparacion.
  - `on_the_way`: En camino.
  - `delivered`: Entregado.
  - `cancelled`: Cancelado.
- [x] Checkout con efectivo, Yape y Plin.
- [x] Efectivo con monto de pago y vuelto estimado.
- [x] Yape/Plin con comprobante obligatorio.
- [x] Subida de comprobantes a S3 en `payment_proofs/`.
- [x] Estado de pago: pendiente, por revisar, verificado, rechazado.
- [x] Bloquear aceptacion de Yape/Plin hasta verificar pago.
- [x] Miniatura y modal para comprobantes en admin.
- [x] Historial de eventos del pedido.
- [x] Seguimiento publico por codigo.
- [x] Ocultar prioridad del flujo publico por ahora.
- [x] Alerta global de pedidos nuevos en todo el panel administrativo:
  - Consultar pedidos nuevos cada 15 segundos.
  - Reproducir un timbre solo para pedidos nuevos en estado `pending`.
  - Usar un timbre reforzado y comprimido para mejorar su audibilidad en parlantes de celular.
  - Repetir el timbre cada 25 segundos hasta que el operador marque el aviso como visto, abra el pedido o lo acepte/cancele.
  - Limitar la repeticion sonora a 10 minutos y mantener separadas las acciones `Ya lo vi` y `Aceptar pedido`.
  - Exigir activacion manual inicial por las politicas de audio del navegador.
  - Mostrar control flotante por icono, estado activo/inactivo y tooltip.
  - Mostrar alerta visual con acceso directo a pedidos.
- [x] Retirar el envio por WhatsApp desde Admin; la confirmacion corresponde al cliente desde el seguimiento publico.
- [x] Agregar `Confirmar pedido por WhatsApp` al seguimiento publico:
  - Abrir el WhatsApp oficial de Cosa Nostra con el resumen completo.
  - Mantener la web como fuente oficial del pedido.
  - No bloquear el pedido si el cliente no completa el envio en WhatsApp.
- [x] Configurar el horario habitual de atencion desde Admin:
  - Crear una configuracion unica con hora de apertura, hora de cierre, zona horaria de Lima y WhatsApp oficial.
  - Usar inicialmente el horario de 7:00 p. m. a 11:00 p. m.
  - Permitir editar apertura, cierre y WhatsApp desde la seccion `Horario`.
  - Publicar la configuracion mediante API y persistirla en `restaurant_settings`.
  - Incluir una migracion SQL compatible con Neon.
- [x] Controlar pedidos inmediatos fuera del horario habitual:
  - Mantener el flujo regular cuando el negocio esta abierto.
  - Mostrar un aviso en checkout cuando el negocio esta cerrado.
  - Reemplazar el envio normal por `Consultar disponibilidad por WhatsApp`.
  - Enviar productos, total estimado y aviso de que la solicitud esta sujeta a confirmacion.
  - Validar tambien en backend para impedir que se creen pedidos normales fuera del horario.
- [ ] Incorporar pedidos programados cuando el piloto confirme suficiente demanda:
  - Permitir elegir `Lo antes posible` o una fecha y hora especificas.
  - Considerar normal un pedido programado dentro del horario habitual.
  - Permitir solicitudes especiales fuera del horario con al menos 3 horas de anticipacion.
  - Mantener solicitudes especiales sujetas a confirmacion por WhatsApp y sin cobro digital anticipado.
  - Guardar fecha/hora solicitada y distinguir pedidos programados en Admin, seguimiento e historial.

### 2. Clientes

- [x] Registro/login opcional de clientes.
- [x] Mantener checkout como invitado.
- [x] Asociar pedidos a cliente si esta logueado.
- [x] Historial de pedidos por cliente.
- [x] Repetir pedido desde historial.
- [x] Guardar varias direcciones.
- [x] Elegir direccion guardada en checkout.
- [x] Guardar direccion nueva desde checkout.
- [x] Separar direccion de entrega y ubicacion exacta en Maps:
  - Mantener la direccion como texto manual obligatorio para el repartidor.
  - Usar la geolocalizacion solamente para completar el enlace exacto de Maps.
  - Permitir pegar la ubicacion de un destino diferente para pedidos enviados a otra persona.
  - Aplicar la misma regla al crear y editar direcciones guardadas.
- [x] Mis pizzas guardadas.

### 3. Admin base

- [x] Agregar tarjeta `QR · Arma tu pizza` al Dashboard, debajo del resumen operativo:
  - Apuntar a `https://www.cosanostra.pe/builder` en la web publica.
  - Descargar el QR en PNG, copiar el enlace y abrir el constructor en una nueva pestana.
  - Mantener la tarjeta en el admin independiente y en el admin del frontend.
  - Funcionamiento validado manualmente por el usuario; sin pruebas automatizadas para esta tarea por solicitud expresa.
- [x] Reemplazar el Panel por un Dashboard operativo y responsive:
  - Resumir pedidos activos, ventas entregadas, pagos por revisar y disponibilidad de carta e insumos.
  - Mostrar pedidos recientes y cantidades por estado con acceso directo a Pedidos.
  - Resumir fotos de pizzas, fotos de perfil y aprobaciones pendientes de Comunidad.
  - Mantener Operacion y Comunidad como bloques de una sola vista, sin submenus innecesarios.
  - Reservar usuarios, pizzaiolos y visitas para una siguiente etapa con estadisticas y analitica propias.
- [x] CRUD de pizzas de carta.
- [x] Renovar la administracion de Carta:
  - Renombrar `Pizzas` como `Carta` en la experiencia administrativa.
  - Crear y editar pizzas mediante un modal responsive reutilizable.
  - Mostrar tabla en escritorio con acciones por icono, tooltip y etiquetas accesibles.
  - Mostrar cards operativas en movil con acciones de texto corto.
  - Buscar por nombre o ingrediente y filtrar por visibles, ocultas y agotadas.
  - Mostrar vista previa de imagen y selector de archivo adaptado a movil.
- [x] CRUD de tamanos.
- [x] Renovar la administracion de Tamanos:
  - Crear y editar mediante modal responsive.
  - Buscar por nombre y filtrar por activos e inactivos.
  - Mostrar tabla comparativa en escritorio con acciones por icono y tooltip.
  - Mostrar cards compactas en movil con diametro, tajadas, multiplicador y precio base.
  - Permitir activar o desactivar con confirmacion antes de retirarlo del constructor.
- [x] CRUD de insumos.
- [x] Renovar la administracion de Insumos:
  - Crear y editar mediante modal responsive organizado por informacion, precio, constructor e imagenes.
  - Buscar por nombre y filtrar por categoria, disponibilidad y estado activo.
  - Simplificar la tabla de escritorio y usar acciones por icono con tooltip.
  - Mostrar cards operativas en movil con precio, porcion, margen y acciones cortas.
  - Permitir cambiar disponibilidad y estado activo sin abrir el formulario.
  - Confirmar antes de desactivar un insumo utilizado por el constructor.
  - Mostrar margen en tiempo real y destacar valores negativos.
  - Mantener vistas previas separadas para imagen de render e imagen de selector.
- [x] Configuracion de Yape/Plin:
  - Numero.
  - Titular.
  - QR.
  - Activo/inactivo.
- [x] Subida de QR a S3 en `payment_qr/`.
- [x] Renovar la administracion de Metodos de pago:
  - Mostrar tabla escalable en escritorio y cards en movil.
  - Editar cada metodo mediante modal responsive.
  - Usar icon buttons con tooltip para editar y activar/desactivar.
  - Mostrar numero formateado, titular, QR, estado y completitud.
  - Permitir ampliar el QR configurado.
  - Confirmar antes de retirar un metodo del checkout.
  - Validar formato de numero y adaptar la seleccion de QR a movil.
  - Mostrar `Nuevo metodo` como capacidad futura deshabilitada mientras backend, checkout y pedidos solo soporten Yape y Plin.
- [x] Admin pedidos con ficha de cocina para pizzas personalizadas.
- [x] Renovar la experiencia operativa de pedidos en Admin:
  - Pestañas con contadores para nuevos, preparando, en camino, finalizados y todos.
  - Abrir por defecto los pedidos nuevos.
  - Buscar por codigo, cliente, telefono o direccion.
  - Mantener prioridad y estado de pago como filtros secundarios.
  - Convertir el aviso de pagos por revisar en un filtro rapido.
  - Mantener lista y detalle lateral fijo en escritorio sin acciones duplicadas en la tabla.
  - Mostrar cards compactas y detalle de pantalla completa en movil.
- [x] Reemplazar los selectores de estado y pago por acciones operativas contextuales:
  - Mostrar icon buttons en la tabla para avanzar al siguiente estado permitido o cancelar.
  - Usar icon buttons con tooltip y etiquetas accesibles en las cards de movil.
  - Agregar accesos directos a WhatsApp y Maps junto al cliente en las cards de movil, usando la direccion como busqueda cuando no exista geolocalizacion exacta.
  - Mostrar la direccion de entrega debajo del nombre y los accesos de contacto en las cards de movil.
  - Mostrar en las cards de movil un resumen de hasta dos productos, identificando las recetas custom como `Pizza personalizada`.
  - Separar ver, verificar y rechazar comprobantes de las acciones del pedido.
  - Bloquear el avance de pedidos digitales hasta verificar el pago.
  - Permitir confirmar el cobro en efectivo desde preparacion, en camino o despues de la entrega.
  - Mostrar en pedidos de efectivo las acciones `$`, avanzar y cancelar, en ese orden.
  - Permitir entregar sin pago verificado mostrando antes una advertencia operativa.
  - Agregar la pestana `Deudores` exclusivamente para pedidos entregados cuyo pago no este verificado.
  - Retirar automaticamente un pedido de `Deudores` cuando se verifique su pago.
  - Registrar pago y entrega como eventos y acciones independientes.
  - Mantener confirmacion para cancelar pedidos y rechazar pagos.
- [x] Unificar la moderacion de Comunidad en una cola de Aprobaciones:
  - Combinar fotos de pizzas y fotos de perfil mediante el tipo `pizza_photo` o `profile_photo`.
  - Separar pendientes, aprobadas, rechazadas y todas mediante pestanas con contadores.
  - Buscar por contenido, usuario o referencia y filtrar por tipo.
  - Mostrar tabla operativa en escritorio y cards en movil.
  - Usar acciones accesibles por icono con tooltip y vista ampliada de la imagen.
  - Mantener los endpoints de moderacion existentes para cada tipo de contenido.

### 3.1 Admin independiente, PWA y alertas operativas

- [x] Separar el panel administrativo en una aplicacion propia dentro de `admin/`, manteniendo `frontend/` para la tienda, registro y cuenta de clientes.
- [x] Desplegar el panel como proyecto independiente de Vercel:
  - Usar `admin` como Root Directory.
  - Publicar el panel en `https://admin.cosanostra.pe`.
  - Mantener el mismo backend de Render y autorizar el nuevo origen mediante `CORS_ORIGIN`.
  - Conservar temporalmente las rutas antiguas de `/admin` en el frontend como respaldo durante la migracion.
- [x] Convertir el panel en PWA instalable:
  - Agregar manifest, service worker, iconos, modo standalone y acceso directo al panel.
  - Mostrar logo y acceso administrativo responsive en el login.
  - Incluir boton propio `Instalar app` debajo del formulario y acceso secundario en el menu administrativo.
  - Mostrar instrucciones especificas para instalar desde Safari en iPhone/iPad.
  - Ocultar la accion de instalacion cuando la PWA ya este instalada.
- [x] Implementar Web Push para pedidos nuevos:
  - Generar y guardar las claves VAPID exclusivamente en Render.
  - Registrar o retirar cada dispositivo mediante una campana dentro del panel.
  - Persistir suscripciones por administrador en `admin_push_subscriptions` y crear la tabla de forma segura al iniciar el backend.
  - Enviar un push de alta prioridad inmediatamente despues de crear un pedido.
  - Mostrar numero de pedido y cliente, vibracion, acceso a Pedidos y notificacion del sistema con la PWA cerrada.
  - Eliminar automaticamente suscripciones vencidas o invalidadas por el navegador.
- [x] Persistir en el dispositivo la preferencia del timbre del panel despues de refrescar la PWA.
- [x] Reactivar el contexto de audio con la primera interaccion posterior a una recarga, sin borrar la preferencia cuando el navegador bloquee temporalmente el audio.
- [ ] Validar Web Push en dispositivos reales:
  - [ ] Android con pantalla bloqueada, PWA cerrada, sonido y vibracion.
  - [ ] iPhone con PWA instalada desde Safari y aviso visible en pantalla de bloqueo.
  - [ ] Apertura directa del panel de pedidos al tocar la notificacion.
  - [ ] Registro simultaneo de mas de un dispositivo administrativo.
- [ ] Definir recordatorios push para pedidos que sigan pendientes, con una frecuencia compatible con Android/iOS y cancelacion al marcar `Ya lo vi` o atender el pedido.
- [ ] Retirar las rutas y copias administrativas del frontend publico cuando la PWA independiente complete la validacion operativa.

### 4. Constructor de pizza

- [x] Pizza personalizada siempre es pizza completa.
- [x] Tamanos:
  - Familiar: 34 cm aprox, 8 tajadas, multiplicador `1`.
  - Personal: 24 cm aprox, 4 tajadas, multiplicador configurado.
- [x] Areas:
  - Toda.
  - Mitad izquierda.
  - Mitad derecha.
- [x] Insumos con:
  - Categoria.
  - Unidad: gr, ml, unit.
  - Cantidad por porcion.
  - Costo por porcion.
  - Precio por porcion.
  - Maximo por pizza.
  - Disponible/activo.
- [x] Incorporar la categoria de insumos `Fruta` en Admin, backend y constructor.
- [x] Visuales de insumos:
  - `visualMode`: capa o disperso.
  - `spritesPerPortion`.
  - `visualSizeCm`.
  - `supportsPartialArea`.
- [x] Imagen transparente PNG/WebP para insumos en S3 `ingredient_img/`.
- [x] Separar imagen de selector e imagen de render por ingrediente:
  - Imagen de selector JPG/PNG/WebP reconocible en los controles.
  - Imagen de render PNG/WebP transparente para capa o sprites.
  - Usar la imagen de render como fallback mientras no exista imagen de selector.
- [x] Render visual de capas y sprites.
- [x] Evitar cornicione en toppings.
- [x] Escala visual segun diametro real de pizza.
- [x] Distribucion por tandas al presionar `+`.
- [x] Escalar la cantidad visual de sprites por el multiplicador del tamano (por ejemplo, 4 pepperonis en personal y 7 en familiar).
- [x] Separacion minima por categoria:
  - Proteina fuerte.
  - Vegetal media.
  - Fruta media.
  - Queso baja o sin colision.
- [x] Precio estimado.
- [x] Peso/cantidad total por ingrediente.
- [x] Agregar pizza personalizada al carrito.
- [x] Guardar pizza personalizada con nombre.
- [x] Separar guardar y agregar al carrito para evitar pizzas duplicadas; conservar la referencia si la receta guardada no cambio.
- [x] Pedidos guardan snapshot completo de receta.

### 5. Experiencia publica

- [x] Home con `Crea tu pizza` como hero principal.
- [x] Header con navegacion:
  - Crea tu pizza.
  - Carta.
  - Pedido.
  - Usuario compacto.
- [x] Menu de usuario con:
  - Mis pedidos.
  - Mis pizzas.
  - Perfil y direcciones integrados.
  - Logout.
- [x] Footer publico.
- [x] Agregar un boton de WhatsApp en el footer.
- [x] Mostrar en el footer el horario y WhatsApp configurados desde Admin.
- [x] Agregar una franja inferior con credito y enlace `Powered by alanburga.com`.
- [x] Carta con CTA hacia constructor.
- [x] Usar `/carta` como ruta publica principal y redirigir enlaces antiguos de `/menu`.

### 5.1 Aliados Cosa Nostra para hoteles

- [x] Publicar `/servicios/hoteles` como pagina comercial del programa para hoteles.
- [x] Usar `Aliados Cosa Nostra` como nombre publico del programa y reemplazar textos visibles de afiliacion por `hotel aliado`, `ser aliado` o `solicitud para ser aliado`.
- [x] Mantener el registro del hotel desde la cuenta habitual del cliente y separar el acceso publico, la solicitud y el panel aprobado.
- [x] Explicar el flujo de QR personalizado, pedidos de huespedes, entrega en recepcion, comisiones verificables y liquidaciones.
- [x] Agregar `Compartir programa` en el hero:
  - Mostrar un QR general hacia `https://www.cosanostra.pe/servicios/hoteles`.
  - Permitir compartir mediante el menu nativo del dispositivo.
  - Permitir copiar el enlace y descargar el QR en SVG.
  - Aclarar que el QR general del programa es distinto al QR personalizado de cada hotel aliado.

### 6. Categorias y evolucion de la carta

Objetivo: organizar la carta actual y preparar su crecimiento hacia bebidas, pastas y otros productos sin forzarlos dentro de las reglas del constructor de pizzas.

Decisiones:

- Cada producto tendra una categoria principal; las etiquetas multiples quedan fuera del primer alcance.
- Las categorias seran administrables, ordenables y activables desde Admin.
- La carta publica mostrara solo categorias activas que contengan productos visibles.
- Las pizzas conservaran tamanos, ingredientes y compatibilidad con el constructor.
- Bebidas, pastas y otros tipos de producto no reutilizaran obligatoriamente tamanos ni reglas de pizza.

#### Fase 1: categorias para las pizzas actuales

- [x] Crear entidad `menu_categories` con nombre, slug, orden y estado activo.
- [x] Agregar `menu_category_id` a las pizzas de carta y preparar migracion de datos existentes.
- [x] Crear categorias iniciales: Clasicas, Especiales y Peruanas; asignar las pizzas existentes a Clasicas.
- [x] Permitir crear, editar, ordenar y activar/desactivar categorias desde Admin.
- [x] Agregar selector de categoria al modal de crear/editar pizza.
- [x] Agregar busqueda y filtro por categoria en la Carta administrativa.
- [x] Mostrar filtros horizontales en la carta publica: Todas y categorias disponibles.
- [x] Mantener `Todas` como opcion inicial y ocultar categorias vacias.
- [ ] Validar responsive, navegacion por teclado y estados sin resultados.

#### Fase 2: catalogo preparado para nuevos tipos de producto

- [ ] Definir un modelo de producto con `product_type`: pizza, bebida, pasta u otro.
- [ ] Mantener reglas y variantes de tamano especificas por tipo de producto.
- [x] Permitir productos con precio directo que no dependan del constructor.
- [ ] Incorporar Bebidas cuando exista inventario, precios e imagenes definitivos.
- [ ] Incorporar Pastas cuando se definan sus variantes y reglas operativas.
- [ ] Revisar carrito, pedidos, cocina y repeticion para productos mixtos.

## Sprint Siguiente Recomendado: Pulido MVP y piloto real

Objetivo: dejar la app lista para pruebas con pedidos reales supervisados.

- [ ] Probar flujo completo desde celular:
  - Pizza de carta.
  - Pizza personalizada sin login.
  - Pizza personalizada con login.
  - Guardar pizza.
  - Repetir pizza guardada.
  - Pago efectivo.
  - Pago Yape/Plin.
- [ ] Revisar responsive fino:
  - [x] Header mobile.
    - Mantener una sola fila con menu, logo centrado y carrito.
    - Integrar cuenta, seguimiento y logout dentro del menu desplegable.
    - Evitar duplicar el acceso `Pedido` cuando el buscador por codigo ya esta visible.
  - [x] Builder mobile, validado recurrentemente en un celular real.
  - [ ] Checkout mobile.
  - [x] Admin pedidos en pantalla pequena.
- [ ] Redisenar la experiencia mobile-first del constructor:
  - [x] Sustituir la exploracion en Figma por un prototipo funcional incremental dentro de la app.
  - [x] Dar protagonismo al preview de la pizza y reducir el scroll vertical.
  - [x] Separar la vista visual y el detalle de la receta mediante pestanas.
  - [x] Navegar categorias, ingredientes y cantidad mediante controles inferiores progresivos.
  - [x] Agregar automaticamente la primera porcion al tocar un ingrediente con cantidad cero.
  - [x] Reemplazar iconos genericos por iconos semanticos de pizza, tomate, queso, carne, vegetal y extras.
  - [x] Seleccionar toda, izquierda o derecha directamente sobre la pizza.
  - [x] Mostrar accesos laterales a los toppings agregados.
  - [x] Mantener tamanos, areas, porciones, pesos, precio, guardado y carrito.
  - [x] Conservar la experiencia existente en escritorio durante el prototipo movil.
  - [ ] Validar el prototipo funcional en celular antes de pulirlo o agregar drag-and-drop.
  - [ ] Probar desde admin la carga separada de imagen de selector y render, especialmente para queso.
- [ ] Completar datos reales:
  - Horarios.
  - WhatsApp.
  - Zonas de reparto.
  - QR reales.
  - Titulares de pago.
- [ ] Mejorar mensajes de error para cliente.
- [ ] Agregar mensaje de respaldo: si hay problema, escribir por WhatsApp.
- [ ] Revisar seguridad basica:
  - Password admin fuerte.
  - Variables `.env`.
  - CORS.
  - Limites de subida.
- [ ] Preparar backup/export de base de datos.

### Avance de validacion del piloto - 21/07/2026

- [x] Validar por API pizza personalizada como invitado y snapshot de receta.
- [x] Validar efectivo, monto recibido, seguimiento y ciclo completo de estados.
- [x] Validar Yape/Plin, subida de comprobante, verificacion y bloqueo de aceptacion.
- [x] Validar registro/login de cliente y asociacion de pedidos a su cuenta.
- [x] Validar direccion predeterminada, pizza guardada, historial y repeticion.
- [x] Corregir repeticion para conservar referencia a la pizza guardada.
- [x] Limpiar visualmente el input de imagen al guardar o cancelar una pizza de carta.
- [x] Agregar layout admin con sidebar y navegacion compartida.
- [x] Restringir transiciones de pedidos y bloquear avances sin pago verificado.
- [x] Reemplazar la tabla de pedidos por tarjetas operativas en pantallas pequenas.
- [x] Validar visualmente las tarjetas de pedidos en un celular real.
- [ ] Repetir estos escenarios desde la interfaz en un celular real.

### Avance de operacion web - 30/07/2026

- [x] Validar que el admin detecta y actualiza pedidos nuevos automaticamente.
- [x] Validar el timbre despues de activar manualmente el sonido en el navegador.
- [x] Validar el acceso del cliente para confirmar su pedido por el WhatsApp del negocio.
- [ ] Validar timbre y confirmacion por WhatsApp desde Android e iPhone.

### Dashboard operativo del admin

Objetivo: convertir el panel de entrada en un resumen util para tomar decisiones rapidas sin revisar cada modulo.

- [ ] Agregar tarjetas de indicadores:
  - Pedidos de hoy.
  - Pedidos pendientes y en preparacion.
  - Ventas de hoy y de la semana.
  - Pagos digitales por revisar.
  - Clientes registrados.
  - Pizzas activas y agotadas.
- [x] Agregar resumen de pedidos por estado.
- [x] Mostrar pedidos recientes con acceso directo al detalle.
- [x] Mostrar deuda pendiente y cantidad de pedidos entregados sin pago verificado.
- [ ] Mostrar pizzas mas pedidas y pizzas personalizadas mas repetidas.
- [ ] Agregar selector de periodo: hoy, 7 dias y 30 dias.
- [x] Medir tiempos operativos usando el historial de eventos del pedido:
  - Tiempo desde la creacion hasta la aceptacion.
  - Tiempo de preparacion.
  - Tiempo de reparto.
  - Tiempo total hasta la entrega.
  - Tiempo de revision del comprobante de pago.
  - Mostrar duracion por etapa en el detalle del pedido.
  - Mostrar un acceso de estadisticas en los pedidos entregados para consultar los tiempos de cada etapa.
  - Mostrar promedio y mediana por periodo en el Dashboard.
  - Excluir pedidos cancelados de las metricas de entrega.
- [ ] Definir e instrumentar analitica de visitas antes de mostrar metricas web:
  - Visitas totales y visitantes unicos.
  - Visitas a carta y constructor.
  - Inicio de checkout y pedidos completados.
  - Tasa de conversion de visita a pedido.
- [ ] Evitar almacenar datos personales innecesarios en la analitica.

## Fase Social: Creador de pizzas y comunidad

Objetivo: convertir el constructor en una experiencia compartible que diferencie a Cosa Nostra.

### 1. Pizzas publicas compartibles

- [x] Mantener pizzas privadas por defecto.
- [x] Agregar nombre publico y slug de creador sin exponer email, telefono o direcciones.
- [x] Permitir publicar o retirar una pizza guardada desde `Mis pizzas`.
- [x] Crear slug publico estable para pizza guardada.
- [x] Pagina publica `/p/:slug`.
- [x] Mostrar:
  - Nombre de la pizza.
  - Autor.
  - Tamano.
  - Render o imagen.
  - Receta resumida.
  - Precio estimado.
  - Boton `Pedir esta pizza`.
- [x] Boton `Pedir esta pizza` agrega la receta compartida al carrito como pizza personalizada.
- [x] Mantener `savedPizzaId`, slug compartido e identificador del creador original en el snapshot del carrito y pedido.
- [ ] Validar visualmente publicacion, pagina publica y pedido compartido en escritorio y celular.
- [x] Compartir enlace por WhatsApp, Facebook y copiar link.
- [x] Usar compartir nativo del dispositivo cuando el navegador lo permita.
- [ ] Validar los destinos de compartir desde Android e iPhone.
- [ ] Preparar compartir visual para Instagram/TikTok como captura o asset.
  - [x] Ocultar temporalmente el boton `Crear imagen para compartir` mientras se mejora la experiencia.
  - [ ] Retomar y pulir la plantilla visual compartible en un sprint posterior antes de volver a mostrar el boton.
  - [x] Generar una pieza visual descargable usando la foto real aprobada de la pizza aportada por el cliente.
  - [x] Usar el render del builder como fallback cuando no exista una foto real aprobada.
  - [x] Aplicar una composicion con decoracion comic coherente con el estilo grafico de Cosa Nostra.
  - [x] Incluir nombre de la pizza, nombre publico del creador y marca Cosa Nostra.
  - [x] Generar formato vertical `1080x1920` para estados de WhatsApp, Stories y TikTok.
  - [ ] Generar formato cuadrado `1080x1080` para publicaciones y mensajeria.
  - [x] Incluir QR hacia la pagina publica de la pizza.
  - [x] Permitir previsualizar, descargar y compartir la imagen desde el celular.
  - [x] No incluir email, telefono, direccion, nombre privado ni otros datos personales.
  - [ ] Validar descarga y compartir la imagen desde Android e iPhone.
  - [x] Definir una plantilla reutilizable para que todas las creaciones mantengan identidad de marca.

### 1.1 Perfiles de creadores

- [x] Pagina publica `/creadores/:slug`.
- [x] Crear pagina autenticada `Mi perfil` para configurar un nombre publico reutilizable.
- [x] Integrar perfil y direcciones en una sola pagina de cuenta con pestanas, conservando redireccion desde la ruta anterior.
- [x] Redisenar direcciones como cards compactas con acciones por iconos, tooltip y modales para crear, editar y confirmar eliminacion.
- [x] Usar el nombre publico del perfil en pizzas y comentarios, sin solicitarlo por cada pizza.
- [x] Exigir nombre publico y foto real aprobada antes de permitir publicar una pizza.
- [x] Ocultar de la comunidad publicaciones anteriores que no tengan foto aprobada o nombre publico.
- [x] Reutilizar el post social de comunidad dentro del perfil publico del creador.
- [x] Permitir cargar foto de perfil desde `Mi perfil`, con fallback de iniciales.
- [x] Agregar estados y moderacion admin para fotos de perfil.
- [ ] Aplicar la migracion `add-creator-profile-photo.sql` en el entorno objetivo.
- [ ] Validar carga, moderacion y visualizacion del avatar en perfil y publicaciones.
- [ ] Mostrar nombre publico, avatar y descripcion opcionales.
- [x] Mostrar nombre publico y cantidad de pizzas publicadas.
- [x] Mostrar pizzas publicadas por el creador con render, precio y acceso al detalle.
- [x] Permitir pedir directamente desde el perfil conservando la atribucion original.
- [x] Enlazar el autor desde `/p/:slug` hacia su perfil.
- [ ] Mostrar likes acumulados y numero de pedidos generados por sus pizzas.
- [x] No exponer email, telefono, direcciones ni nombre privado.
- [ ] Permitir al creador editar o desactivar su perfil publico.
- [ ] Validar visualmente el perfil en escritorio y celular.

### 1.2 Galeria de comunidad

- [x] Pagina `/comunidad` con pizzas publicas.
- [x] Agregar acceso `Comunidad` al menu principal en escritorio y movil.
- [x] Ordenar inicialmente por publicaciones recientes.
- [ ] Agregar orden por mas pedidas y mas gustadas cuando existan esas metricas.
- [x] Enlazar cada pizza y su creador.
- [x] Validar funcionamiento de la galeria, navegacion y enlaces principales.
- [ ] Completar revision visual de la galeria en varios tamaños de escritorio y celular.
- [x] Archivar el detalle anterior tipo articulo como `PublicPizza_old.jsx` sin eliminarlo.
- [x] Evitar que las tarjetas de comunidad naveguen al detalle anterior al tocar la foto.
- [ ] Reemplazar el detalle anterior por una experiencia social centrada en foto, likes, comentarios, compartir y comprar.
- [x] Crear feed social mobile-first priorizando la foto real y usando el render como fallback.
- [x] Mostrar descripcion publica e ingredientes sin gramos ni cantidades tecnicas.
- [x] Agregar acciones por iconos para like, comentarios, compartir y comprar.
- [x] Mostrar contadores numericos compactos solo debajo de likes y comentarios.
- [x] Contabilizar por pizza las unidades incluidas en pedidos no cancelados para reutilizarlas en el admin.
- [x] Mantener oculto el contador de compras en el feed; reservarlo para estadisticas administrativas.
- [ ] Evaluar analitica de veces compartidas; actualmente compartir no incrementa ningun contador.

### 2. Foto real de la pizza hecha

- [x] Permitir al cliente tomar o elegir una foto real de una pizza recibida.
- [x] Solo permitir subir foto desde pedido propio, autenticado y entregado.
- [x] Validar en backend que la pizza guardada forme parte del pedido.
- [x] Implementar `Recrear desde pedido` para pizzas personalizadas de pedidos entregados.
  - Recuperar la receta exacta desde `customRecipe` del snapshot sin modificar el pedido historico.
  - Ofrecer `Guardar esta pizza` para conservarla exactamente como fue recibida.
  - Solicitar un nombre, crearla en `Mis pizzas` y vincularla con el pedido entregado.
  - Habilitar inmediatamente la carga de foto real y su posterior publicacion.
  - Ofrecer `Editar y mejorar` para abrir el builder con tamano, ingredientes, cantidades y zonas precargados.
  - Guardar los cambios como una nueva pizza o version, sin sobrescribir la receta original.
  - Recalcular el precio con los precios vigentes al abrir o confirmar la nueva version.
  - Advertir y exigir reemplazar o quitar ingredientes que ya no esten disponibles.
  - No heredar automaticamente la foto real a una version modificada cuya receta pueda ser distinta.
  - Evitar crear duplicados al repetir `Guardar esta pizza` sobre el mismo producto del pedido.
- [ ] Validar visualmente `Guardar esta pizza`, `Editar y mejorar` y carga desde el card de `Mis pizzas`.
- [x] Redisenar `Mis pizzas` como lista de cards horizontales compactas y responsive.
  - [x] Mostrar foto real o render, nombre, tamano, precio y estados resumidos.
  - [x] Usar iconos con tooltip y etiquetas accesibles para carrito, receta, foto y publicacion.
  - [x] Mover receta, gestion de foto y publicacion a modales.
  - [x] Mantener agregar al carrito como accion inmediata con confirmacion visual.
  - [x] Mover eliminar al menu secundario y solicitar confirmacion.
  - [ ] Validar visualmente las cards y modales con una sesion autenticada en escritorio y celular.
- [x] Redisenar `Mis pedidos` como cards horizontales responsive con estados y acciones por iconos con tooltip.
  - [x] Mostrar cantidad, nombre y origen (`Carta`, `Tu creacion` o `Comunidad`) desde el snapshot del pedido.
  - [x] Limitar el resumen a dos productos y mostrar cuantos adicionales contiene el pedido.
- [x] Mover `Guardar pizza` fuera de la pestaña Detalle del builder.
  - Mostrar un boton con icono de guardado junto a `Agregar al carrito`.
  - Abrir un modal para solicitar el nombre de la pizza.
  - Mantener la accion accesible en movil y escritorio.
- [x] Guardar foto en S3 con estado `pending`, `approved` o `rejected`.
- [x] Crear moderacion de fotos desde el Admin.
- [x] Usar la foto aprobada como portada en Home y galeria de comunidad.
- [x] Aplicar migracion de campos de foto real en Neon (`cosanostra-prod` / `production` / `cosanostra`).
- [x] Validar localmente subida, moderacion y publicacion en Home, comunidad y pagina individual.
- [x] Validar en produccion el circuito de carga, almacenamiento S3, moderacion y publicacion.
- [ ] Validar captura con camara y seleccion desde galeria en Android e iPhone.
- [x] Mostrar la foto real aprobada en la pagina publica individual.
- [ ] Usar la foto real como vista previa enriquecida al compartir en redes.
- [x] Asociar foto a:
  - Usuario.
  - Pedido.
  - Pizza personalizada guardada si existe.
- [ ] Subir foto a S3 con prefijo `customer_pizza_photos/`.
- [x] Estados de moderacion:
  - `pending`.
  - `approved`.
  - `rejected`.
- [x] Admin aprueba/rechaza fotos antes de publicarlas.
- [x] Mostrar fotos aprobadas en:
  - Pagina publica de pizza.
  - Home.
  - Galeria de creaciones.

### 3. Home con creaciones de clientes

- [x] Agregar seccion `Pizzas del barrio` / `Creaciones de la comunidad`.
- [x] Mostrar las tres pizzas publicas mas recientes.
- [x] Enlazar la seccion con la galeria `/comunidad`.
- [x] Incorporar moderacion/aprobacion antes de destacar contenido en Home.
- [ ] Priorizar:
  - Con foto real.
  - Mas recientes.
  - Mas pedidas.
  - Mas likes.
- [ ] CTA: `Crea la tuya`.

### 4. Likes

- [x] Permitir like y quitar like a pizzas publicas.
- [x] Definir que dar like requiere login y permite uno por usuario y pizza.
- [x] Mostrar contador de likes en cada publicacion.
- [ ] Aplicar migracion social y validar likes con dos cuentas en local y produccion.
- [ ] Ranking semanal/mensual.

### 5. Comentarios

- [x] Permitir comentarios en pizzas publicas mediante modal.
- [x] Requerir login para comentar.
- [ ] Moderacion admin.
- [ ] Reportar comentario.
- [ ] Ocultar comentarios rechazados.
- [x] Mantener lectura publica y requerir login para crear comentarios.
- [x] Permitir al autor eliminar su propio comentario.
- [ ] Aplicar migracion social y validar comentarios con varias cuentas.

## Fase Ofertas y marketing

- [x] Ofertas administrables desde un gestor unico con tabla/cards, acciones por icono y modal.
- [x] Soportar combos configurables con grupos de eleccion y precio fijo.
  - Permitir definir por promocion la cantidad de pizzas y bebidas requeridas.
  - Mantener las promociones existentes con una seleccion por grupo.
  - Generar una eleccion independiente por unidad y permitir repetir productos habilitados.
  - Usar desplegables compactos por grupo en movil y conservar botones visuales en escritorio.
  - Mantener scroll interno en el selector para promociones con varias unidades.
  - Preseleccionar y mostrar como boton marcado los grupos que tengan una sola opcion disponible.
- [x] Soportar Batalla de pizzas con precio por participante y resultados privados en Admin.
- [x] Ofertas visibles en Home y ruta publica compartible `/promociones`; Carta mantiene un acceso discreto a promociones.
- [x] Cartelera semanal en `/promociones`, con selector por dia, ofertas vigentes destacadas y proximas ofertas atenuadas.
- [x] Ofertas con fecha de inicio/fin, dias de semana y horario en zona Lima.
- [x] Revalidar en backend la disponibilidad, seleccion y precio de una promocion al crear el pedido.
- [ ] QR desde admin:
  - Carta/menu.
  - Crea tu pizza.
  - Pizza publica.
  - Campania/oferta.
- [ ] Descargar QR como PNG.
- [ ] Copiar link destino.

## Renovacion visual y sistema grafico

Objetivo: dar a Cosa Nostra una identidad reconocible de pizzeria artesanal con comic vintage, sin restar claridad a los flujos de compra.

- [x] Definir un sistema visual reutilizable:
  - Paleta amarillo, rojo, negro, crema y azul como acento.
  - Titulares condensados y expresivos; textos funcionales faciles de leer.
  - Botones y tarjetas con borde oscuro, sombra desplazada y estados accesibles.
  - Texturas de papel y semitono solo en superficies decorativas.
  - Impact restaurada como fuente principal, permitiendo su inclinacion sintetica en titulares italic; Anton queda empaquetada como fallback para Android y otros dispositivos que no incluyen Impact.
- [x] Aplicar el sistema a Home como piloto:
  - [x] Header y navegacion.
  - [x] Hero de `Crea tu pizza`.
  - [x] Carta rapida y retiro del bloque de beneficios por no aportar claridad al flujo.
  - [x] Bloques promocionales y footer.
  - [x] Validar en escritorio y celular antes de extenderlo.
  - Llevar Home a ancho completo y eliminar laterales grises.
  - Usar composicion tipo afiche con superposiciones y separadores irregulares.
  - Alternar bloques crema, amarillo, rojo, azul y negro para evitar una superficie monotona.
- [x] Mantener fotografias reales de productos dentro de marcos graficos.
- [x] Graduar la intensidad visual por contexto:
  - Alta en Home y marketing.
  - Media en carta y constructor.
  - Baja en carrito, checkout, cuenta y admin.
- [ ] Extender el estilo aprobado a Carta, Builder, carrito y checkout:
  - [x] Carta: encabezado, selector de tamano, tarjetas y responsive.
    - Usar filas horizontales compactas para las pizzas en movil.
    - Permitir ampliar la fotografia de una pizza en un modal accesible.
  - [x] Builder.
    - [x] Primera interfaz compacta mobile-first implementada.
    - [x] Validar jerarquia, alturas y comodidad de los controles en un celular real.
    - [x] Terminar de aplicar el estilo grafico del builder en desktop y pantallas grandes.
  - [x] Carrito y checkout: estilo visual y validacion responsive.
  - [x] Confirmacion y seguimiento de pedido: estilo visual y validacion responsive.
  - [x] Login y registro de clientes: nuevo estilo visual, formularios accesibles e implementacion responsive.
  - [ ] Validar visualmente login y registro:
    - [ ] Escritorio.
    - [x] Celular real, validado recurrentemente durante el desarrollo.

## Fase Cartas de creadores y ventas

Objetivo: permitir que clientes verificados ofrezcan sus pizzas en una carta propia, reciban una comision economica y puntos Vincu por ventas validas, sin convertir toda publicacion de comunidad en un producto a la venta.

### Perfil social y carta comercial

- [ ] Mantener `/creadores/:slug` como perfil social con publicaciones, fotos, likes, comentarios y contenido de comunidad.
- [ ] Crear `/cartas/:slug` como vista comercial del creador, reutilizando sus pizzas guardadas y aprobadas sin duplicar productos ni recetas.
- [ ] Disenar la carta para compra rapida:
  - Tarjetas o filas compactas con foto, nombre, ingredientes, tamano, precio y disponibilidad.
  - Boton visible para agregar al carrito.
  - Varias pizzas visibles sin el formato de post social de gran altura.
- [ ] Agregar enlaces cruzados:
  - `Ver su carta` desde el perfil social.
  - `Ver perfil y publicaciones` desde la carta.
- [ ] Agregar acciones para el propietario en su cuenta:
  - `Ver mi perfil`.
  - `Ver mi carta`.
  - `Compartir mi carta`.
- [ ] Permitir compartir la carta mediante menu nativo, WhatsApp, Facebook y copia de enlace.
- [ ] Evaluar descarga de QR de la carta en una fase posterior.

### Publicacion social y disponibilidad comercial

- [ ] Separar las decisiones `Publicar en comunidad` y `Agregar a mi carta`.
- [ ] Mantener estados sociales independientes: privada, publicada, moderada o retirada.
- [ ] Crear estados comerciales independientes: fuera de carta, pendiente, disponible, pausada o rechazada.
- [ ] Permitir que una pizza este:
  - Solo guardada en privado.
  - Publicada unicamente en comunidad.
  - Disponible unicamente en la carta.
  - Publicada en comunidad y disponible en la carta.
- [ ] Mostrar en la carta solamente pizzas aprobadas, disponibles y que puedan ser preparadas por Cosa Nostra.
- [ ] Mostrar el CTA `Activa tu carta` cuando un cliente no verificado intente agregar una pizza a su carta.

### Activacion como creador vendedor

- [ ] Permitir que un cliente solicite activar su carta y convertirse en creador vendedor.
- [ ] Aceptar perfiles de tipo persona o negocio; un hotel, empresa u organizacion usa el mismo modelo sin un sistema exclusivo.
- [ ] Solicitar y almacenar de forma privada los datos de verificacion necesarios:
  - Tipo y numero de documento: DNI, CE o RUC segun corresponda.
  - Nombres y apellidos o razon social.
  - Fecha de nacimiento y validacion de mayoria de edad para personas.
  - Nombre y documento del representante cuando sea un negocio.
  - Telefono y correo verificados.
  - Departamento, provincia y distrito.
  - Medio de pago de comisiones y titular.
  - Cuenta o identificador Vincu asociado.
- [ ] No exponer DNI, RUC, telefono, correo, ubicacion ni medio de pago en el perfil social o la carta publica.
- [ ] Solicitar aceptacion de terminos del programa, tratamiento de datos, reglas de comision, uso de contenido y politica antifraude.
- [ ] Evitar solicitar foto del documento o selfie en el MVP salvo que la validacion legal u operativa lo requiera.
- [ ] Definir estados de activacion: no solicitado, incompleto, pendiente, aprobado, activo, rechazado, suspendido, desactivado y bloqueado.
- [ ] Permitir que las pizzas sigan en comunidad mientras la activacion esta pendiente, sin generar comision ni puntos antes de la fecha de aprobacion.
- [ ] Validar con asesoria contable y legal en Peru la documentacion y obligaciones aplicables a las comisiones monetarias.

### Comisiones y puntos Vincu

- [ ] Entregar al creador dos incentivos separados por cada venta valida:
  - Comision economica.
  - Puntos Vincu.
- [ ] Hacer configurable el porcentaje de comision por creador, campania o nivel; usar 6% solo como referencia inicial.
- [ ] Calcular la comision exclusivamente sobre el importe pagado de las pizzas elegibles del creador despues de descuentos.
- [ ] Excluir de la base de comision:
  - Gaseosas y otras bebidas.
  - Delivery, propinas y recargos.
  - Productos o pizzas de otros creadores.
  - Importes cancelados, rechazados, reembolsados o devueltos.
- [ ] Si un pedido incluye pizzas de distintos creadores, calcular por separado la comision de los productos elegibles de cada uno.
- [ ] No generar comision por compras propias ni por clicks, visitas o carritos abandonados.
- [ ] Permitir comision sobre un combo propio solo si fue aprobado y existe una base elegible definida por administracion.
- [ ] Usar bebidas como venta complementaria en carrito o checkout sin incluirlas en la comision del creador.
- [ ] Definir reglas de puntos Vincu, equivalencias, topes y momento de acreditacion independientemente de la comision monetaria.

### Ciclo, atribucion y liquidacion

- [ ] Guardar en cada item elegible del pedido la pizza, el creador original, la carta de origen, el importe elegible y la regla de comision aplicada.
- [ ] Definir el ciclo de comision:
  - Pedido creado: pendiente.
  - Pedido pagado y entregado: aprobada.
  - Pago al creador realizado: liquidada.
  - Pedido cancelado, reembolsado o fraudulento: anulada.
- [ ] Crear un libro mayor de comisiones con trazabilidad de calculos, ajustes, anulaciones y liquidaciones.
- [ ] Definir monto minimo, frecuencia y mecanismo de liquidacion; evaluar liquidacion mensual y arrastre de saldos como opcion inicial.
- [ ] Crear panel del creador con pizzas vendidas, ventas validas, comision pendiente, disponible y pagada, puntos Vincu e historial por pedido sin datos privados del comprador.
- [ ] Crear panel administrativo para revisar solicitudes, activar o suspender cartas, configurar porcentajes, validar comisiones y registrar liquidaciones.
- [ ] Medir visitas, cartas compartidas, pedidos iniciados y compras atribuidas para validar el modelo.
- [ ] Posponer el programa de afiliados puro, donde alguien gana por compartir productos que no creo, hasta validar primero las cartas de creadores vendedores.

## Fase Integraciones

### Vinculacion de cuentas con Vincu

- [x] Mantener separadas las bases de datos, credenciales y sesiones de Cosa Nostra y Vincu.
- [x] Integrar ambas aplicaciones mediante una API segura; no compartir acceso directo a sus bases de datos.
- [x] Guardar la relacion con el identificador oficial del cliente Vincu y la fecha de vinculacion en `customer_vincu_links`.
- [x] Usar telefono o correo normalizados para localizar una posible cuenta Vincu, pero usar el identificador Vincu como referencia tecnica.
- [x] No usar DNI como identificador tecnico entre aplicaciones ni transmitirlo en el flujo de vinculacion.
- [x] Firmar la identidad enviada por Cosa Nostra con RSA y conservar la llave privada solamente en el gestor de secretos del backend.
- [x] Cuando un cliente de Cosa Nostra ya exista en Vincu:
  - Localizar la cuenta por correo o telefono.
  - Exigir inicio de sesion en Vincu para demostrar que pertenece al cliente encontrado.
  - Solicitar consentimiento antes de vincularla.
  - No considerar el correo o telefono, por si solos, como prueba de propiedad.
- [x] Cuando el cliente no exista en Vincu:
  - Ofrecer crear una cuenta Vincu sin bloquear el registro o la compra en Cosa Nostra.
  - Crear la cuenta solamente con consentimiento expreso.
  - Vincular y guardar el identificador devuelto por Vincu.
- [x] Permitir vincular y desvincular Vincu desde la cuenta de Cosa Nostra.
- [ ] Resolver coincidencias ambiguas, cuentas duplicadas y cambios de telefono o correo mediante un flujo de soporte o revision.
- [ ] Bloquear explicitamente el flujo cuando el correo coincida con una cuenta Vincu y el telefono con otra distinta; no elegir automaticamente una coincidencia.
- [ ] Probar en produccion la vinculacion de un cliente que ya tenia cuenta Vincu, incluyendo inicio de sesion, consentimiento, retorno y errores.
- [x] Mantener compatibilidad con pedidos de invitados y clientes que decidan no usar Vincu.
- [x] Mantener roles y permisos separados por producto:
  - Cliente Cosa Nostra.
  - Admin Cosa Nostra.
  - Usuario Vincu.
- [ ] Evaluar autenticacion compartida o SSO solo en una fase posterior.

### Experiencia Vincu dentro de Cosa Nostra

- [x] Crear una seccion `Mi Vincu` dentro de la cuenta del cliente.
- [x] Mostrar mediante la API de Vincu:
  - Saldo actual como dato oficial de Vincu.
  - Historial oficial de movimientos.
- [ ] Ampliar `Mi Vincu` para identificar claramente:
  - Puntos pendientes cuando corresponda.
  - Puntos ganados por compras.
  - Puntos ganados por ventas de pizzas propias.
  - Vencimiento de puntos, si aplica.
- [x] No mantener en Cosa Nostra una copia del saldo como fuente de verdad; permitir solamente cache temporal para mejorar la experiencia.
- [ ] Mostrar el catalogo de recompensas disponibles en Vincu dentro de Cosa Nostra.
- [ ] Permitir iniciar y completar canjes sin obligar al cliente a salir de Cosa Nostra.
- [ ] Definir el flujo de canje:
  - Reservar puntos antes de aplicar la recompensa al carrito.
  - Confirmar el canje al confirmar el pedido.
  - Liberar la reserva si el carrito se abandona o el pedido no se confirma.
  - Reintegrar o revertir puntos tras una cancelacion cuando la politica lo permita.
- [x] Mantener Vincu como responsable del saldo y movimientos.
- [ ] Mantener Vincu como responsable del catalogo de recompensas, reservas y confirmacion o liberacion de canjes.
- [x] Mantener Cosa Nostra como responsable del carrito, pedido y aplicacion del beneficio comercial.

### API y movimientos de puntos

- [x] Incorporar en Vincu operaciones autenticadas para:
  - Iniciar y aprobar la vinculacion mediante identidad firmada, autenticacion cuando ya existe una cuenta y consentimiento.
  - Crear una cuenta con consentimiento cuando no existe.
  - Consultar saldo y movimientos.
  - Acreditar y revertir puntos de forma idempotente.
- [ ] Completar y consumir desde Cosa Nostra las operaciones para:
  - Consultar recompensas.
  - Reservar, confirmar y cancelar un canje.
- [ ] Usar un `operationId` unico en cada acreditacion, canje o reversion para garantizar idempotencia y evitar movimientos duplicados.
- [ ] Conservar trazabilidad entre el movimiento Vincu, el pedido, el item de pizza y el creador beneficiado.
- [ ] No editar ni eliminar movimientos acreditados; registrar una operacion de reversion relacionada cuando corresponda.
- [ ] Registrar en Cosa Nostra el estado de sincronizacion: pendiente, procesando, confirmado o fallido.
- [ ] Permitir reintentos seguros y revision administrativa de operaciones fallidas sin duplicar puntos.
- [ ] Desacoplar el pedido de la disponibilidad inmediata de Vincu:
  - Registrar primero el movimiento pendiente en Cosa Nostra.
  - Enviarlo a Vincu mediante el componente de integracion.
  - Confirmar localmente la respuesta de Vincu.

### Hoja de ruta de implementacion posterior a la vinculacion

#### 1. Recompensas y canjes dentro de Cosa Nostra

- [ ] Mostrar en `Mi Vincu` el catalogo de recompensas disponibles y sus condiciones.
- [ ] Permitir seleccionar una recompensa y reservar sus puntos desde el carrito o checkout.
- [ ] Confirmar el canje cuando el pedido quede confirmado bajo la regla operativa definida.
- [ ] Liberar automaticamente la reserva si el pedido no se confirma, vence o se cancela antes de aplicar el beneficio.
- [ ] Reintegrar o revertir el canje ante cancelaciones posteriores cuando corresponda.
- [ ] Mostrar al cliente estados claros: disponible, reservando, reservada, aplicada, liberada, vencida o fallida.

#### 2. Puntos automáticos por pedidos

- [ ] Definir de forma independiente los puntos del comprador y los puntos del creador vendedor.
- [ ] Calcular los puntos al crear el pedido, pero acreditarlos solamente cuando el pedido este pagado y entregado.
- [ ] Enviar la acreditacion a Vincu con un `operationId` deterministico asociado al pedido, beneficiario y tipo de incentivo.
- [ ] Registrar una reversion idempotente si el pedido se cancela, devuelve o resulta fraudulento despues de la acreditacion.
- [ ] No bloquear la operacion del pedido cuando Vincu este temporalmente indisponible; dejar la operacion pendiente para reintento.

#### 3. Carta vendible y activacion del creador

- [ ] Implementar la solicitud de activacion del creador vendedor con DNI, CE o RUC, datos de contacto, mayoria de edad, medio de pago y aceptacion de terminos.
- [ ] Crear la carta comercial `/cartas/:slug`, separada del perfil social `/creadores/:slug`.
- [ ] Permitir decidir por cada pizza si se publica en comunidad, se agrega a la carta, se hace ambas cosas o se mantiene privada.
- [ ] Mantener moderacion y validacion de preparabilidad antes de habilitar una pizza para venta.
- [ ] Crear el panel del creador con ventas validas, puntos, comisiones pendientes, disponibles y pagadas.

#### 4. Comisiones configurables

- [ ] Crear configuracion administrativa del porcentaje de comision general y sus excepciones por creador, nivel o campania; usar 6% solo como valor inicial.
- [ ] Calcular la comision sobre pizzas elegibles pagadas despues de descuentos y excluir bebidas, delivery, propinas, recargos y productos de otros creadores.
- [ ] Guardar en cada item del pedido la atribucion al creador, importe elegible y copia de la regla aplicada.
- [ ] Crear el libro mayor de comisiones con estados pendiente, aprobada, liquidada, anulada y revertida.
- [ ] Incorporar en Admin la revision de solicitudes, activacion o suspension de cartas, reglas, ajustes y liquidaciones.

#### 5. Seguridad, conciliacion y observabilidad

- [ ] Detectar conflictos entre correo y telefono antes de vincular y ofrecer un flujo de revision o soporte.
- [ ] Registrar auditoria sin secretos ni datos personales innecesarios para vinculaciones, acreditaciones, reversiones, reservas y canjes.
- [ ] Crear una vista administrativa de operaciones Vincu pendientes o fallidas con reintento seguro.
- [ ] Conciliar periodicamente pedidos elegibles de Cosa Nostra contra movimientos oficiales de Vincu.
- [ ] Agregar pruebas integrales para cliente nuevo, cliente existente, rechazo de consentimiento, conflicto de identidad, doble callback, doble acreditacion, cancelacion y caida temporal de Vincu.

### Reglas configurables de puntos Vincu

- [ ] Permitir configurar desde el admin la cantidad de puntos otorgados por un tramo de importe elegible.
- [ ] Mantener configuraciones independientes para porcentaje de comision y puntos Vincu.
- [ ] Calcular los puntos sobre el importe elegible pagado de las pizzas del creador, no sobre la comision economica.
- [ ] Permitir configurar:
  - Importe de cada tramo.
  - Puntos entregados por tramo.
  - Regla de redondeo.
  - Tope por pedido o por mes.
  - Regla general y, si es necesario, excepcion por creador.
- [ ] Excluir gaseosas, otras bebidas, delivery, propinas, recargos, productos de otros creadores e importes devueltos de la base de puntos.
- [ ] Guardar en cada item elegible del pedido una copia de la regla y de los puntos calculados para no alterar ventas historicas cuando cambie la configuracion.
- [ ] Definir el ciclo de puntos:
  - Pedido creado: pendientes.
  - Pedido pagado y entregado: acreditados.
  - Pedido cancelado, reembolsado o fraudulento: anulados o revertidos.
- [ ] Evitar puntos por clicks, visitas, carritos abandonados y compras propias del creador.
- [ ] Evaluar por separado si el comprador tambien recibe puntos por comprar una pizza de creador.

## Pendientes Tecnicos

### Checklist recurrente antes de cada commit y despliegue

- [ ] Revisar y reforzar `.gitignore` cuando se agreguen nuevas integraciones, credenciales o archivos sensibles.
- [ ] Mantener ignorados `secrets/`, llaves `*.pem`, `*.key`, `*.p12`, JWK privadas y archivos `.env`, conservando versionados solo los `.env.example` sin valores reales.
- [ ] Usar staging explicito de archivos; evitar `git add .` o `git add -A` cuando puedan existir cambios o archivos ajenos al alcance.
- [ ] Revisar `git status`, el diff staged y posibles secretos antes de crear cada commit.
- [ ] Confirmar que client secrets, tokens, llaves privadas y credenciales no aparezcan en codigo, logs, capturas, documentacion o historial de Git.
- [ ] Verificar que las credenciales de produccion permanezcan en el gestor de secretos del proveedor y que desarrollo use credenciales separadas.

> Este checklist es recurrente: debe ejecutarse en cada publicacion y no se considera cerrado de forma permanente.

- [x] Bug menor: limpiar visualmente input file en admin de insumos despues de guardar.
- [x] Limpiar la sesion visual del cliente cuando el token falte, expire o sea rechazado.
- [ ] Considerar `useMemo` para sprites si el builder vuelve a sentirse pesado.
- [ ] Extraer componentes reutilizables para receta personalizada.
- [ ] Eliminar o reutilizar `updateOrder` API si prioridad queda fuera definitivamente.
- [ ] Revisar acentos/ASCII si se decide normalizar textos finales.
