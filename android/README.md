# TaskHub Android (próxima fase)

Esta pasta está reservada para o aplicativo Android (APK/AAB). Ainda não há build nesta etapa.

## Plano

Reutilizar o mesmo site de `../site` com uma das opções:

1. **Capacitor** (recomendado para começar)
   - empacota o build Vite em um WebView nativo;
   - acesso a notificações, arquivos, deep links e armazenamento;
   - build com Android Studio/Gradle.
2. **Tauri 2 mobile**
   - app menor, porém exige Rust + Android SDK/NDK.

## Requisitos previstos

- Android Studio + SDK
- JDK 17+
- Gradle (via Android Studio)
- Conta Supabase configurada no build

## Funcionalidades planejadas

- mesma conta do site e do Windows;
- sincronização entre dispositivos;
- fila offline com reenvio automático;
- notificações push;
- deep links para confirmação de e-mail;
- automações `.bat` executadas apenas no app Windows aberto (o Android não roda `.bat`).

## Estrutura sugerida

```text
android/
├── app/                 # projeto Android gerado pelo Capacitor
├── capacitor.config.ts
├── package.json
└── README.md
```

Quando o desenvolvimento começar, o build do site poderá ser apontado para `../site/dist`, sem duplicar a interface.
