-- CreateTable
CREATE TABLE "fixed_chart_programs" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "airline" TEXT NOT NULL,
    "flatMiles" INTEGER,
    "bands" JSONB NOT NULL DEFAULT '[]',
    "mileCostBrl" DECIMAL(10,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sourceUrl" TEXT NOT NULL,
    "sourceKind" TEXT NOT NULL,
    "checkedAt" DATE NOT NULL,
    "siteUrl" TEXT NOT NULL,
    "instructions" TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fixed_chart_programs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "fixed_chart_programs_slug_key" ON "fixed_chart_programs"("slug");


-- Tabelas pré-carregadas (valores editáveis no painel).
INSERT INTO "fixed_chart_programs" ("id", "slug", "name", "airline", "flatMiles", "bands", "sourceUrl", "sourceKind", "checkedAt", "siteUrl", "instructions", "updatedAt") VALUES
(
  'prog_aadvantage', 'aadvantage', 'AAdvantage (American Airlines)', 'GOL', 7500, '[]',
  'https://loyaltylobby.com/2026/03/13/american-airlines-aadvantage-award-on-gol-enhanced-several-tiers-partially-dynamic/',
  'não oficial', '2026-12-12', 'https://www.aa.com/',
  ARRAY[
    'Entre na sua conta AAdvantage em aa.com. A busca com milhas funciona melhor logado.',
    'Na caixa de reserva, marque "Redeem miles" e escolha "One way".',
    'Digite a origem, o destino e uma das datas sugeridas.',
    'Nos resultados, procure voos operados pela GOL. O preço de tabela é o menor: 7.500 milhas por trecho (classe X), mesmo com conexão.',
    'Valores como 14.000, 26.000 ou 37.000 são tarifas acima da tabela. Nesse caso, tente outra data sugerida.',
    'A disponibilidade de tabela costuma aparecer algumas semanas antes do voo ou bem perto da data.',
    'As taxas de embarque são cobradas à parte, em dinheiro.'
  ],
  CURRENT_TIMESTAMP
),
(
  'prog_flyingclub', 'flying-club', 'Flying Club (Virgin Atlantic)', 'LATAM', NULL,
  '[{"ateMilhasVoadas":250,"milhas":7500},{"ateMilhasVoadas":400,"milhas":12500},{"ateMilhasVoadas":550,"milhas":17500},{"ateMilhasVoadas":1250,"milhas":22500},{"ateMilhasVoadas":4000,"milhas":25000}]',
  'https://www.virginatlantic.com/en-US/flying-club/airline-partners/latam-airlines',
  'oficial', '2026-12-12', 'https://www.virginatlantic.com/en-US',
  ARRAY[
    'Entre na sua conta Flying Club em virginatlantic.com.',
    'Abra a busca de voos, marque a opção de pagar com pontos (reward seats) e escolha só ida.',
    'Digite a origem, o destino e uma das datas sugeridas. Só voos operados pela LATAM entram nessa tabela.',
    'O preço depende da distância de cada trecho. Com conexão, o preço de cada trecho é somado.',
    'Se aparecer que não há disponibilidade, tente outra data sugerida.',
    'Taxas e encargos são cobrados à parte, em dinheiro.'
  ],
  CURRENT_TIMESTAMP
);
