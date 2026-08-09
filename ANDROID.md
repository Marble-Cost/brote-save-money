# Generar el APK de Florecer (Android)

Lovable no puede compilar el `.apk` dentro del navegador: Android necesita el
SDK de Android + Gradle en tu computador. El proyecto ya viene preparado con
Capacitor, así que solo tienes que ejecutar estos pasos una vez.

## Requisitos
- Node.js 20+
- [Android Studio](https://developer.android.com/studio) (incluye SDK y Gradle)
- Java JDK 21 (viene con Android Studio)

## Pasos

1. Exporta el proyecto a GitHub desde Lovable (botón **GitHub → Export to GitHub**)
   y clónalo:
   ```bash
   git clone <tu-repo> && cd <tu-repo>
   npm install
   ```

2. Añade la plataforma Android y sincroniza:
   ```bash
   npx cap add android
   npx cap sync android
   ```

3. Abre el proyecto nativo:
   ```bash
   npx cap open android
   ```

4. En Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
   El archivo queda en:
   `android/app/build/outputs/apk/debug/app-debug.apk`

   O desde la terminal:
   ```bash
   cd android && ./gradlew assembleDebug
   ```

5. Copia ese `.apk` al celular e instálalo (hay que permitir
   "Instalar apps de origen desconocido").

## Publicar en Google Play
Para la tienda necesitas un APK/AAB firmado:
```bash
cd android && ./gradlew bundleRelease
```
y subir el `.aab` con tu clave de firma (Android Studio → Build → Generate Signed Bundle).

## Modo offline (opcional)
Por defecto el APK carga la web publicada (siempre actualizada).
Si prefieres empaquetar todo dentro del APK:
1. Borra el bloque `server` de `capacitor.config.ts`.
2. Genera el build web y copia la salida a `dist/`.
3. `npx cap sync android` y vuelve a compilar.

## Alternativa sin compilar nada
La app ya es una PWA instalable: abre
`https://brote-save-money.lovable.app` en Chrome Android →
menú ⋮ → **Instalar aplicación**. Queda con icono propio y a pantalla completa.
