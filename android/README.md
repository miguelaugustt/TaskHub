# TaskHub Android (APK)

Aplicativo Android gerado com **Capacitor 9** empacotando o mesmo build do site
(`../site/dist`) em WebView nativo — mesmo visual "Caderno Vivo" do site e do
aplicativo Windows, com navegação responsiva própria para celular.

## O que já está pronto

- Projeto Android nativo (`android/`) com ID `com.miguelaugustt.taskhub`.
- Layout responsivo: topbar + barra inferior mobile (4 destinos + "Mais"),
  safe-area para aparelhos com notch/gestos, alvos de toque ≥ 44px.
- **Tema "Caderno Vivo"** também no nativo:
  - splash screen em papel (`#FAF7F2`) e carvão (`#161412`) no modo escuro;
  - status bar acompanha o tema claro/escuro;
  - ícone adaptativo do app gerado a partir do logo (`site/public/favicon-512.png`).
- **Notificações nativas** (`@capacitor/local-notifications`):
  - tarefas atrasadas e alarme de 5 minutos antes (mesma lógica do Windows);
  - lembrete agendado no horário de vencimento de cada tarefa (30 dias à frente);
  - canal "Lembretes de tarefas" + permissão `POST_NOTIFICATIONS` (Android 13+).
- **Botão voltar** do Android navega no histórico do app e sai nas telas raiz.
- **Deep links** `taskhub://app/...` abrem a rota correspondente.
- **APK debug pronto** em `release/TaskHub-Android-1.0.0-debug.apk` (6 MB).

> Automações `.bat`/`.cmd`/`.ps1` continuam exclusivas do app Windows aberto.
> No Android o app gerencia tarefas/automações e envia os lembretes.

## Estrutura

```text
android/
├── app/                      # projeto Android (gerado pelo Capacitor)
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── java/com/miguelaugustt/taskhub/MainActivity.java
│       ├── assets/public/    # build do site copiado (não versionado)
│       └── res/              # ícones, splash, cores e estilos
├── scripts/generate-assets.ps1   # regenera ícones/splash a partir do logo
├── capacitor.config.ts       # (na raiz do repositório)
├── release/                  # APK gerado (não versionado)
└── README.md
```

## Pré-requisitos para buildar

1. **Node.js 20+** (já usado pelo projeto).
2. **JDK 21** (AGP 9 / Gradle 9.8 exigem Java 17+; usamos JDK 21).
3. **Android SDK** com:
   - `platforms;android-37.0`
   - `build-tools;37.0.0`
   - `platform-tools`
4. Opcional: Android Studio para `npm run android:open`.

Instalação do SDK sem Android Studio (PowerShell, escopo do usuário):

```powershell
# 1) JDK 21 (Temurin)
$tools = "$env:LOCALAPPDATA\TaskHubTools"
New-Item -ItemType Directory -Force -Path $tools | Out-Null
curl.exe -L -o "$tools\jdk21.zip" "https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse?project=jdk"
Expand-Archive "$tools\jdk21.zip" "$tools\jdk21" -Force

# 2) Android command-line tools
curl.exe -L -o "$tools\cmdline-tools.zip" "https://dl.google.com/android/repository/commandlinetools-win-13114758_latest.zip"
$sdk = "$env:LOCALAPPDATA\Android\Sdk"
New-Item -ItemType Directory -Force -Path "$sdk\cmdline-tools" | Out-Null
Expand-Archive "$tools\cmdline-tools.zip" "$tools\cmdline-unzip" -Force
Move-Item "$tools\cmdline-unzip\cmdline-tools" "$sdk\cmdline-tools\latest"

# 3) Pacotes do SDK (aceite as licenças com "y")
$env:JAVA_HOME = (Get-ChildItem "$tools\jdk21" -Directory | Select-Object -First 1).FullName
$yes = 1..60 | ForEach-Object { "y" }
$yes | & "$sdk\cmdline-tools\latest\bin\sdkmanager.bat" --sdk_root="$sdk" --licenses
$yes | & "$sdk\cmdline-tools\latest\bin\sdkmanager.bat" --sdk_root="$sdk" "platform-tools" "platforms;android-37.0" "build-tools;37.0.0"

# 4) local.properties (não versionado)
"sdk.dir=$($sdk -replace '\\','\\')" | Set-Content android\local.properties
```

Depois, a cada build, defina `JAVA_HOME` (e opcionalmente `ANDROID_HOME`):

```powershell
$env:JAVA_HOME = (Get-ChildItem "$env:LOCALAPPDATA\TaskHubTools\jdk21" -Directory | Select-Object -First 1).FullName
```

## Comandos (na raiz do repositório)

| Comando | O que faz |
|---------|-----------|
| `npm run android:sync` | Builda o site e copia para o projeto Android (`cap sync`) |
| `npm run android:debug` | Gera o APK de debug em `android/app/build/outputs/apk/debug/app-debug.apk` |
| `npm run android:release` | Gera o APK de release (requer keystore configurado para assinar) |
| `npm run android:open` | Sincroniza e abre no Android Studio |
| `npm run android:assets` | Regenera ícones e splash a partir de `site/public/favicon-512.png` |

## Instalar no celular

1. Ative **Fontes desconhecidas** / **Instalar apps desconhecidos** para o app de
   arquivos (ou use `adb install`).
2. Copie `android/release/TaskHub-Android-1.0.0-debug.apk` para o celular e abra.
3. Ou via cabo USB com depuração USB ativa:
   ```powershell
   & "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r android\release\TaskHub-Android-1.0.0-debug.apk
   ```

O APK de debug é assinado com a chave de debug do Android — serve para testes
pessoais; para publicar na Play Store gere um `assembleRelease`/`bundleRelease`
assinado com sua própria keystore.

## Observações

- O WebView do Android usa `https://localhost` internamente (sem cleartext).
- O `localStorage` do WebView persiste entre sessões do app (dados no aparelho).
- Para usar o Supabase, configure as variáveis do site antes do `android:sync`,
  igual ao build web/Windows.
- Versão do app: `versionName "1.1.0"` / `versionCode 4` em `android/app/build.gradle`.
