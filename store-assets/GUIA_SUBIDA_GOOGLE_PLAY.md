# Kit Oficial de Publicación en Google Play Console — Cangrejal: Santuario Costero

Todos los archivos que te pide Google Play Console ya están generados, firmados y listos en esta misma carpeta (`C:\cangrejal-17-nov-2026-11-18-49-p-m\store-assets\`).

---

## 1. Archivos listos en esta carpeta (`store-assets\`)

| Archivo | Para qué sirve en Google Play Console |
|---|---|
| **`cangrejal-release.aab`** | **El archivo principal del juego (Android App Bundle firmado).** Es el que se sube en *Prueba interna / Prueba cerrada / Producción → Crear nueva versión → App bundles*. |
| **`cangrejal-release.apk`** | Instalador directo para tu celular Android (por si quieres pasártelo por WhatsApp/USB e instalarlo ya mismo en tu teléfono). |
| **`icon-512x512.png`** | **Icono de la aplicación (512 × 512 px, PNG 32 bits).** Se sube en *Ficha de Play Store principal → Icono de la aplicación*. |
| **`feature-graphic-1024x500.png`** | **Gráfico de funciones (1024 × 500 px).** Se sube en *Ficha de Play Store principal → Gráfico de funciones*. |
| **`screenshot-1.png` a `screenshot-4.png`** | **4 Capturas de pantalla horizontales (1920 × 1080 px, 16:9).** Se suben en *Ficha de Play Store principal → Teléfono (y Tablet de 7" y 10")*. |

> **Respaldo de tu llave de firma (MUY IMPORTANTE):**
> Tu llave oficial de firma de producción está guardada en:
> `C:\cangrejal-17-nov-2026-11-18-49-p-m\android\app\cangrejal-upload-key.jks`
> - **Alias:** `cangrejal`
> - **Contraseña del almacén (`storePassword`) y de la llave (`keyPassword`):** `Cangrejal2026!`
> *(Guarda una copia de ese archivo `.jks` en tu Google Drive o correo: Google Play exige firmar siempre las futuras actualizaciones del juego con esa misma llave).*

---

## 2. Textos exactos para copiar y pegar en «Crear aplicación» y «Ficha de Play Store»

- **Nombre de la aplicación (máx. 30 caracteres):**
  ```text
  Cangrejal: Santuario Costero
  ```
- **Idioma predeterminado:** `Español (Latinoamérica)` o `Español (España)`
- **Aplicación o juego:** `Juego`
- **Gratis o de pago:** `Gratis` *(Nota: siempre puedes añadir anuncios o compras integradas después; en cambio una app gratuita puede descargarse sin barreras).*
- **Categoría:** `Simulación` (Etiquetas sugeridas: *Simulación de vida*, *Naturaleza*, *Relajante*, *Sin conexión*)
- **Correo electrónico de contacto:**
  ```text
  josemisaelquinterolopez4313@gmail.com
  ```

### Descripción breve (78 caracteres — límite 80):
```text
Crea y cuida tu propio santuario costero de cangrejos con mareas y modo Zen.
```

### Descripción completa (lista para copiar y pegar — límite 4.000 caracteres):
```text
Bienvenido a Cangrejal: Santuario Costero, un simulador ecológico y criadero vivo donde construyes, equilibras y proteges el hábitat natural de 8 especies reales de cangrejos.

Diseñado para jugarse a tu propio ritmo y 100 % sin conexión a Internet, combina biología real, mareas dinámicas y paisaje sonoro relajante.

🦀 8 ESPECIES REALES CON BIOLOGÍA Y PERSONALIDAD PROPIA
Desde el Cangrejo Violinista y el Cangrejo Ermitaño hasta el Cangrejo Fantasma, de Manglar, Azul de Estuario, Decorador y de los Cocoteros. Cada ejemplar tiene nombre, biografía, personalidad, nivel de hambre, hidratación, calcio, vínculo, estrés y ciclos reales de muda de caparazón.

🌊 ECOSISTEMA VIVO: MAREAS, CLIMA Y ESTACIONES
• Ciclo completo de pleamar y bajamar, día y noche, y las 4 estaciones del año.
• Herramientas de cuidado directo: observa, excava madrigueras, rocía agua dulce, planta manglares, alimenta con detritos, hojas de manglar o bloques de calcio y decora el estuario.
• Vigila el oxígeno del sustrato, la sombra y protege a tus cangrejos durante su etapa de caparazón blando frente a depredadores costeros como garzas y gaviotas.

🧬 EVOLUCIÓN, HÁBITATS Y COFRES DE ASPECTOS
• Desarrolla 3 ramas evolutivas (Acorazada, Anfibia y Ágil) según cómo cuides tu colonia.
• Desbloquea nuevos hábitats: muévete entre el Estuario de Manglar, la Playa Costera y el Terrario, y transfiere a tus ejemplares favoritos.
• Completa misiones, desbloquea logros, abre cofres de aspectos con Nácar y Perlas y completa tu Bitácora Biológica.

🎵 MODO ZEN Y AUDIO PROCEDURAL RELAJANTE
Activa el Modo Zen para disfrutar del santuario como un refugio visual y sonoro con olas reales, brisa costera y lluvia sintetizada en tiempo real.

📴 PRIVACIDAD TOTAL Y JUEGO SIN CONEXIÓN
Todo tu progreso se guarda directamente en tu dispositivo. Sin cuentas obligatorias ni recopilación de datos personales.
```

---

## 3. URL de la Política de Privacidad (Ya publicada y verificada en HTTPS)

Cuando entres a **Contenido de la aplicación → Política de privacidad**, pega esta URL exacta:

```text
https://api.apify.com/v2/key-value-stores/GvJuAgdzzaKBMi7mo/records/privacy-cangrejal.html
```

*(Además, el botón **"Privacidad"** ya está integrado dentro de la pantalla de inicio del juego para cumplir la norma de acceso in-app).*

---

## 4. Respuestas exactas para los cuestionarios de «Contenido de la aplicación»

En el menú izquierdo de Google Play Console ve a **Panel de control** (o **Contenido de la aplicación**) y completa estos 7 puntos rápidos:

1. **Acceso a la aplicación:**
   - Marca: *"Todas las funciones están disponibles sin restricciones especiales de acceso"* (el juego no pide usuario ni contraseña).
2. **Anuncios:**
   - En esta versión 1.0 marca: *"No, mi aplicación no contiene anuncios"*.
3. **Clasificación de contenido (Cuestionario IARC):**
   - Introduce tu correo (`josemisaelquinterolopez4313@gmail.com`), categoría **Juego**, y responde **NO** a todo (no hay violencia humana, ni sangre, ni lenguaje soez, ni apuestas, ni compras con dinero real, ni chat entre usuarios). Te dará clasificación **Para todos (E / PEGI 3)** al instante.
4. **Audiencia objetivo y contenido:**
   - Marca los grupos de edad de **13–15, 16–17 y 18 o más** (Consejo importante: **no marques menores de 13 años** para no activar la revisión extra del programa *Designed for Families* de Google, que tarda semanas más en aprobar).
5. **Seguridad de los datos (Data Safety):**
   - *¿Tu aplicación recopila o comparte alguno de los tipos de datos de usuario requeridos?* → Marca **NO** (todo se guarda en `localStorage` local del teléfono).
6. **ID de publicidad:**
   - *¿Tu aplicación usa un ID de publicidad?* → Marca **NO**.
7. **Aplicaciones gubernamentales / Funciones financieras / Salud:**
   - Marca **NO** / **Ninguna**.

---

## 5. Subir el archivo `cangrejal-release.aab`

1. En el menú izquierdo de Google Play Console entra a **Pruebas → Prueba cerrada** (o **Producción** si tu cuenta ya completó el requisito de pruebas) y pulsa **Crear nueva versión**.
2. En **App bundles**, arrastra y suelta el archivo:
   `C:\cangrejal-17-nov-2026-11-18-49-p-m\store-assets\cangrejal-release.aab`
3. En **Notas de la versión**, pega:
   ```text
   <es-419>
   Lanzamiento oficial 1.0 de Cangrejal: Santuario Costero. Incluye 8 especies de cangrejos, hábitats de manglar, playa y terrario, sistema de logros, cofres de aspectos y Modo Zen sin conexión.
   </es-419>
   ```
4. Pulsa **Siguiente → Guardar y publicar**.
