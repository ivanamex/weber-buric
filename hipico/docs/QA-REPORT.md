# Hípico Riviera Maya · revisión para el lanzamiento

Base revisada en `main` desde `aa343d0`. Las pruebas con cambios de datos usan familias de muestra y archivos sintéticos. La revisión de producción usa datos públicos, recuentos y permisos sin recopilar datos personales.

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
