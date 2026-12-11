# FIGHT CLUB Online

O jogo e o servidor WebSocket são hospedados juntos no mesmo serviço.

## Publicação gratuita (uma única configuração)

1. Envie esta pasta para um repositório GitHub seu (ou faça upload do ZIP e extraia).
2. No Render, escolha **New + → Blueprint** e conecte o repositório.
3. O Render detecta `render.yaml`; confirme a criação do serviço `fight-club-online`.
4. Aguarde o deploy terminar e abra a URL HTTPS criada pelo Render.
5. Compartilhe a mesma URL com seu amigo. Um cria a sala e envia o código de 5 dígitos; o outro entra com esse código.

Não altere URL de WebSocket: o HTML usa automaticamente `wss://` quando servido por HTTPS.

## Rodar localmente para teste

Requer Node.js 18 ou superior:

```bash
npm install
npm start
```

Abra http://localhost:3000 em dois navegadores/dispositivos na mesma rede (para testar localmente, exponha a porta 3000 ou use a hospedagem).

## Limitações técnicas

Esta versão usa servidor WebSocket para pareamento e retransmissão de inputs/ações. Ela **não implementa rollback determinístico**; o jogo atual ainda possui simulação local e pode apresentar divergência/atraso em conexões ruins. O plano gratuito do Render pode suspender o serviço após inatividade e demorar para acordar.
