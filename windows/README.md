# TaskHub para Windows

Aplicativo desktop que empacota o build do site (`../site/dist`) com Electron e gera um instalador NSIS.

## Requisitos

- Windows 10/11 (x64)
- Node.js 18+ (recomendado 20+)
- npm 9+

Não é necessário Rust, Visual Studio ou WebView2: o Electron inclui o Chromium.

## Instalação

```powershell
cd windows
npm install
```

## Desenvolvimento

```powershell
npm run dev
```

O script sobe o site em `http://127.0.0.1:3000` e abre a janela do Electron apontando para ele.

## Build do instalador

```powershell
npm run dist
```

Saída:

```text
release\TaskHub-Setup-1.0.0.exe
```

O instalador é NSIS, por usuário, permite escolher a pasta, cria atalhos e mantém os dados ao desinstalar.

## Teste automatizado

```powershell
npm run smoke
```

O teste usa um perfil temporário e valida:

- carregamento da interface via `taskhub://`;
- contexto seguro e `crypto.subtle`;
- `localStorage`;
- cadastro local com PBKDF2;
- sessão e dashboard.

## Como o app carrega a interface

- Em produção, o site compilado é copiado para `resources/site` e servido pelo protocolo interno `taskhub://app/`.
- Em desenvolvimento, o Electron carrega `http://127.0.0.1:3000`.
- O `BrowserRouter` do site funciona porque o protocolo responde com `index.html` para rotas sem extensão.
- Uma CSP restritiva é aplicada às respostas do protocolo.
- O app não expõe Node.js ao renderer (`contextIsolation`, `sandbox`, `nodeIntegration: false`).
- Links externos abrem no navegador padrão.
- Instância única: abrir o atalho novamente foca a janela existente.

## Dados e Supabase

- Dados locais ficam em `%APPDATA%\TaskHub`.
- Para usar a mesma conta do site, crie `../site/.env` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` e gere o instalador novamente.
- O `.env` não é versionado.
- A chave `anon` é pública por design; a proteção é o RLS do Supabase.

## Limitações

- Instalador sem assinatura digital (SmartScreen pode avisar).
- Execução real de `.bat` ainda é simulada; depende do agente local (Fase 2).
- Atualização automática ainda não configurada.
