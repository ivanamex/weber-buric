# Hípico Riviera Maya · revisión para el lanzamiento

Base revisada en `main` desde `aa343d0`. Las pruebas con cambios de datos usan familias de muestra y archivos sintéticos. La revisión de producción usa datos públicos, recuentos y permisos sin recopilar datos personales.

Se corrigieron 4 bloqueos, 8 errores mayores y 10 menores. Queda una referencia externa por comprobar (WEB11). Las pruebas pendientes en teléfonos físicos y con cuentas del club se detallan al final.

## Hallazgos

Pantalla · ancho en px · pasos · resultado observado · resultado esperado · gravedad · estado

- BD01 · Dirección y Firmas · todos · revisar permisos efectivos en la base de producción · nueve funciones internas conservaban permiso de ejecución para visitantes, incluso por herencia de PUBLIC. Las operaciones de Dirección tienen además una validación interna de rol · permitir solo las funciones públicas previstas y reservar la comprobación de pendientes al disparador de reservas · blocker · corregido en la migración de permisos.
- BD02 · Dirección → Documentos · todos · modificar solo el título inglés o retirar la traducción y guardar · la base respondía «sin cambios» y conservaba una versión obsoleta · comparar también el título inglés y usar el español cuando se borra la traducción, sin alterar firmas previas · major · corregido y probado con versiones de muestra.
- WEB01 · Blog en ruso · 390, 768 y 1440 · tocar un apartado del índice de cualquiera de los cuatro artículos · títulos en cirílico con identificadores vacíos, enlaces sin destino y sin apartado activo · cada enlace debe llevar a un título único y señalar el apartado actual · major · corregido.
- APP01 · Familia y Dirección → Firmas → PDF · 390 y 1440 · firmar con nombre y apellidos largos y descargar · el recuadro solo imprimía la primera línea del nombre y el pie podía perder la fecha · mostrar el nombre completo del jinete y del firmante, versión y fecha · major · corregido sin editar el texto legal.
- WEB02 · Blog · todos · buscar el texto de los artículos de salud en los recursos descargados · el paquete incluía los borradores completos de cólicos y calor aunque no figuraban en el menú · distribuir solo artículos publicados hasta la revisión veterinaria · major · corregido en la compilación.
- WEB03 · Cookies · todos · aceptar Medición con etiquetas simuladas, reabrir, rechazar y cambiar de página · el sitio seguía enviando vistas al registro de Analytics y no detenía Clarity · respetar la retirada del permiso de inmediato y también tras volver a aceptar · major · corregido. No se enviaron datos a servicios externos durante la prueba.
- WEB04 · Sitio → Entrar, app y Dirección · todos · aceptar con etiquetas locales y abrir la app · el navegador conservaba los scripts de medición del sitio dentro de la app privada · cambiar de documento al cruzar entre el sitio y la app, también al volver · blocker · corregido.
- WEB05 · Menú móvil · 390 y 768 · abrir con Intro y recorrer con Tab y Mayús+Tab · el foco quedaba detrás del menú, podía pasar al fondo y se perdía al pulsar Esc · entrar al menú, recorrer solo sus controles y devolver el foco al botón al cerrar · major · corregido.
- BD03 · Familia y Dirección → Firmas → Uso de imagen · todos · firmar sin elegir una respuesta · en una copia local la base aceptaba la firma sin autorización ni negativa explícita · exigir una decisión antes de firmar este documento opcional · blocker · corregido en la app y en la base. Pruebas con sí, no, respuesta ausente, nula y de tipo incorrecto.
- APP02 · Firmas → Identificación · todos · adjuntar foto y enviar con firma, contacto, nombre o parentesco incompletos · el flujo conectado subía una copia de la identificación antes de detectar el error · validar esos campos antes de transferir la foto · major · corregido, se mantiene la validación de la base.
- APP03 · Demo → Dirección → Caballos · 1440 · mostrar la lista de 64 caballos y abrir Luminous · la miniatura pedía una foto privada y devolvía 404 · usar el dibujo cuando la demo no tiene una foto pública · minor · corregido sin publicar ni editar fotos.
- TXT01 · Código de envío de altas · todos · revisar los archivos de la API · comentario con un identificador interno que no aparece en los correos · retirar la referencia · minor · corregido.
- APP04 · Iconos compartidos · todos · compilar el proyecto · advertencia por dos definiciones idénticas de la flecha hacia abajo · una sola definición · minor · corregido sin cambiar el dibujo.
- TXT02 · Inicio, perfiles y blog · todos · leer las versiones ES, EN, FR y RU · fórmulas promocionales repetidas en cumpleaños, presentación y clases, y un inciso largo en pensión · lenguaje directo con el mismo sentido · minor · corregido, se conservan las etiquetas de ilustración.
- WEB06 · Enlaces de sección · 390 · abrir /en#100% · la decodificación del ancla lanza una excepción · ignorar fragmentos no válidos y permitir la navegación · minor · corregido.
- WEB07 · Idioma · 390, 768 y 1440 · bajar al pie y cambiar de idioma · se ve pasar el contenido en el nuevo idioma durante hasta dos segundos antes de alcanzar el inicio · abrir la nueva página arriba desde el primer momento · minor · corregido sin cambiar el desplazamiento de las anclas.
- WEB08 · Pie → Cookies · 390, 768 y 1440 · reabrir la tarjeta, cambiar una casilla y pulsar Esc · seguía abierta, solo se podía cerrar guardando otra vez · cancelar sin modificar el permiso anterior y volver al control que la abrió · minor · corregido. La primera visita sigue esperando una decisión.
- APP05 · Dirección → Documentos → Archivo · todos · reemplazar un archivo y borrarlo, simular un error de almacenamiento · quedaba la copia anterior y se podía notificar éxito sin borrar el archivo · retirar el original solo tras confirmar el reemplazo y conservar la ficha si falla el borrado · major · corregido. Verificado con archivos sintéticos y rechazos simulados, sin borrar datos del club.
- WEB09 · Blog · todos · inspeccionar los recursos compilados tras filtrar los artículos · ya no se servían los textos inéditos, pero el código conservaba sus fichas como alternativa · excluir también títulos, descripciones y nombres de archivo de los dos borradores · minor · corregido con una condición evaluada durante la compilación.
- WEB10 · Navegación por teclado · 1440 · entrar a /en#100% y activar Clases con Intro · el menú volvía a decodificar el fragmento anterior y registraba un error aunque el enlace funcionase · interpretar el ancla con la misma protección al entrar y al navegar · minor · corregido.
- APP06 · Dirección → Resumen → Caballos · 1920 · abrir la demo en una pantalla ancha · la tarjeta de próximos pendientes dejaba 81 px vacíos al igualar la altura de la fila · repartir el espacio disponible entre los renglones sin cambiar el contenido · minor · corregido solo en escritorio.
- WEB11 · Blog → Razas de caballos → Fuentes · todos · seguir el enlace [Horse Illustrated](https://www.horseillustrated.com/horse-breeds-horse-height-explained) desde la verificación automática · el servidor externo devolvió 403 en dos consultas · la referencia debería abrirse en un navegador normal · minor · pendiente de comprobación manual. El rechazo automático no confirma que la página esté rota.
- REL01 · Despliegue de producción · todos · publicar varios cambios juntos en main · la copia de Vercel no incluía el commit de producción anterior y la comparación de Git detuvo el despliegue antes de compilar · iniciar la compilación cuando falta la referencia y conservar los filtros de documentación y vistas previas cuando está disponible · blocker · corregido en la configuración de Hípico. El primer ajuste excedió los 256 caracteres permitidos por Vercel. Se acortó y se verificaron los códigos de salida para producción, documentación y vistas previas.

## Cobertura

Se integraron los cambios de `main` hasta `09a0eca`, incluidos los usuarios de Dirección, las nuevas fotos de caballos y la guía de la plataforma. Se comprobó que la guía se ajusta a los tres anchos y que las fotos públicas del inventario existen. La tarjeta de pendientes se revisó también a 1280 y 1920 px.

La compilación con `npm run build` y la revisión de las 36 direcciones con `npm run check:seo` terminaron correctamente. La ejecución final de `npm run check:hover` revisó 5,745 elementos interactivos sin incidencias de respuesta, color, espacio vacío ni separación al borde.

### Sitio web

- Chromium, 390 × 844, 768 × 1024 y 1440 × 900. Se recorrieron las 36 direcciones de ES, EN, FR y RU en los tres tamaños, 108 combinaciones. Se comprobó el título al cambiar de idioma, el inicio de página, los menús y anclas, los índices de artículos, el diagrama del equipo, el aviso de privacidad, el ancho, las imágenes y los textos alternativos. Se volvieron a probar los cambios de idioma que tardaron en cargar con varias pruebas simultáneas. Una dirección inexistente devolvió 404 en los tres tamaños.
- En los tres tamaños se probaron las galerías de integrantes y caballos, flechas y gestos, Síguenos, WhatsApp en pantalla grande y chica, el formulario de contacto con datos incorrectos y de prueba, los filtros de tienda, producto, talla, carrito y pedido. El pedido con pago al recoger se guardó solo en la demo. No se hicieron cargos ni se enviaron mensajes al club.
- Cookies con Aceptar, Rechazar, Elegir, Guardar, reapertura y Esc. Medición con identificadores simulados y destinos externos interceptados. Se verificó la navegación de teclado con Tab, Mayús+Tab, Intro, flechas y Esc, el foco visible y su regreso al cerrar menús y ventanas.
- Los vínculos internos, referencias a imágenes e identificadores de sección del HTML generado pasaron la comprobación. De 18 destinos externos de referencia y redes revisados, 17 respondieron correctamente. El restante se detalla en WEB11. No se activaron enlaces para enviar mensajes ni compartir.
- Se revisaron páginas, recursos compilados, archivos públicos, API, correos, consola y texto extraído de los PDF. La búsqueda requerida en `dist/`, `api/` y `public/` no devolvió coincidencias. No se detectaron referencias al proceso de trabajo en contenido visible. Las únicas coincidencias de dos letras en JavaScript fueron variables minificadas. Se conservaron los rótulos de ilustración y las imágenes originales.

### Familia y Dirección

- Familia en demo y pantallas conectadas con servidor simulado. Se probaron acceso con código de prueba, alta con dos jinetes y recuperación de sesión al recargar. En la demo se comprobaron el bloqueo de reserva, firmas con foto sintética, descarga del PDF con nombre largo, reserva posterior, cancelación, plan, paquete, historial, pago en el club, transferencia con comprobante y aprobación en Cobros, tienda y ficha de Rio.
- Dirección en demo, a 390 y 1440 px. Se abrieron Resumen, Hoy, Horario, Caballos, Equipo, Familias y su acceso a Documentos, Documentos, Firmas, Cobros, Nómina, Rentabilidad, Reportes, Mensajes, Tienda y Ajustes. Se verificaron 64 caballos y cuatro privados con el filtro, firma en el club, versión nueva, alta y pausa de un documento familiar, carga, aviso de vencimiento, reemplazo y borrado de un archivo, interruptor de firmas y cuatro integraciones.
- Instalación y PDF en Chromium con identificación de iPhone/Safari y Android/Chrome. Se probaron la guía de dos pasos, las instrucciones al abrir desde WhatsApp, la solicitud de instalación simulada en Android y la entrega de un archivo `application/pdf` al menú de compartir simulado en ambos teléfonos. También se descargaron y revisaron los PDF a 390 y 1440 px.

### Protección de datos

- En Supabase, proyecto `hipico`, se revisaron permisos efectivos, políticas de lectura y acceso por familia, sin descargar identificaciones ni datos personales. Jinetes, pagos y firmas se limitan a la familia correspondiente o Dirección. Los depósitos `ids` y `club-docs` son privados. La lectura de identificaciones se limita a la carpeta de la familia o Dirección. El archivo del club solo permite acceso a Dirección.
- En una base local se comprobaron esas condiciones con dos familias, una sesión sin familia, un visitante y Dirección. Se ejecutó cada migración nueva dos veces y se probaron permisos, firmas, versiones y el bloqueo de reservas. Las pruebas de escritura no usaron cuentas, documentos ni pagos reales.

## Pendiente para Ivana y Mara

1. Abrir la referencia de WEB11 desde un teléfono o computadora de uso habitual. Si el proveedor también bloquea el navegador, revisar la fuente antes de cambiarla.
2. Probar con una familia de prueba identificada por el club y acceso de Dirección en producción. No había una familia de prueba identificada ni sesiones disponibles. Confirmar recepción del código real, alta y jinetes, separación entre familias, firma y reserva, aprobación de un comprobante de prueba y gestión de un archivo de prueba. No cambiar documentos reales para esta verificación.
3. Seguir `TEST-INSTALL.md` en iPhone y Android físicos. Instalar desde Safari o Chrome, comprobar el icono y pantalla completa, guardar y abrir el PDF, cerrar y volver a entrar al día siguiente y revisar legibilidad al sol.
4. Mantener la revisión legal de los consentimientos y la revisión veterinaria de los dos artículos de salud antes de su publicación. No se modificaron los textos legales, los precios ni las migraciones anteriores.

## After launch

- Revisar los avisos de Vite sobre tamaño de paquetes e importaciones estáticas y dinámicas. La compilación termina correctamente. No se reorganizaron las cargas durante la congelación.
- Si se interrumpe la conexión entre una escritura y su confirmación, Dirección debe comprobar el archivo antes de reintentar. Una conciliación de archivos sin referencia requeriría una política de conservación del club. No se hizo limpieza retroactiva de datos.
