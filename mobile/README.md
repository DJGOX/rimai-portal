# Rimai Labs · app móvil

App de iPhone y Android (Flutter) para los clientes de Rimai Labs. Usa el mismo servidor y los mismos datos que el portal (`../src`).

- **Sin cuenta**: diagnóstico gratis, servicios, trabajos, WhatsApp y una demostración con datos ficticios.
- **Cliente**: avance, aprobaciones, archivos (cámara, fotos y documentos), cuotas, catálogo, idioma y borrar cuenta.
- **Rimai Labs**: por ahora abre el panel web; el panel móvil es la etapa 3.

## Correr

```bash
flutter pub get
flutter run                                   # servidor en producción
flutter run --dart-define=API_URL=http://localhost:3000/api/app/v1
flutter test
```

## Cómo está hecho

```
lib/backend.dart     servidor real (API en ../src/app/api/app/v1)
lib/demo.dart        demostración en memoria, con montos inventados
lib/app_state.dart   idioma, sesión y proyecto
lib/ui/              una pantalla por archivo
assets/i18n/         generado: editar ../src/lib/i18n y correr `npm run i18n:export`
```

La sesión se guarda en el llavero del iPhone o en el almacenamiento cifrado de Android. La app no trae claves ni precios de paquetes.

## Uso de IA

Hecha con Claude (Anthropic) como asistente de programación, bajo la dirección de Rimai Labs.
