# TaskHub

> **Gerenciador de tarefas, automações e sincronização entre dispositivos** — Web, Windows e Android.

O TaskHub é um aplicativo de produtividade que reúne tarefas, calendário, automações e
sincronização entre aparelhos em uma única interface. O mesmo código React é usado em
três alvos, com manifest PWA no site:

- **Web** — roda no navegador (com manifest PWA configurado).
- **Windows** — app desktop em Electron, com instalador NSIS e execução real de scripts.
- **Android** — app nativo em Capacitor (WebView), com notificações locais.

Os usuários com conta na nuvem compartilham **um único banco de dados Supabase** (PostgreSQL na
nuvem). O isolamento é feito por **Row Level Security (RLS)**: cada conta enxerga e
altera apenas os próprios dados. Também é possível criar uma conta local sem internet.

**Versão atual:** `1.3.0`

---

## ✨ Principais recursos

### Tarefas e organização
- Criação, edição e exclusão de tarefas com prioridade, categoria, status e vencimento.
- Dashboard com visão geral, tarefas atrasadas e próximas tarefas.
- Calendário com as tarefas organizadas por dia.
- Busca, filtros e paginação nas listas.
- Tema claro ("Papel & Linho") e escuro ("Carvão & Pergaminho").
- Layout responsivo: sidebar no desktop e barra inferior no celular (alvos de toque ≥ 44 px).

### Automações
- Cadastro de automações com horário e dias de execução.
- No **Windows**, executa de verdade `.bat`, `.cmd` e `.ps1`, com:
  - caminho absoluto validado e permissão `execute`;
  - timeout de 5 minutos e saída limitada;
  - notificação nativa quando uma execução falha.
- No **site/Android**, as automações são gerenciadas, mas scripts locais não são executados.

### Sincronização e dispositivos
- **Um banco Supabase compartilhado pelas contas na nuvem**, com RLS isolando cada conta.
- Sincronização incremental entre aparelhos, com eventos de Realtime.
- **Fila offline** por usuário (IndexedDB): as alterações pendentes são reenviadas quando
  a conexão volta e o app está aberto.
- Página de **Dispositivos** para acompanhar os aparelhos vinculados à conta.

### Notificações
Preencha a data e o horário e escolha **Lembrete** ao criar ou editar a tarefa.
A antecedência vai de 1 minuto a 1 dia. Use **Sem lembrete** para cancelar.
O aviso fixo de cinco minutos foi substituído por essa escolha. Tarefas antigas
sem lembrete salvo precisam ser editadas para voltar a avisar antes do prazo.

- **Windows e web** precisam estar abertos, com notificações permitidas.
- **Android** agenda os próximos 50 avisos no sistema. O horário pode variar
  se o aparelho restringir alarmes exatos. Abra o app para atualizar a agenda.

---

## 🧱 Tecnologias

| Camada | Stack |
|--------|-------|
| Interface | React 18, TypeScript, Vite 8, React Router 7, Bootstrap 5 |
| Estado e dados | Context API, IndexedDB (`idb`), Supabase JS |
| Desktop | Electron 45, electron-builder (NSIS), electron-updater |
| Android | Capacitor 9, `@capacitor/local-notifications`, `@capacitor/preferences` |
| Backend | Supabase compartilhado (PostgreSQL, RLS, Realtime, Auth) |
| Testes e qualidade | ESLint, TypeScript, testes com `tsx`/PGlite |

---

## 📁 Estrutura

```text
TaskHub/
├── site/                     # app React + Vite (fonte compartilhada por todas as plataformas)
│   ├── src/
│   │   ├── pages/            # Dashboard, Tasks, Calendar, Automations, Devices, Settings, Auth
│   │   ├── components/       # componentes nativos, layout, tarefas e marca
│   │   ├── context/          # Auth, Data, Theme e Toast
│   │   ├── services/         # Supabase, sync, cache, bridges desktop/mobile
│   │   ├── styles/           # design system "Caderno Vivo"
│   │   └── utils/            # datas e segurança (PBKDF2)
│   ├── public/               # ícones, fontes e manifest PWA
│   ├── tests/                # testes de isolamento e sincronização
│   └── dist/                 # build gerado (não versionado)
├── windows/                  # Electron + instalador NSIS
│   ├── main.cjs              # janela, protocolo interno, IPC, tray e auto-update
│   ├── preload.cjs
│   ├── scripts/              # dev e smoke test
│   ├── build/                # ícones .png/.ico
│   └── release/              # instalador gerado (não versionado)
├── android/                  # projeto Capacitor/Android
│   ├── app/                  # projeto nativo gerado pelo Capacitor
│   ├── scripts/              # geração de ícones e splash
│   └── release/              # APK de distribuição (não versionado)
├── supabase/                 # schema.sql, migrações e usage.sql
├── capacitor.config.ts       # configuração do Android (webDir: site/dist)
├── package.json              # scripts que orquestram as três plataformas
├── LEIA-ME.txt               # guia rápido
├── PROJECT_STATUS.md         # status detalhado do projeto
└── AUDIT_REPORT.md           # auditoria técnica (histórico)
```

---

## 🚀 Como usar

### Pré-requisitos

- **Node.js 20+** e **npm 9+**.
- **Windows 10/11** para gerar o instalador do app desktop.
- Para compilar o Android: **JDK 21**, **Android SDK** com `platforms;android-37.0`,
  `build-tools;37.0.0` e `platform-tools` (opcional: Android Studio).

### 1. Rodar o site (desenvolvimento)

Na raiz do projeto:

```powershell
npm install --prefix site
npm run dev
```

Acesse <http://127.0.0.1:3000>. O app inicia vazio — clique em **Criar conta** para
registrar seu usuário. Com o `site/.env` configurado, a conta usa o banco compartilhado;
sem ele, apenas o modo local fica disponível.

Para gerar o build de produção do site:

```powershell
npm run build      # saída em site/dist
```

### 2. Usar o aplicativo (primeiros passos)

1. **Crie uma conta** na tela de registro. Ela acessa o banco compartilhado e só vê os próprios dados.
2. No **Dashboard**, acompanhe o resumo, as tarefas atrasadas e as próximas.
3. Em **Tarefas**, crie/edite tarefas com prioridade, categoria, status e vencimento.
4. Em **Calendário**, veja a distribuição das tarefas por dia.
5. Em **Automações**, cadastre horários (no Windows, scripts `.bat`/`.cmd`/`.ps1`).
6. Em **Dispositivos**, acompanhe os aparelhos vinculados à conta.
7. Em **Configurações**, ajuste tema, sincronização e preferências.

### 3. Aplicativo Windows

```powershell
npm run windows:install   # instala dependências do Electron (primeira vez)
npm run windows:dev       # abre o app em modo desenvolvimento
npm run windows:build     # gera o instalador NSIS
```

O instalador é gerado em:

```text
windows\release\TaskHub-Setup-1.3.0.exe
```

O app é NSIS, por usuário, permite escolher a pasta, cria atalhos e preserva os dados
ao desinstalar. Os dados locais ficam em `%APPDATA%\TaskHub`.

Teste automatizado do Electron:

```powershell
npm run windows:smoke
```

### 4. Aplicativo Android

```powershell
npm run android:sync      # build do site + cópia para o projeto Android
npm run android:debug     # APK de debug
npm run android:release   # APK de release (usa a keystore configurada)
```

Os arquivos gerados ficam em:

```text
android\app\build\outputs\apk\debug\app-debug.apk
android\app\build\outputs\apk\release\app-release.apk
```

A cópia de distribuição é mantida em `android\release\TaskHub-Android-1.3.0.apk`.
Para instalar no celular, ative "Instalar apps desconhecidos" ou use:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r android\release\TaskHub-Android-1.3.0.apk
```

### 5. Administração do banco (Supabase)

> Esta seção é para quem **administra o deploy**, não para o usuário final. O app já
> aponta para um único projeto Supabase compartilhado por todos; o usuário apenas cria a conta.

O banco é **um projeto Supabase único** para todos os usuários. Cada conta é isolada
pelas políticas de RLS — todos usam o mesmo banco, mas ninguém vê os dados de outra conta.

Configuração inicial (uma vez, no projeto compartilhado):

1. No **SQL Editor**, execute todo o `supabase/schema.sql`.
2. Aplique as migrações em `supabase/migrations/` em ordem:
   - `20261214_realtime_account_sync.sql`
   - `20261215_incremental_sync.sql`
3. Configure `site/.env` com a URL e a chave **anon/publishable** do projeto:

```env
VITE_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA_CHAVE_ANON_PUBLISHABLE"
```

4. Em **Authentication → URL Configuration**, configure as URLs do app.
5. Recompile os clientes depois de alterar o `.env`:

```powershell
npm run build
npm run windows:build
npm run android:sync
```

> A chave **anon/publishable** é pública por design. Nunca coloque `service_role` no
> cliente: a separação entre contas depende exclusivamente do RLS.

---

## 🔄 Sincronização e modo offline

- **Banco único:** as contas na nuvem usam o mesmo projeto Supabase. O RLS garante que cada
  usuário só leia/escreva os próprios registros.
- **Sincronização:** contas e dados são sincronizados entre dispositivos. O modo
  incremental lê apenas as alterações por conta e usa o Realtime para iniciar a busca.
- **Conta local** — escolha **Usar conta local offline** na entrada e depois **Criar conta**.
  Os dados ficam só no aparelho, mesmo quando a internet volta. Para mudar de modo,
  saia da conta e escolha **Usar conta na nuvem**. As contas são independentes.
- **Conta na nuvem** — entre online uma vez e aguarde a primeira sincronização.
  Sem sair da conta, reabra o app offline para consultar e editar os dados salvos.
  A renovação da sessão e as operações da conta exigem internet.
- **Web** — abra o site de produção online uma vez em HTTPS ou localhost para
  instalar o cache da interface. Limpar os dados do site apaga as contas locais e
  as alterações que ainda não foram enviadas. EXE e APK já incluem a interface.
- **Fila offline:** no IndexedDB, cada usuário tem uma réplica e uma fila. Só os campos
  editados são enviados; uma falha mantém o lote pendente para reenvio.
- A primeira leitura busca as coleções em páginas de até 100 linhas (30 tarefas por
  página na interface).
- O modo sem Realtime faz uma conferência a cada 2 minutos; com Realtime, a cada 15
  minutos, além de reconectar e voltar ao primeiro plano.

Referência técnica completa em [`PROJECT_STATUS.md`](PROJECT_STATUS.md).

---

## 🔐 Segurança

- RLS em todas as tabelas: no banco único compartilhado, cada conta só acessa os próprios dados.
- PBKDF2-HMAC-SHA256 (600 mil iterações) no modo local.
- Bloqueio após 5 tentativas de login.
- CSP restritiva no site e no app Windows.
- Electron com `contextIsolation` + `sandbox` (sem Node no renderer).
- Execução de scripts restrita a `.bat`, `.cmd` e `.ps1`, com caminho absoluto validado,
  permissão `execute`, saída limitada e timeout de 5 minutos.
- Nunca versione `site/.env`, `android/keystore.properties` ou arquivos `*.jks`/`*.keystore`.

---

## 📦 Scripts da raiz

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Inicia o site em modo desenvolvimento |
| `npm run build` | Gera o build de produção do site (`site/dist`) |
| `npm run preview` | Pré-visualiza o build do site |
| `npm run lint` | Executa o ESLint no site |
| `npm run format` | Formata o código do site com Prettier |
| `npm run windows:install` | Instala as dependências do app Windows |
| `npm run windows:dev` | Sobe o site + janela Electron |
| `npm run windows:start` | Abre o app com o build atual |
| `npm run windows:build` | Gera o instalador NSIS |
| `npm run windows:smoke` | Executa o teste automatizado do Electron |
| `npm run android:sync` | Builda o site e sincroniza com o projeto Android |
| `npm run android:debug` | Gera o APK de debug |
| `npm run android:release` | Gera o APK de release assinado |
| `npm run android:open` | Sincroniza e abre no Android Studio |
| `npm run android:assets` | Regenera ícones e splash do Android |
| `npm run brand:assets` | Regenera os assets de marca do site |

---

## 🐛 Limitações conhecidas

1. **Automações no Windows** só rodam com o app aberto e o computador ligado; horários
   perdidos não são recuperados (sem catch-up e sem serviço em segundo plano).
2. Dois PCs com a mesma conta podem executar a mesma automação no mesmo horário
   (não há coordenação entre dispositivos).
3. O instalador Windows **não é assinado**; o SmartScreen pode exibir um aviso.
4. No **Android**, automações `.bat`/`.cmd`/`.ps1` não são executadas — são apenas
   gerenciadas.
5. O APK Android é release assinado com a keystore do projeto; publicar na Play Store
   ainda exige um AAB e uma conta de desenvolvedor.
6. O banco é único e compartilhado: qualquer falha nas políticas de RLS pode afetar o
   isolamento entre contas, então mudanças de schema devem ser testadas antes.

---

## 📄 Documentos relacionados

- [`LEIA-ME.txt`](LEIA-ME.txt) — guia rápido de comandos.
- [`PROJECT_STATUS.md`](PROJECT_STATUS.md) — status detalhado, arquitetura de sync e testes.
- [`AUDIT_REPORT.md`](AUDIT_REPORT.md) — auditoria técnica e correções aplicadas.
- [`windows/README.md`](windows/README.md) — detalhes do app Windows.
- [`android/README.md`](android/README.md) — detalhes do app Android e build do SDK.

---

**TaskHub** — Gerenciador Inteligente de Tarefas, Automações e Controle Remoto.
