# TaskHub

> **TaskHub — Gerenciador Inteligente de Tarefas, Automações e Controle Remoto**

O projeto está organizado especificamente para **Windows Desktop**, utilizando Electron empacotado com o build do aplicativo.

---

## 📁 Estrutura

```
TaskHub/
├── windows/                 # Aplicativo desktop (Electron + NSIS)
│   ├── main.cjs             # Janela, protocolo app:// e segurança
│   ├── preload.cjs
│   ├── scripts/
│   │   ├── dev.cjs          # Sobe o site + Electron
│   │   └── smoke.cjs        # Teste automatizado
│   ├── build/               # Ícones .png/.ico
│   ├── package.json
│   └── release/             # Instalador gerado
├── supabase/
│   └── schema.sql           # Tabelas, RLS, trigger e RPC
├── package.json             # Scripts principais
└── README.md
```

---

## 🛠️ Requisitos

- Node.js 18+ (recomendado 20+)
- npm 9+
- Windows 10/11 para gerar o instalador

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
4. Crie `windows/.env`:

```env
VITE_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA_CHAVE_ANON_PUBLISHABLE"
```

> As variáveis `VITE_*` são embutidas no build. Para o app Windows, rode `npm run windows:build` novamente após mudar o `.env`.

5. Em **Authentication → URL Configuration**, configure as URLs

---

## 🔐 Segurança

- RLS em todas as tabelas do Supabase.
- Senhas locais com PBKDF2-HMAC-SHA256 (600 mil iterações).
- Bloqueio temporário após 5 tentativas de login.
- CSP restritiva no site (Vercel) e no app Windows.
- `contextIsolation` + `sandbox` no Electron; sem `nodeIntegration`.
- Execução de scripts restrita a `.bat`, `.cmd` e `.ps1`, com caminho absoluto validado, permissão `execute`, saída limitada e timeout de 5 minutos.
- Nunca versionize `windows/.env` nem use `service_role` no cliente.
- A chave `anon` é pública por design; a proteção real é o RLS.

---

## 🌐 Sobre o site web

O diretório `site/` contém apenas o código fonte da interface. Não será mais feito deploy na Vercel - ele serve exclusivamente como fonte para o build do aplicativo Windows via Electron.

Para desenvolvimento:
```bash
npm run windows:dev    # Inicia o site em http://127.0.0.1:3000 com Electron
```

---

## 📦 Scripts da raiz

| Script | Descrição |
|--------|-----------|
| `npm run windows:install` | Instala dependências do app Windows |
| `npm run windows:dev` | Inicia o site + janela Electron |
| `npm run windows:start` | Abre o app com o build atual |
| `npm run windows:build` | Gera o instalador NSIS |
| `npm run windows:smoke` | Teste automatizado |
