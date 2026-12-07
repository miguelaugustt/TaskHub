# TaskHub — Status do Projeto

## Versões

| Versão | Pasta | Status |
|--------|-------|--------|
| Site / PWA | `site/` | ✅ Concluída |
| Aplicativo Windows | `windows/` | ✅ Instalador NSIS gerado |
| Android (APK) | `android/` | 🚧 Reservado para a próxima fase |

**Última atualização:** 07/12/2026

---

## 🪟 Aplicativo Windows

- Electron + Vite, com o mesmo código do site.
- Instalador NSIS (`TaskHub-Setup-1.0.0.exe`) com atalhos, escolha de pasta e desinstalador.
- Protocolo interno `taskhub://` com SPA fallback.
- CSP restritiva nas respostas do protocolo.
- `contextIsolation`, `sandbox` e `nodeIntegration: false`.
- Links externos no navegador padrão; instância única; janela com tamanho/posição salvos.
- Dados locais em `%APPDATA%\TaskHub`.
- Teste automatizado (`npm run smoke`) valida carregamento, Web Crypto, localStorage, cadastro com PBKDF2, sessão e dashboard.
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
| Instalador NSIS | ✅ gerado |
| Fluxo Supabase real | ⏳ requer credenciais |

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

## 🔐 Segurança

- RLS em todas as tabelas.
- PBKDF2-HMAC-SHA256 (600k iterações) no modo local.
- CSP no site e no app Windows.
- Electron com sandbox e sem Node no renderer.
- `.env` fora do Git; sem `service_role` no cliente.

---

## 🔄 Próximos passos

### Sincronização
- [ ] Realtime do Supabase entre dispositivos.
- [ ] Fila offline persistente (IndexedDB) com reenvio.
- [ ] Escrita por linha + `updated_at`/resolução de conflitos.
- [ ] Heartbeat de presença dos dispositivos.

### Windows
- [ ] Assinatura digital do instalador.
- [ ] Atualização automática.
- [ ] Agente local para executar `.bat` de verdade.
- [ ] Ícone próprio na bandeja e notificações nativas.

### Android
- [ ] Projeto Capacitor.
- [ ] Build APK/AAB.
- [ ] Push notifications e deep links.

---

## 🐛 Limitações conhecidas

1. Automações executam de forma simulada; falta o agente Windows.
2. Sem Realtime/fila offline, a sincronização entre aparelhos é por carregamento/salvamento.
3. Instalador Windows não assinado.
4. Versão Android ainda não iniciada.
5. Fluxo Supabase precisa ser validado com um projeto real.
