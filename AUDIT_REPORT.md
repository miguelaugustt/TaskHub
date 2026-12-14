# Auditoria TaskHub — Relatório Final

**Data:** 14/12/2026
**Escopo:** `site/` (web/PWA), `windows/` (Electron), `android/` (Capacitor/APK) — bugs, erros, UX, segurança e dados.
**Modo:** corrigir o que fosse seguro + reportar o que exige decisão.
**Baseline preservado:** commit `chore: baseline pré-auditoria (Caderno Vivo + Android Capacitor + APK debug)`.

---

## Resumo executivo

| Área | Resultado |
|---|---|
| Tipagem (`tsc --noEmit`) | 🟢 0 erros |
| Lint (ESLint) | 🟢 0 erros, 0 avisos (antes: 3 avisos) |
| Build de produção (`vite build`) | 🟢 OK |
| Site no navegador (8 rotas) | 🟢 0 erros de console, fluxo completo validado |
| Windows (smoke Electron) | 🟢 `SMOKE_OK` (registro, dashboard, automação, diagnóstico) |
| Android — APK debug/release | 🟢 Debug 6,29 MB e **release assinado 2,53 MB** (R8, fontes offline, manifest endurecido) |
| Android — teste on-device via USB | 🔴 **Não executado**: nenhum aparelho apareceu no `adb devices` |
| Segurança / dados (Supabase) | 🟢 RLS ativo (consulta anônima retorna `[]`); `.env` não versionado |
| Vulnerabilidades (`npm audit`) | 🟢 0 em site, windows e raiz |

**Números:** 16 correções aplicadas · 8 riscos/pendências reportados (1 bloqueando teste on-device).

---

## Follow-up — pendências e riscos resolvidos (14/12/2026)

| # | Pendência | Como foi resolvida |
|---|---|---|
| 1 | `allowBackup="true"` | `AndroidManifest.xml`: `allowBackup="false"` + `fullBackupContent="false"` (verificado no APK final com `aapt2`). |
| 2 | Tablet travado em retrato | Removido `android:screenOrientation="portrait"`; o app é responsivo e agora gira com o aparelho (verificado no APK final). |
| 3 | Alarmes exatos / divergência de horário no Android | `nativeMobile.ts`: lembretes do APK agora disparam **5 min antes** (igual web/Windows) e `allowWhileIdle`; verifica `checkExactNotificationSetting()` e usa alarme exato só se já permitido — **não abre mais a tela de configurações** do sistema ao agendar; se negado, agenda inexato. `notifyNative` usa `isExactNotification: false`. |
| 4 | Fontes via Google Fonts (offline) | Fontes **auto-hospedadas**: 7 arquivos `.woff2` em `site/public/fonts/` (~229 KB) + `site/src/styles/fonts.css`; `@import` do Google removido. Validado no navegador: 4 fontes carregadas localmente, 0 requisições a `fonts.googleapis/gstatic`. |
| 5 | Chunk JS > 500 kB | Rotas com `React.lazy` + `Suspense` e vendors separados em `vite.config.ts` (`vendor-react`, `vendor-supabase`, `vendor-ui`). Maior chunk caiu de 602 kB para 209 kB; **aviso de build eliminado**. |
| 6 | APK apenas debug | Keystore RSA-4096 gerada em `%LOCALAPPDATA%\TaskHubKeys\taskhub-release.jks` (fora do repo; senha em `android/keystore.properties`, ambos no `.gitignore`). `android/app/build.gradle` assina release condicionalmente. **APK release assinado** gerado em `android/release/TaskHub-Android-1.0.0-release.apk` (2,53 MB, R8/minificado) e verificado com `apksigner verify` (V2 Signer OK). **Guardar a keystore + senha**: sem elas não é possível atualizar o app depois. |
| 7 | `localStorage` em contas locais | `saveAccounts` em `AuthContext.tsx` agora tem `try/catch`. |
| 8 | Android on-device via USB | 🔴 **Continua bloqueado** — `adb devices` vazio em todas as verificações. Nenhum aparelho foi detectado. |

**Regressão após o follow-up:** `tsc` exit 0 · ESLint 0/0 · `vite build` OK sem avisos de chunk · site dev (8 rotas, lazy loading, fontes locais) 0 erros de console · Windows smoke `SMOKE_OK` · APK debug e release compilados com sucesso.

---

## 🔴 Bugs encontrados e corrigidos

### 1. Dados na nuvem podiam ser sobrescritos por um snapshot vazio (crítico)
`site/src/context/DataContext.tsx`
O estado iniciava vazio e o carregamento do Supabase era assíncrono. Qualquer alteração feita antes da resposta da nuvem chamava `queueUserDataSave(userId, snapshotVazio)`, podendo apagar tarefas/automações remotas. Também havia um "flash" de tela vazia.
**Correção:** gate `loadedUserId` (renderiza spinner até carregar) + fallback de cache local após 8 s caso a nuvem não responda (rede lenta/offline não deixa o app preso).

### 2. `completedAt` invertido ao concluir/reabrir tarefa
`site/src/context/DataContext.tsx` — `toggleTaskStatus`
Concluir apagava a data de conclusão; reabrir gravava "agora". Confirmado em runtime no navegador e no Supabase.
**Correção:** concluir grava timestamp; reabrir limpa. Validado no Supabase (`completed_at` preenchido ao concluir e `null` ao reabrir).

### 3. Tarefa "para hoje" sem hora ficava atrasada à meia-noite
`site/src/utils/date.ts` — `isTaskOverdue`
`parseLocalDate` zerava a hora (00:00), então uma tarefa com vencimento hoje aparecia como "Atrasada" o dia inteiro. Confirmado em runtime.
**Correção:** criado `getTaskDueTimestamp()`; sem `dueTime` o prazo vale até 23:59:59.999 local. Validado: tarefa com data de hoje fica `pendente`; vencida ontem fica `atrasada`.

### 4. Status "atrasada" nunca era revertido ao remarcar para o futuro
`site/src/context/DataContext.tsx` — `normalizeTaskOverdueStatus`
Só promovia para `atrasada`, nunca rebaixava. Confirmado em runtime (data alterada para 2027 e status continuava "Atrasada").
**Correção:** promove quando o prazo passou e devolve para `pendente` quando o prazo futuro é definido. Validado no navegador.

### 5. Notificação "Tarefas Atrasadas" disparava a cada alteração nas tarefas (spam)
`site/src/context/DataContext.tsx`
Efeito dependia de `data.tasks` sem guarda — qualquer edição/criação reexibia a notificação (inclusive no Android).
**Correção:** assinatura do conjunto de tarefas atrasadas (`user + ids + prazos`); notifica apenas quando o conjunto muda de fato.

### 6. Alarme "5 minutos antes" quase nunca disparava (e usava UTC em data-only)
`site/src/context/DataContext.tsx`
O efeito só rodava quando `data.tasks` mudava (sem timer) e calculava `new Date(dueDate)` (UTC). Tarefa sem hora ainda podia disparar alarme à meia-noite.
**Correção:** verificação imediata + intervalo de 30 s; exige `dueTime`; usa `getTaskDueTimestamp` (horário local); guarda por tarefa+horário em `localStorage` para não repetir; limpa o timer no unmount.

### 7. `localStorage.setItem` sem proteção (quota/armazenamento indisponível)
`DataContext.tsx` (gravação de dados e leitura inicial), `ThemeContext.tsx`
**Correção:** `try/catch` em leituras/gravações; dados seguem em memória na sessão se o armazenamento falhar. Testado com JSON corrompido e `darkMode` inválido no `localStorage`: app abre normal, sem erros de console.

### 8. Contador de bloqueio de login não zerava após expirar
`site/src/context/AuthContext.tsx`
Depois do lockout expirar, a próxima senha errada já bloqueava de novo (contador acumulado).
**Correção:** detecta lockout expirado e reinicia a contagem.

### 9. Inconsistência de extensões de automação (`.sh` aceito no cliente, rejeitado no Windows)
`site/src/utils/security.ts`
**Correção:** lista do cliente alinhada ao Windows: `.bat`, `.cmd`, `.ps1`. Mensagem de erro consistente com a regra "só com o app aberto".

### 10. IPC de notificação do Windows sem checagem de origem
`windows/main.cjs` — `taskhub:show-notification`
Não chamava `isTrustedRenderer(event)` (a automação já chamava).
**Correção:** valida origem confiável e tipos do payload (`title`/`body` strings).

### 11. Cor de fundo da janela Electron com o azul antigo
`windows/main.cjs` — `backgroundColor: "#0b1736"` → `"#faf7f2"` (Caderno Vivo).

### 12. Área segura do Android (status bar / gestos)
`site/index.html`, `site/src/styles/caderno-vivo.css`
Viewport sem `viewport-fit=cover` e topbar sem `env(safe-area-inset-top)`; `cv-main` sem compensar a barra inferior.
**Correção:** `viewport-fit=cover`; topbar com `height: calc(60px + env(safe-area-inset-top))` e padding superior; `cv-main` com `calc(96px + env(safe-area-inset-bottom))`.

### 13. CSS inválido na tab bar
`site/src/styles/components.css` — `height: 56px + env(safe-area-inset-bottom);` (sem `calc`, declaração ignorada). Corrigido para `calc(...)`.

### 14. Fonte inexistente + `@import` duplicado
`site/src/styles/components.css` importava `SF Pro Display` (não existe no Google Fonts) além do `@import` principal em `main.css`. Removido o duplicado.

### 15. Variável de tema Bootstrap incorreta (dark/light)
`site/src/styles/tokens.css` — `--bs-primary-rgb` ficava fixo em `35, 83, 71` em ambos os temas.
**Correção:** `--cv-primary-rgb` por tema (claro `35, 83, 71`, escuro `111, 192, 165`) e `--bs-primary-rgb: var(--cv-primary-rgb)`.

### 16. Limpeza de código/avisos
- `AppBar.tsx`: `useLocation` não usado; `Dropdown.tsx`: `FaTimes` e `openDropdown` não usados → 0 avisos ESLint.
- `desktopBridge.ts`: import dinâmico de `notifyNative` trocado por import estático.
- `Tasks.tsx`: busca protegida contra `category` ausente (`(t.category || "")`).
- Removido `site/src/hooks/usePlatform.ts` (sem nenhum consumidor; a pasta `hooks/` ficou vazia e foi removida).

---

## 🟡 Riscos e pendências (exigem decisão ou ambiente)

1. **Android on-device não testado (bloqueio).** `adb devices` ficou vazio durante toda a auditoria. O APK debug foi recompilado com as correções (`android/release/TaskHub-Android-1.0.0-debug.apk`, 6,35 MB), mas falta validar em aparelho: permissão de notificação, lembretes, edge-to-edge e deep link `taskhub://app/...`.
2. **`android:allowBackup="true"`** em `AndroidManifest.xml`: permite backup/extração dos dados locais (incluindo sessão). Recomendação: `allowBackup="false"` ou `dataExtractionRules` restritivas. Não alterei para não quebrar expectativa de backup do usuário.
3. **Alarmes exatos no Android 14+.** O app agenda lembretes com `SCHEDULE_EXACT_ALARM`, mas não verifica `canScheduleExactAlarms`; em aparelhos onde a permissão não é concedida, o lembrete pode atrasar. Também há divergência: no APK o lembrete é no horário exato de vencimento; no Windows/web é 5 min antes. Alinhar a regra é decisão de produto.
4. **`android:screenOrientation="portrait"`** trava tablets em retrato. Decidir se mantém.
5. **Fontes via Google Fonts** (`main.css`): offline o app cai para fontes de sistema (funciona, mas muda a tipografia). Para APK 100% offline, empacotar as fontes localmente.
6. **Chunk JS > 500 kB** no build do Vite (aviso). Funciona; code-splitting é otimização futura.
7. **APK é debug** (assinado com chave de debug). Publicação/Play Store exige keystore própria; não é bug.
8. **Supabase real**: RLS confirmado (anônimo → `[]`); `site/.env` não está versionado (apenas `.env.example`). Para produção, conferir policies de `delete_account` e storage conforme o uso real.

---

## 🟢 O que foi validado (evidências)

### Site (navegador, dev server `localhost:5173`)
- Cadastro, login (senha errada → "E-mail ou senha incorretos."), logout, novo login, alteração de senha ("Senha atualizada com segurança.") — todos OK, sem erros de console (exceto o 400 esperado do Supabase em senha errada).
- Rotas `/dashboard`, `/tasks` (Lista, Kanban, Categorias), `/calendar` (mês/semana/dia), `/automations`, `/devices`, `/settings` (Geral, Aparência, Segurança, Sincronização, Conta): todas renderizam sem erros.
- Tema claro/escuro persiste após reload; `--bs-primary-rgb` resolvendo por tema.
- Fluxo de tarefa: criar sem prazo, agendar hoje, concluir/reabrir (local e nuvem), editar data para futuro e ver status voltar a pendente; dados gravados corretamente no Supabase (`status`, `completed_at`).
- Robustez: `localStorage` corrompido (`taskhub_data_v2_*` inválido e `darkMode="banana"`) → app abre normalmente, tema cai para claro, 0 erros.
- Kanban e shell mobile (barra inferior + topbar) renderizando corretamente.
- Drawer de Avisos/Histórico abre e fecha sem erros.

### Windows (Electron)
- `npm run smoke --prefix windows` → `SMOKE_OK` (registro, dashboard, execução de automação `.bat` com `exitCode:0`, diagnóstico `secure/subtle/storage` e rota `taskhub://app/login`).
- Revisão de `windows/main.cjs`: validação de caminho absoluto, sem UNC, sem metacaracteres de shell, extensões restritas, permissão `execute` obrigatória, `taskkill` de árvore, saída truncada.

### Builds / qualidade
- `tsc --noEmit`: exit 0.
- `eslint src --ext .ts,.tsx`: exit 0 (0 erros, 0 avisos).
- `vite build`: OK (~0,7 s).
- `npm audit`: 0 vulnerabilidades (site, windows, raiz).
- APK: `npx cap sync android` + `gradlew assembleDebug` → `BUILD SUCCESSFUL`; cópia atualizada em `android/release/`.

---

## Próximos passos recomendados

1. Conectar o celular com **depuração USB** ativa, aceitar o RSA e rodar `adb devices`; então instalar o APK (`adb install -r android/release/TaskHub-Android-1.0.0-debug.apk`) e revalidar lembretes, notificações, edge-to-edge e deep links.
2. Decidir sobre `allowBackup`, orientação em tablets e alinhamento do lembrete (5 min antes vs. horário exato).
3. Opcional: empacotar fontes localmente no APK e fazer code-splitting do bundle.
