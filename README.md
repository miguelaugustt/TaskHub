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
windows/release/TaskHub-Setup-1.2.0.exe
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
4. Configure `site/.env`:

```env
VITE_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA_CHAVE_ANON_PUBLISHABLE"
```

> As variáveis `VITE_*` são empacotadas nos aplicativos. Use somente a URL e a chave pública. Recompile os clientes depois de mudar o arquivo.

5. Em **Authentication → URL Configuration**, configure as URLs

6. Aplique [a migração incremental](supabase/migrations/20261215_incremental_sync.sql) pelo SQL Editor após o esquema inicial. Em bancos que já usam a versão 1.1, aplique somente essa migração. Ela mantém os dados existentes. Reinicie os clientes depois da aplicação.

### Sincronização e armazenamento offline

- Confira **Configurações → Sincronização**. O modo incremental lê as alterações por conta e usa eventos do Realtime para iniciar a busca. Sem a migração, o modo compatível lê as coleções completas em páginas. Uma falha de permissão é exibida como erro de sincronização.
- A primeira leitura busca as coleções em páginas de até 100 linhas, mantendo as tarefas disponíveis para pesquisa, agenda e lembretes. A lista exibe 30 tarefas por página. O histórico visível contém os 15 registros mais recentes.
- Na nuvem, o IndexedDB guarda uma réplica e uma fila por usuário no aparelho. O app exige uma sessão válida. As ações na fila são enviadas na próxima conexão com o aplicativo aberto. Fechar o app interrompe as tentativas. Limpar o armazenamento ou desinstalar o app pode apagar alterações ainda pendentes.
- A fila preserva a ordem local. Só os campos editados são enviados em uma atualização. No mesmo campo vale a última gravação recebida pelo banco. Uma edição comum não restaura um registro excluído. Uma falha mantém o lote pendente para reenvio.
- A tabela `taskhub_changes` mantém entre 256 e 319 marcações nas contas com histórico longo. Uma lacuna leva a nova leitura paginada. O cliente verifica o histórico ao reconectar e quando volta ao primeiro plano após 30 segundos. Com o app visível, há uma conferência a cada 15 minutos no modo incremental ou a cada dois minutos sem Realtime.
- O modo sem Supabase continua usando o armazenamento local do navegador. Ele não envia cadastros locais para a nuvem.

### Diagnóstico

Execute [usage.sql](supabase/usage.sql) no SQL Editor para medir espaço e revisar políticas e publicação. O contador do aplicativo mede bytes do JSON recebido nas consultas de dados da sessão. Para cotas e tráfego real use o painel de uso da organização no Supabase.

Rode `npm --prefix site test` para testar o PostgreSQL local, o cache, a fila e as respostas simuladas da API. A suíte não usa credenciais reais. Depois de migrar, confira a sincronização de uma tarefa de teste em dois aparelhos da mesma conta e confira que outra conta não a recebe.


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
