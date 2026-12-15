# Anotá ✳ | Gastos por voz
Una app web estática para registrar gastos en pesos argentinos. No necesita servidor, cuenta, claves ni instalación de paquetes.

## Si ya usás Anotá
1. Dentro de la app donde anotás tus gastos, hacé **? → Guardar respaldo** como precaución.
2. Reemplazá los archivos en la misma carpeta publicada del mismo repo. Mantené la misma URL (dominio y ruta). No borres la app del iPhone ni los datos del sitio.
3. Cuando termine el deploy, abrí Anotá con conexión y recargá o cerrala y abrila de nuevo. Tus gastos siguen en esa instalación; los antiguos quedan como gastos con medio de pago sin especificar.
4. Si estrenás otra URL o dispositivo, restaurá el JSON desde **? → Restaurar respaldo**. Esta versión acepta respaldos de v1, v2 y v3. Los respaldos v3 incluyen las tarjetas guardadas, además de los movimientos.

## Publicar desde cero en GitHub Pages
1. Descomprimí el ZIP y subí el **contenido** a la raíz de un repositorio nuevo (por ejemplo, `anota`). Verificá que `index.html` esté en la raíz y que `icons/` conserve sus PNG.
2. En GitHub: **Settings → Pages → Deploy from a branch → main → /(root) → Save**. Usá el enlace HTTPS que muestra Pages. [Guía oficial](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
3. En el iPhone abrí ese enlace en **Safari → Compartir → Agregar a pantalla de inicio**. Si aparece **Abrir como app web**, dejalo activado. [Guía de Apple](https://support.apple.com/en-lamr/guide/iphone/iphea86e5236/ios).
4. Abrí Anotá desde su ícono. No es un widget de iOS; el ícono la abre como app. Un widget que muestre el total en vivo requeriría una app/extensión nativa con WidgetKit.

## Mis tarjetas
- Abrí **Prefiero escribir → Mis tarjetas**, o **? → Mis tarjetas**. Agregá un nombre y elegí crédito, débito o prepaga. Es un apodo, no una cuenta conectada: no ingreses número, vencimiento ni código de seguridad.
- Decí el nombre completo, por ejemplo «ayer gasté 12 lucas en el súper con Visa Santander». Si solo decís «Visa», no asigna una tarjeta Santander por su cuenta. Podés elegir la tarjeta manualmente en la ficha.
- Para registrar un resumen, decí «pagué 500 lucas de tarjeta Visa Santander con dinero en cuenta de Santander». La tarjeta pagada y la cuenta de origen son campos distintos. Podés filtrar por tarjeta en **Tus movimientos**. Quitar una tarjeta de la lista no borra ni cambia sus movimientos previos.

## Usarla
- Al detectar «hoy», «ayer» o «anteayer», la fecha se completa y se puede cambiar antes de guardar. Si en una frase hay un monto dudoso (por ejemplo un número de cuotas o un pago dividido), revisá el importe y confirmalo expresamente. No se calendarizan cuotas ni se divide un gasto automáticamente.
- «Gasté 500 pesos en la verdulería y pagué con efectivo» → gasto de **$500**, medio **Efectivo**.
- «Pagué 500 lucas de tarjeta Visa con la plata en cuenta de Santander» → **Pago de tarjeta** de **$500.000**, tarjeta **Visa**, medio **Dinero en cuenta**, cuenta **Santander**. Los pagos de tarjeta se ven aparte y no se suman al total de gastos, para no contar dos veces las compras ya anotadas. No se conecta a bancos, no hace pagos ni calcula saldos.
- Podés editar el tipo, medio y cuenta antes o después de guardar. Si no decís cómo pagaste, queda **Sin especificar**. Si dictás varios movimientos y la app no los separa bien, escribilos uno por línea.
- Tocá el botón central, decí «gasté ocho mil quinientos en café y dos mil trescientos en bondi», y tocá de nuevo si sigue escuchando. La app propone dos gastos separados. Revisá los montos y guardalos.
- Si Safari no ofrece el micrófono web en tu modo de uso, elegí **Prefiero escribir**, tocá el campo y usá el [micrófono del teclado del iPhone](https://support.apple.com/es-es/guide/iphone/-iph2c0651d2/ios). Luego tocá **Detectar movimientos**. También podés completar las fichas a mano.
- Tocá o deslizá hacia arriba **Tus movimientos** para ver el total y los movimientos. Podés cambiar el período, filtrar por tipo, tarjeta o categoría, tocar un movimiento para editarlo o exportar la vista a CSV. Usá separador punto y coma si tu planilla no lo detecta.
- Registra movimientos en ARS. También podés cambiar la fecha desde el detalle del movimiento. Usá «y», una coma con espacio o un salto de línea para separar gastos. El análisis de frases es orientativo: revisá montos y categorías antes de guardar.
- La app no guarda archivos de audio ni envía gastos a un servidor propio. Si usás dictado, el navegador o el teclado pueden usar su servicio de reconocimiento. Los movimientos quedan en el almacenamiento local de esa instalación. Safari en pestaña y la app de inicio pueden manejar almacenamiento separado; elegí uno. Borrar datos, cambiar de dispositivo o cambiar de URL puede requerir restaurar un respaldo.
- En **? → Guardar respaldo** bajás un JSON restaurable. **Restaurar respaldo** suma los registros que falten sin duplicar IDs. No subas ese archivo ni tus CSV a un repositorio público.
- El fondo está hecho con degradés y formas CSS, no usa imágenes de fondo. Solo los íconos de instalación son PNG.
- Después de una primera carga conectada, el service worker permite consultar y cargar gastos escritos sin conexión si el navegador mantiene su caché. El dictado web depende del navegador y puede necesitar conexión.

## Desarrollo local
Podés usar `python3 -m http.server 8000` desde la raíz y abrir `http://localhost:8000` para probar la UI. Probá el parser con `node test-parser.cjs`. En otra versión, cambiá el número de caché en `sw.js` y el sufijo de los archivos versionados allí y en `index.html`, sin cambiar la clave del historial.
