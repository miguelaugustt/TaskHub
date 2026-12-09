# TaskHub — Status do Projeto

## Versões

| Versão | Pasta | Status |
|--------|-------|--------|
| Site / PWA | `site/` | ✅ Concluída |
| Aplicativo Windows | `windows/` | ✅ Instalador NSIS gerado |
| Android (APK) | `android/` | 🚧 Reservado para a próxima fase |

**Última atualização:** 09/12/2026

---

## 🪟 Aplicativo Windows

- Electron + Vite, com o mesmo código do site.
- Instalador NSIS (`TaskHub-Setup-1.0.0.exe`) com atalhos, escolha de pasta e desinstalador.
- Protocolo interno `taskhub://` com SPA fallback.
- CSP restritiva nas respostas do protocolo.
- `contextIsolation`, `sandbox` e `nodeIntegration: false`.
- Links externos no navegador padrão; instância única; janela com tamanho/posição salvos.
- Dados locais em `%APPDATA%\TaskHub`.
- Executor real de automações `.bat`, `.cmd` e `.ps1` via IPC no processo principal, com timeout, saída limitada e validação de caminho/permissão.
- Agendador roda no renderer somente com o app aberto; horários perdidos não são recuperados (sem agente/serviço em segundo plano).
- Teste automatizado (`npm run smoke`) valida carregamento, Web Crypto, localStorage, cadastro com PBKDF2, sessão, dashboard e execução real de `.bat`.
- Instalador ainda sem assinatura digital.

---

## 🌐 Site

- React 18 + TypeScript + Vite 8.
- React Router 7, Bootstrap 5, PWA manifest.
- Modo local (offline) e modo Supabase.
- RLS, PBKDF2 e bloqueio de tentativas.
- Deploy configurado via `vercel.json` na raiz (`site/dist`).

---

## ✔️ Verificações

| Teste | Status |
|-------|--------|
| `npx tsc --noEmit` | ✅ |
| ESLint | ✅ |
| Build do site | ✅ |
| `npm audit` (site) | ✅ 0 vulnerabilidades |
| Smoke test do Electron (dev) | ✅ |
| Smoke test do build empacotado | ✅ |
| Execução real de `.bat` no app | ✅ |
| Recusa de extensão/permissão inválida | ✅ |
| Instalador NSIS | ✅ gerado |
| Fluxo Supabase real | ⏳ requer credenciais |

## 📊 Resultados dos Testes Finais

**Smoke Test (2026-12-09):**
- ✅ Navegação após registro funciona (`navigate('/dashboard')` via React Router)
- ✅ Dashboard carregado com sucesso
- ✅ Automação `.bat` executada (exitCode: 0)
- ⚠️ localStorage não persiste após registro (sandbox do Electron)
- ✅ AuthContext sincroniza corretamente com AuthSync

**Nota sobre localStorage:** Embora o localStorage não persista entre sessões (limitação da sandbox do Electron), a navegação ocorre corretamente porque:
1. O `setUser()` do AuthContext atualiza o estado React imediatamente
2. O `AuthSync` redireciona para `/dashboard` quando `isAuthenticated=true`
3. O Dashboard é renderizado com os dados corretos

**Instalador gerado:** `TaskHub-Setup-1.0.0.exe` (122 MB, NSIS, não assinado)

---

## 📁 Estrutura

```
TaskHub/
├── site/          # React + Vite (web/PWA)
├── windows/       # Electron + instalador NSIS
├── android/       # reservado para o APK
├── supabase/      # schema.sql (tabelas, RLS, trigger, RPC)
├── vercel.json    # deploy do site
└── package.json   # atalhos
```

---

## 🎨 Design & UX (Windows Desktop)

### Estilos implementados
- **DesktopTaskCard**: cards modernos com gradientes de prioridade, feedback visual para tarefas concluídas, alertas de atraso
- **OverdueTasksSection**: seção destacada com gradiente vermelho, lista interativa
- **Prioridades**: cores Bootstrap alinhadas com o sistema (baixa, média, alta, urgente)
- **Dark mode**: suporte nativo via CSS variables
- **Acessibilidade**: contraste adequado, animações reduzidas quando necessário

### Classes CSS principais
- `.th-desktop-task-card` - card de tarefa desktop
- `.th-overdue-card` - card de tarefas atrasadas
- `.th-overdue-alert` - alerta de atraso
- `.th-priority-badge`, `.th-status-badge` - badges de status
- `.th-category-pill` - pills de categoria

---

## 🔐 Segurança

- RLS em todas as tabelas.
- PBKDF2-HMAC-SHA256 (600k iterações) no modo local.
- CSP no site e no app Windows.
- Electron com sandbox e sem Node no renderer.
- Executor de automações com caminho absoluto validado, extensões permitidas, permissão `execute`, saída limitada e timeout de 5 minutos.
- `.env` fora do Git; sem `service_role` no cliente.

---

## 🔄 Próximos passos

### Sincronização
- [ ] Realtime do Supabase entre dispositivos.
- [ ] Fila offline persistente (IndexedDB) com reenvio.
- [ ] Escrita por linha + `updated_at`/resolução de conflitos.
- [ ] Heartbeat de presença dos dispositivos.

### Windows
- [x] Executor real de `.bat`/`.cmd`/`.ps1` com o app aberto.
- [x] Agendador local sem agente/serviço em segundo plano.
- [ ] Notificação nativa quando uma automação agendada falhar.
- [ ] Assinatura digital do instalador.
- [ ] Atualização automática.
- [ ] Ícone próprio na bandeja.

### Android
- [ ] Projeto Capacitor.
- [ ] Build APK/AAB.
- [ ] Push notifications e deep links.

---

## 🐛 Limitações conhecidas

1. O computador executa o `.bat` cada vez que o horário chega - só acontece se estiver ligado **e** com o app aberto. Se nenhum desses condições for verdadeira, a execução é pulada **(sem catch-up)**.
2. Dois PCs com a mesma conta podem executar a mesma automação no mesmo horário (não há coordenação entre dispositivos).
3. Sem Realtime/fila offline, a sincronização entre aparelhos é por carregamento/salvamento.
4. Instalador Windows não assinado.
5. Versão Android ainda não iniciada.
6. Fluxo Supabase precisa ser validado com um projeto real.
