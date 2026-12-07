# TaskHub

> **TaskHub — Gerenciador Inteligente de Tarefas, Automações e Controle Remoto**

Plataforma web responsiva (PWA) para organizar tarefas, gerenciar automações e acompanhar dispositivos. Funciona **100% offline** por padrão e pode ser conectada ao **Supabase** para autenticação e sincronização em nuvem. Pronta para deploy na **Vercel**.

---

## ✨ Modos de funcionamento

| Modo | Quando é usado | Onde os dados ficam |
|------|----------------|---------------------|
| **Local (padrão)** | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` ausentes | `localStorage` do navegador |
| **Nuvem (Supabase)** | As duas variáveis estão definidas | Tabelas Postgres com RLS + cache local |

- O app **inicia zerado**: não há contas, tarefas ou dados de demonstração.
- No modo local, crie sua conta em **Criar conta** (a senha é protegida com PBKDF2-HMAC-SHA256, 600 mil iterações).
- No modo nuvem, o cadastro usa o Supabase Auth (com confirmação de e-mail, se habilitada no projeto).
- Se o Supabase estiver configurado mas indisponível, o app continua funcionando com o cache local.

---

## 🚀 Tecnologia

- **React 18** + **TypeScript**
- **Vite 8**
- **Bootstrap 5** / React Bootstrap
- **React Router 7**
- **Supabase** (`@supabase/supabase-js`) — opcional
- **date-fns** para datas

---

## 📋 Funcionalidades

- **Tarefas**: prioridades, categorias, prazos, lembretes, recorrência e status.
- **Dashboard**: métricas e visão geral do dia.
- **Calendário**: visualização mensal das tarefas.
- **Automações**: cadastro de arquivos `.bat`, permissões e histórico de execução.
- **Dispositivos**: cadastro e acompanhamento de dispositivos conectados.
- **Configurações**: perfil, senha, preferências, exportação e exclusão de conta.
- **PWA**: instalável, com manifest e ícones.

---

## 🛠️ Instalação local

### Requisitos

- Node.js 18+ (recomendado 20+)
- npm 9+

```bash
npm install
npm run dev
```

Acesse: <http://localhost:3000>

### Build de produção

```bash
npm run build     # gera ./dist
npm run preview   # testa o build localmente
```

---

## 🔐 Variáveis de ambiente

Copie `.env.example` para `.env` (ou `.env.local`):

```env
VITE_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA_CHAVE_ANON_PUBLISHABLE"
```

> A chave `anon`/`publishable` é pública por design. A segurança real vem das políticas de **Row Level Security (RLS)**. **Nunca** use a `service_role` no front-end.

Sem essas variáveis, o app roda em modo local/offline.

> Variáveis `VITE_*` são embutidas no build. Depois de alterá-las na Vercel, faça um novo deploy para aplicar.

---

## 🗄️ Configuração do Supabase (passo a passo)

1. Crie um projeto em <https://supabase.com>.
2. Abra **SQL Editor → New query**, cole todo o conteúdo de [`supabase/schema.sql`](supabase/schema.sql) e execute.
   - O script cria as tabelas `profiles`, `tasks`, `automations`, `devices`, `user_preferences` e `sync_logs`.
   - Habilita RLS com políticas `auth.uid() = user_id`.
   - Cria o trigger que gera perfil + preferências no cadastro.
   - Cria a RPC `delete_account()` (security definer) usada para excluir a própria conta.
3. Em **Project Settings → API**, copie:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / publishable key** → `VITE_SUPABASE_ANON_KEY`
4. Em **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (dev) ou a URL da Vercel (produção).
   - **Redirect URLs**: adicione `http://localhost:3000/**` e `https://SEU-DOMINIO.vercel.app/**`.
5. (Opcional) Em **Authentication → Providers → Email**, ajuste a confirmação de e-mail.
   - Com confirmação **ativada**, o cadastro exige clicar no link enviado antes do primeiro login.
   - Com confirmação **desativada**, o login funciona imediatamente.
6. Reinicie o `npm run dev` após criar/alterar o `.env`.

---

## ▲ Deploy na Vercel

### Opção A — Painel da Vercel

1. Envie o projeto para um repositório Git (GitHub/GitLab/Bitbucket).
2. Em <https://vercel.com/new>, importe o repositório.
3. A Vercel detecta o framework **Vite** automaticamente (ou use as configurações abaixo):
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Em **Environment Variables**, adicione (para *Production*, *Preview* e *Development*):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - (Opcional: deixe vazio para rodar em modo local.)
5. Clique em **Deploy**.

O arquivo [`vercel.json`](vercel.json) já inclui:
- **Rewrites SPA** (todas as rotas → `index.html`, para o React Router).
- **Headers de segurança**: CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` e `Cross-Origin-Opener-Policy`.
- **Cache imutável** para `/assets/*`.

### Opção B — CLI

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # produção
```

### Checklist pós-deploy

- [ ] Variáveis de ambiente cadastradas na Vercel.
- [ ] **Site URL** e **Redirect URLs** do Supabase atualizados com o domínio da Vercel.
- [ ] `supabase/schema.sql` executado no projeto Supabase.
- [ ] Cadastro/login testados no domínio publicado.
- [ ] Nenhum arquivo `.env` versionado.

---

## 🛡️ Segurança

- **RLS** em todas as tabelas: cada usuário acessa apenas as próprias linhas.
- **Senhas locais** com PBKDF2-HMAC-SHA256 (600.000 iterações, salt aleatório) e comparação em tempo constante; hash legado SHA-256 é migrado automaticamente no login.
- **Bloqueio temporário** após 5 tentativas de login inválidas (60 s).
- **CSP** restritiva e demais headers aplicados via `vercel.json`.
- **Sanitização** de textos, caminhos de arquivos e IDs.
- **Sem `service_role`** no cliente; exclusão de conta feita via RPC segura.
- `.env` fora do controle de versão (veja `.gitignore`).

> Observação: automações que executam arquivos `.bat` dependem de um agente local. O navegador não executa comandos no sistema operacional por segurança.

---

## 📁 Estrutura do Projeto

```
taskhub/
├── public/                     # Ícones, manifest PWA
├── src/
│   ├── main.tsx                # Ponto de entrada
│   ├── App.tsx                 # Rotas
│   ├── components/             # Layout, ErrorBoundary, TaskModal
│   ├── context/                # Auth, Data, Theme, Toast
│   ├── pages/                  # Login, Register, Dashboard, Tasks,
│   │                           # Calendar, Automations, Devices, Settings
│   ├── services/
│   │   ├── api.ts              # Sessão/armazenamento local
│   │   ├── supabase.ts         # Cliente Supabase (opcional)
│   │   └── cloudStore.ts       # Sincronização com o Supabase
│   ├── styles/                 # variables.css, main.css
│   ├── types/                  # Tipos TypeScript
│   └── utils/                  # security.ts, date.ts
├── supabase/schema.sql         # Tabelas, RLS, trigger e RPC
├── vercel.json                 # Rewrites + headers de segurança
├── .env.example                # Modelo de variáveis de ambiente
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## 📦 Scripts

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Servidor de desenvolvimento (porta 3000) |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Pré-visualiza o build |
| `npm run lint` | Executa o ESLint |
| `npm run format` | Formata com Prettier |

---

## 🧭 Status

- Fase 1 concluída (frontend completo, PWA, modo local).
- Integração Supabase e deploy Vercel preparados.
- Próximos passos: agente Windows local e servidor de comunicação para execução real de automações.

Veja também [`PROJECT_STATUS.md`](PROJECT_STATUS.md) e [`LEIA-ME.txt`](LEIA-ME.txt).
