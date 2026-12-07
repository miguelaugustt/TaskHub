# TaskHub

> **TaskHub — Gerenciador Inteligente de Tarefas, Automações e Controle Remoto**

O projeto agora está organizado em **três versões**, compartilhando a mesma interface:

| Versão | Pasta | Status |
|--------|-------|--------|
| Site (web/PWA) | `site/` | ✅ Pronto |
| Aplicativo Windows | `windows/` | ✅ Instalador gerado |
| Aplicativo Android (APK) | `android/` | 🚧 Reservado para a próxima fase |

O código do site é compartilhado. O aplicativo Windows empacota o build do site com Electron; assim, não existem duas interfaces para manter.

---

## 📁 Estrutura

```
TaskHub/
├── site/                    # Interface React + Vite (web/PWA)
│   ├── src/
│   ├── public/
│   ├── package.json
│   ├── vite.config.ts
│   └── .env.example
├── windows/                 # Aplicativo desktop (Electron + NSIS)
│   ├── main.cjs             # Janela, protocolo app:// e segurança
│   ├── preload.cjs
│   ├── scripts/
│   │   ├── dev.cjs          # Sobe o site + Electron
│   │   └── smoke.cjs        # Teste automatizado do app
│   ├── build/               # Ícones .png/.ico
│   ├── package.json
│   └── release/             # Instalador gerado (ignorado no Git)
├── android/                 # Reservado para o APK
├── supabase/
│   └── schema.sql           # Tabelas, RLS, trigger e RPC
├── vercel.json              # Deploy do site
├── package.json             # Atalhos para as duas versões
└── README.md
```

---

## 🛠️ Requisitos

- Node.js 18+ (recomendado 20+)
- npm 9+
- Windows 10/11 para gerar o instalador
- Não é necessário Rust nem Visual Studio para a versão Windows (Electron).

---

## 🚀 Site (web)

```bash
# na raiz do projeto
npm install --prefix site
npm run dev
```

Acesse: <http://localhost:3000>

Build de produção:

```bash
npm run build          # gera site/dist
npm run preview        # testa o build
```

### Deploy na Vercel

O `vercel.json` na raiz já aponta para o site:

- **Install Command**: `npm --prefix site ci`
- **Build Command**: `npm --prefix site run build`
- **Output Directory**: `site/dist`

No painel da Vercel:

1. Importe o repositório.
2. Mantenha a **Root Directory** vazia (raiz do repositório).
3. Cadastre as variáveis de ambiente:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Faça o deploy.

Se preferir, também é possível definir a Root Directory como `site` e usar as configurações padrão do Vite.

---

## 🪟 Aplicativo Windows

### Instalar dependências

```bash
npm install --prefix windows
```

### Desenvolvimento

```bash
npm run windows:dev
```

Esse comando inicia o site em `http://127.0.0.1:3000` e abre a janela do aplicativo.

### Gerar o instalador

```bash
npm run windows:build
```

O instalador será criado em:

```
windows/release/TaskHub-Setup-1.0.0.exe
```

O `.exe` é um instalador NSIS com:

- escolha da pasta de instalação;
- atalho na área de trabalho e no menu Iniciar;
- desinstalador;
- dados preservados ao desinstalar.

### Teste automatizado

```bash
npm run windows:smoke
```

O teste abre o app em um perfil temporário e verifica:

- carregamento da interface;
- contexto seguro e Web Crypto;
- `localStorage`;
- cadastro local com PBKDF2;
- sessão persistida;
- dashboard após o cadastro;
- execução real de `.bat` (inclusive com espaço no caminho);
- recusa de extensão inválida e de automação sem permissão `execute`.

### Observações do app Windows

- Os dados ficam em `%APPDATA%\TaskHub`.
- O instalador **não é assinado** nesta fase; o Windows SmartScreen pode exibir um aviso. Assinatura de código fica para uma etapa futura.
- A janela roda com `contextIsolation`, `sandbox` e sem acesso ao Node no renderer.
- Links externos abrem no navegador padrão.
- O app carrega o build do site via protocolo interno `taskhub://`.
- O ícone e o nome do aplicativo são configurados em `windows/build` e `windows/package.json`.

### Automações no app Windows

- O próprio TaskHub executa os scripts `.bat`, `.cmd` e `.ps1` cadastrados.
- **Não existe serviço/agente em segundo plano**: a execução só acontece enquanto o app estiver aberto.
- Se o computador estiver desligado, suspenso ou o app fechado no horário agendado, a execução **não** é recuperada depois (sem catch-up).
- A execução manual e a agendada usam o mesmo executor no processo principal do Electron, com timeout de 5 minutos.
- Caminhos de rede, travessia de diretório, extensões não permitidas e automações sem a permissão `execute` são recusados.
- Se a mesma conta estiver aberta em dois computadores, ambos podem executar o mesmo horário. Evite manter dois apps abertos com a mesma automação agendada.

---

## 🗄️ Supabase (contas e sincronização)

1. Crie um projeto em <https://supabase.com>.
2. Abra **SQL Editor** e execute todo o `supabase/schema.sql`.
3. Em **Project Settings → API**, copie:
   - Project URL
   - anon / publishable key
4. Para o site e para o app Windows, crie `site/.env`:

```env
VITE_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA_CHAVE_ANON_PUBLISHABLE"
```

5. Em **Authentication → URL Configuration**, configure a Site URL e as Redirect URLs.
6. Rebuild o site/Vercel e o instalador Windows depois de alterar o `.env`.

> As variáveis `VITE_*` são embutidas no build. Para o app Windows, rode `npm run windows:build` novamente após mudar o `.env`.

### Como funciona a conta

- Sem Supabase: modo local, dados apenas no navegador/app daquele dispositivo.
- Com Supabase: telefone e computador logados na **mesma conta** acessam os mesmos dados, com RLS por `user_id`.
- A sincronização atual carrega/salva no Supabase ao abrir e ao alterar dados. Tempo real e fila offline estão no roadmap.

---

## 📱 Android (próxima fase)

A pasta `android/` está reservada. O plano é reutilizar o mesmo site com **Capacitor** (ou Tauri 2 mobile) para gerar o APK, mantendo:

- a mesma conta Supabase;
- modo offline com fila de sincronização;
- notificações push;
- deep links.

Nada precisa ser duplicado no site para essa etapa.

---

## 🔐 Segurança

- RLS em todas as tabelas do Supabase.
- Senhas locais com PBKDF2-HMAC-SHA256 (600 mil iterações).
- Bloqueio temporário após 5 tentativas de login.
- CSP restritiva no site (Vercel) e no app Windows.
- `contextIsolation` + `sandbox` no Electron; sem `nodeIntegration`.
- Execução de scripts restrita a `.bat`, `.cmd` e `.ps1`, com caminho absoluto validado, permissão `execute`, saída limitada e timeout de 5 minutos.
- Nunca versione `site/.env` nem use `service_role` no cliente.
- A chave `anon` é pública por design; a proteção real é o RLS.

---

## 🧭 Limitações atuais

- Automações não rodam com o app fechado ou o computador desligado, e horários perdidos não são recuperados.
- Sincronização em tempo real e fila offline entre dispositivos ainda não implementadas.
- Instalador Windows sem assinatura digital.
- Versão Android ainda não iniciada.

---

## 📦 Scripts da raiz

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Site em desenvolvimento |
| `npm run build` | Build do site |
| `npm run lint` | ESLint do site |
| `npm run windows:install` | Instala dependências do app Windows |
| `npm run windows:dev` | Site + janela Electron |
| `npm run windows:start` | Abre o app com o build atual |
| `npm run windows:build` | Gera o instalador NSIS |
| `npm run windows:smoke` | Teste automatizado do app Windows |

Veja também [`LEIA-ME.txt`](LEIA-ME.txt) e [`PROJECT_STATUS.md`](PROJECT_STATUS.md).
