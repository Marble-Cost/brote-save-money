import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Envoltorio nativo Android (Capacitor) para Florecer.
 *
 * La app se sirve desde el sitio publicado, así que el APK siempre muestra
 * la última versión sin volver a compilar. Para empaquetar los archivos
 * dentro del APK (modo offline), elimina el bloque `server` y apunta
 * `webDir` a la carpeta generada por el build.
 */
const config: CapacitorConfig = {
  appId: "app.lovable.florecer",
  appName: "Florecer",
  webDir: "dist",
  server: {
    url: "https://brote-save-money.lovable.app",
    cleartext: false,
  },
  android: {
    backgroundColor: "#F7F3EB",
  },
};

export default config;
