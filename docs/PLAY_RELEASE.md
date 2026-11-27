# Preparación de Cangrejal para Google Play

## Compilación y pruebas

- Ejecutar `npm ci` y `npm run check`.
- Ejecutar `npm run android` para sincronizar la compilación web con Capacitor.
- Probar la instalación en un dispositivo real (móviles de pantalla pequeña y al menos uno con Android 16). Verificar pantalla de inicio, guardar y continuar, pausa y reanudación al pasar a segundo plano, controles táctiles, menús, sonido, modo sin conexión y ciclo de juego.
- Generar un AAB firmado en Android Studio usando **la clave de carga existente**, no una clave nueva. No subir al repositorio ni compartir las claves.
- Confirmar en Play Console el código de versión más alto ya cargado; el siguiente AAB debe tener un código superior. Mantener `com.cangrejal.santuario`.
- El proyecto utiliza target SDK 36. Confirmar los requisitos específicos que muestre Play Console al crear la versión.

## Contenido de la ficha (borrador)

**Nombre:** Cangrejal: Santuario Costero

**Descripción breve:** Cuida tus cangrejos, explora el estuario y crea un santuario vivo.

**Descripción larga:**

Construye tu propio santuario costero. Empieza con un terrario, conoce a cada cangrejo y gestiona el equilibrio de su ecosistema. Alimenta a la colonia, mantén la humedad, excava madrigueras y protege a tus pequeños habitantes mientras exploras nuevas especies y amplías su hogar.

- Descubre especies con personalidades y características distintas.
- Cuida a los cangrejos, aumenta su vínculo y personaliza su aspecto.
- Completa misiones, recoge recursos y desbloquea mejoras.
- Explora hábitats costeros y observa mareas, clima y mudas.
- Juega a tu ritmo: guarda y continúa tu santuario en el dispositivo.

**Categoría sugerida:** Simulación.

Preparar capturas reales en móvil, icono de alta resolución y gráfico de funciones que reflejen el juego, sin prometer características que no existan.

## Privacidad y políticas

- Confirmar que la URL de privacidad configurada en Play Console esté públicamente accesible y coincida con la versión del juego. La página `public/privacy.html` es una copia lista para alojar en HTTPS; no se considera publicada hasta verificar su URL real.
- Revisar la declaración de seguridad de los datos con el AAB definitivo. La app guarda el progreso y ajustes en el dispositivo; en esta revisión no se identificaron anuncios ni analítica integrada. Verificar los SDK del archivo final y declarar el comportamiento real.
- Completar clasificación de contenido, audiencia objetivo, acceso a la app, declaración de anuncios y demás formularios requeridos.
- Evitar añadir publicidad o compras hasta validar la experiencia de juego. Cualquier monetización futura requiere revisar nuevamente privacidad y las declaraciones de la tienda.

## Ruta de lanzamiento

1. Revisar el estado de acceso a producción de la cuenta en Play Console.
2. Si se trata de una cuenta personal creada después del 13/11/2023, comprobar la exigencia de una prueba cerrada con 12 participantes durante 14 días continuos antes de solicitar producción. No simular participantes ni reportar pruebas que no se hayan realizado.
3. Hacer una prueba interna o cerrada con el AAB firmado y recoger opiniones de participantes reales.
4. Resolver los problemas de compatibilidad y el informe de prelanzamiento.
5. Solicitar acceso a producción cuando corresponda, completar la ficha y enviar la versión a revisión.

Referencias oficiales: [API objetivo](https://support.google.com/googleplay/android-developer/answer/11926878), [pruebas de cuentas personales](https://support.google.com/googleplay/android-developer/answer/14151465), [preparar la aplicación para revisión](https://support.google.com/googleplay/android-developer/answer/9859455).
