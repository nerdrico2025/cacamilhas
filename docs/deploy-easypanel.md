# Deploy no Easypanel

O jeito mais simples é um único serviço **Compose** que sobe tudo do `docker-compose.yml`: Postgres, Redis,
painel (`web`) e coletor (`worker`). O painel aplica as migrações do banco sozinho ao subir.

## 1. Pegar o chat ID do Telegram

1. No Telegram, abra o seu bot (o do token do @BotFather) e mande `/start` ou qualquer mensagem.
2. No navegador, abra `https://api.telegram.org/bot<TOKEN>/getUpdates`, trocando `<TOKEN>` pelo token inteiro
   (fica `.../bot123456:ABC-xyz/getUpdates`).
3. Procure `"chat":{"id":` na resposta. O número logo depois é o chat ID (ex.: `123456789`).
   - Se aparecer `"result":[]`, mande outra mensagem ao bot e recarregue a página.
   - Para receber num grupo, adicione o bot ao grupo, mande uma mensagem lá e use o id do grupo (começa com `-`).

## 2. Variáveis

| Variável | Obrigatória | O que colocar |
| --- | --- | --- |
| `POSTGRES_PASSWORD` | sim | Senha do banco. Use só letras e números, porque ela entra na URL de conexão. |
| `PAINEL_USUARIO` | não | Usuário do login do painel (padrão `admin`). |
| `PAINEL_SENHA` | sim | Senha para entrar no painel. Trocar a senha encerra as sessões abertas. |
| `TELEGRAM_BOT_TOKEN` | sim, para alertas | Token do @BotFather. |
| `TELEGRAM_CHAT_ID` | sim, para alertas | O número do passo 1. Também dá para salvar pelo painel em Configurações. |
| `FLIGHT_PROVIDER` | não | `smiles` (padrão) ou `exemplo` (preços falsos, para testar sem consultar a Smiles). |
| `SEARCH_MIN_INTERVAL_MS`, `SEARCH_JITTER_MS`, `MAX_SEARCHES_PER_RUN` | não | Ritmo das consultas. Os padrões (30 s + até 15 s, 12 por varredura) já são moderados. |

## 3. Criar o serviço

1. No Easypanel, abra (ou crie) um projeto e clique em **+ Service** → **Compose**.
2. Em **Source**, escolha **Git** e preencha:
   - **Repository URL**: `https://github.com/nerdrico2025/cacamilhas.git`
   - **Branch**: `main`
   - **Build Path**: `/`
   - **Docker Compose File**: `docker-compose.yml`
3. Em **Environment**, ligue **Create .env file** e cole, com os seus valores:

   ```env
   POSTGRES_PASSWORD=umasenhaforte123
   PAINEL_USUARIO=rafael
   PAINEL_SENHA=outrasenha
   TELEGRAM_BOT_TOKEN=123456:ABC-xyz
   TELEGRAM_CHAT_ID=123456789
   FLIGHT_PROVIDER=exemplo
   ```

   Comece com `FLIGHT_PROVIDER=exemplo` para validar tudo sem consultar a Smiles (passo 5).
4. Clique em **Deploy**. O primeiro build demora alguns minutos (a imagem do worker traz o Chromium).
5. Nos logs do serviço `web`, deve aparecer `All migrations have been successfully applied`. No `worker`, deve
   aparecer `[worker] provedor: exemplo; ...`.

## 4. Domínio

1. Em **Domains**, adicione um domínio (ou use o subdomínio que o Easypanel oferece).
2. Aponte para o serviço **web**, porta **3000**, protocolo **HTTP** (o Easypanel cuida do HTTPS).
3. Abra o endereço e entre com `PAINEL_USUARIO` e `PAINEL_SENHA`. A sessão dura 30 dias.

Não ponha domínio no Postgres, no Redis nem no worker.

## 5. Primeiro teste

1. Em **Configurações**, confira o valor do milheiro e a taxa de embarque estimada.
2. Em **Nova rota**, cadastre uma rota de teste com um preço-alvo alto (ex.: R$ 2.000), para o alerta disparar.
3. Na página da rota, clique em **Buscar agora**. Com o provedor `exemplo` e o ritmo padrão, cada data leva de 30
   a 45 s. Ao terminar, o Telegram deve receber a mensagem de oportunidade.
4. Deu certo? Exclua a rota de teste (os preços falsos vão junto), troque para `FLIGHT_PROVIDER=smiles` no
   **Environment** e clique em **Deploy** de novo.

## 6. Quando a Smiles bloquear

É provável que a Smiles barre o IP da VPS. Quando isso acontece (403, 406, 429, captcha ou busca que nunca
responde), o worker registra o bloqueio, pausa o coletor e manda **uma** mensagem no Telegram. Ele não tenta
contornar. O painel mostra o aviso e o botão **Retomar coletor**; as consultas que faltavam continuam de onde
pararam quando você retomar.

## Atualizações

Depois de cada merge no `main`, clique em **Deploy** no serviço. Os dados ficam nos volumes `pgdata` e
`redisdata`; não renomeie os serviços do compose sem fazer backup antes.

## Rodar localmente

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

O arquivo `docker-compose.local.yml` só publica o painel em `http://localhost:3000`.
