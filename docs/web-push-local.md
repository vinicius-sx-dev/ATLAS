# Validação Web Push nativa em Firefox (sem serviço pago)

O adaptador real Web Push permanece inalterado: VAPID, RFC 8291 (aes128gcm), HTTPS, validação estrita de chaves/subscrições e lista de provedores. O broker deste teste fica exclusivamente em `tests/browser/push-native.browser.ts`; não existe em produção nem é empacotado como serviço Atlas.

O Firefox Desktop implementa o transporte de push por WebSocket com o serviço Autopush. Referências técnicas consultadas em 17/12/2026: [Firefox Source Docs — Push](https://source.firefox.dev/docs/dom/push/index.html), [autopush-rs architecture](https://mozilla-services.github.io/autopush-rs/architecture.html) e [autopush websocket](https://autopush.readthedocs.io/en/latest/_modules/autopush/websocket.html). O teste usa o browser real Firefox 146.0.1; configura explicitamente somente um perfil efêmero para permitir um servidor WS local. A concessão da permissão usa preferência nativa do perfil de teste, não override de APIs JavaScript. O servidor local devolve o endpoint HTTPS que conecta o adaptador a uma sessão WebSocket. A conexão HTTPS do worker verifica o certificado de teste (CA explicitamente configurada); a exceção para WS não seguro reside no perfil local isolado.

O fluxo clica no botão real de opt-in, usa `Notification.requestPermission` e `PushManager.subscribe`, verifica endpoint, chaves nativas e persistência, agenda uma revisão devida por worker real, envia o payload criptografado por HTTPS sem decifrar no broker, encaminha o payload pela conexão do Firefox, confirma ACK nativo código 100 e a notificação via `ServiceWorkerRegistration.getNotifications`. Após revogar no botão real, verifica remoção no banco, inscrição nativa nula e ausência de novas entregas. Nenhum evento Push é injetado por CDP ou JavaScript. O protocolo loopback não demonstra interoperabilidade com servidores externos da Mozilla, Google ou Apple, alcance mobile físico ou entrega exterior. A aplicação não envia dados pedagógicos na notificação.

Execução local:
```sh
pnpm exec playwright-core install firefox
ATLAS_NATIVE_PUSH_FIREFOX=1 ATLAS_TEST_DATABASE_URL=postgresql://... node --test tests/browser/push-native.browser.ts
```
O banco de testes deve permitir criar banco isolado. CI instala Chromium e Firefox e exige o caso nativo, além dos casos SMTP, cron, retry, dedupe e cancelamento testados. O teste não deve ser interpretado como substituto da conferência de permissões e notificações reais do dispositivo humano.
