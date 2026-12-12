# Caça Milhas

Monitor pessoal de passagens Smiles (e, na Fase 2, GOL em dinheiro). Cadastra trechos com janelas de datas
flexíveis, consulta a tarifa Clube Smiles, calcula o custo equivalente em reais pelo valor do milheiro e avisa no
Telegram quando o preço atinge o alvo.

## Estrutura

| Pasta | O que é |
| --- | --- |
| `packages/core` | Regras puras e testadas: janela de datas, cálculo do milheiro, leitura do JSON da Smiles, detecção de bloqueio, oportunidades, cooldown e mensagens do Telegram. |
| `apps/worker` | Worker BullMQ: agendador, consultas à Smiles com Playwright, avaliação de preços e alertas. |
| `apps/web` | Painel Next.js: rotas, configurações, saúde do coletor, "Buscar agora" e "Retomar coletor". |
| `prisma` | Esquema e migrações do Postgres. |

## Como a coleta funciona

A coleta é simples e transparente, por decisão do projeto:

- Chromium comum do Playwright, **sem** plugins de stealth, **sem** proxy e sem nada para esconder a automação.
- O worker abre a página de busca da Smiles já preenchida e lê a resposta JSON da busca. Imagens, fontes e mídia não são baixadas.
- Uma consulta por vez, com no mínimo 30 s entre consultas e mais até 15 s aleatórios. Cada varredura de rota tem
  limite de consultas (`MAX_SEARCHES_PER_RUN`, padrão 12). Ida e volta é consultada como dois trechos de somente ida
  (datas de ida + datas de volta), o que evita consultar cada combinação.
- **Quando a Smiles bloqueia** (HTTP 403, 406 ou 429, página de captcha/desafio, ou a busca que nunca responde), o
  worker registra o bloqueio, **pausa o coletor** e avisa uma vez no Telegram. Não há retentativa nem contorno: as
  consultas pendentes ficam paradas até alguém clicar em **Retomar coletor** no painel.
- Erros comuns (página que não abre, HTTP 5xx) são registrados e tentados mais uma vez após 10 minutos.

A busca da Smiles não traz a taxa de embarque, então o custo equivalente usa uma **taxa estimada por trecho**
configurável no painel.

## Rodando com Docker (Easypanel)

Passo a passo do Easypanel: [docs/deploy-easypanel.md](docs/deploy-easypanel.md).

Localmente:

```bash
cp .env.example .env   # preencha as senhas e o Telegram
docker compose -f docker-compose.yml -f docker-compose.local.yml up -d --build
```

O painel fica em `http://localhost:3000` (login com `PAINEL_USUARIO` e `PAINEL_SENHA`). O serviço `web` aplica as
migrações ao subir. No Easypanel, crie um app a partir deste repositório usando o `docker-compose.yml`, ou crie
Postgres e Redis como serviços e dois apps com `Dockerfile.web` e `Dockerfile.worker`.

Depois de subir: em **Configurações**, preencha o valor do milheiro, a taxa estimada e o chat id do Telegram; em
**Nova rota**, cadastre o trecho.

Para testar o fluxo inteiro sem consultar a Smiles, use `FLIGHT_PROVIDER=exemplo` (preços inventados). Com
`EXEMPLO_BLOQUEAR=1` ele simula um bloqueio 403.

## Desenvolvimento

```bash
npm install
npx prisma generate
npm test             # testes do núcleo
npm run build        # núcleo, worker e painel
DATABASE_URL=... npx prisma migrate deploy
DATABASE_URL=... REDIS_URL=... FLIGHT_PROVIDER=exemplo npm run dev:worker
DATABASE_URL=... REDIS_URL=... PAINEL_SENHA=teste npm run dev:web
```

## Variáveis

| Variável | Onde | Padrão | Para quê |
| --- | --- | --- | --- |
| `DATABASE_URL` | web, worker | | Postgres |
| `REDIS_URL` | web, worker | `redis://localhost:6379` | Filas |
| `PAINEL_USUARIO` | web | `admin` | Usuário do login do painel |
| `PAINEL_SENHA` | web | | Senha do painel (obrigatória) |
| `TELEGRAM_BOT_TOKEN` | worker | | Bot do Telegram |
| `TELEGRAM_CHAT_ID` | worker | | Chat que recebe os alertas (o valor salvo no painel tem prioridade) |
| `FLIGHT_PROVIDER` | worker | `smiles` | `smiles` ou `exemplo` |
| `SEARCH_MIN_INTERVAL_MS` | worker | `30000` | Intervalo mínimo entre consultas |
| `SEARCH_JITTER_MS` | worker | `15000` | Espera aleatória extra |
| `MAX_SEARCHES_PER_RUN` | worker | `12` | Limite de consultas por varredura |
| `SEARCH_TIMEOUT_MS` | worker | `60000` | Espera máxima pela resposta da busca |
| `SCHEDULER_EVERY_MS` | worker | `300000` | Frequência com que o agendador olha as rotas |
| `MAX_ALERTS_PER_RUN` | worker | `3` | Máximo de alertas por varredura |
