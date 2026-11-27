# Cangrejal — Android (Capacitor)

El juego web ya está preparado para compilarse como **app nativa de Android** (APK/AAB) usando Capacitor.

## Requisitos

- **Android Studio** (última versión) instalado.
- SDK de Android **36** (Android Studio lo descargará solo al abrir el proyecto).
- Node.js (ya lo tienes).

## Compilar el APK

### 1. Sincronizar el juego web con Android

Cada vez que cambies el código web, ejecuta:

```bash
npm run android
```

Esto hace `vite build` y copia el resultado a `android/app/src/main/assets/public`.

### 2. Abrir en Android Studio

```bash
npm run android:open
```

O abre manualmente la carpeta `android/` con Android Studio.

### 3. Generar el APK

En Android Studio:
- **Build → Build Bundle(s) / APK(s) → Build APK(s)** para un APK instalable.
- **Build → Generate Signed Bundle / APK** para el AAB de Play Store (necesitas una clave de firma).

El APK sale en `android/app/build/outputs/apk/debug/app-debug.apk`.

### 4. Instalar en el móvil

Con el móvil conectado por USB y depuración USB activada:

```bash
npm run android:run
```

O copia el `app-debug.apk` al móvil e instálalo manualmente.

## Configuración ya aplicada

- **Orientación forzada horizontal** (`landscape`) — el juego está pensado en horizontal.
- **Pantalla completa inmersiva** — se ocultan la barra de estado y la de navegación.
- **Controles táctiles**:
  - Tocar = inspeccionar / actuar.
  - Arrastrar = cargar un cangrejo.
  - **Mantener pulsado = guiar** (equivale al clic derecho del ratón).
- `appId: com.cangrejal.santuario`, nombre "Cangrejal".

## Personalización pendiente (opcional)

- **Icono de la app**: sustituir `android/app/src/main/res/mipmap-*/ic_launcher.png` (hoy usa el icono por defecto de Capacitor). Para generarlos desde una imagen:
  ```bash
  npx @capacitor/assets generate
  ```
- **Splash screen**: igualmente personalizable con `@capacitor/assets`.

## Notas

- El progreso se guarda en `localStorage` del WebView (persistente entre sesiones).
- Las fuentes se empaquetan con la aplicación. No dependen de Google Fonts ni de una conexión.
- Antes de generar una entrega, ejecuta `npm run check`. Consulta [la lista de preparación para Play Store](docs/PLAY_RELEASE.md).
