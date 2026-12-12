-- Novos programas de tabela fixa: Iberia (Avios) na LATAM e TAP Miles&Go na Azul/GOL.
-- Valores editáveis no painel. ON CONFLICT para não sobrescrever ajustes já feitos.
INSERT INTO "fixed_chart_programs" ("id", "slug", "name", "airline", "flatMiles", "bands", "sourceUrl", "sourceKind", "checkedAt", "siteUrl", "instructions", "updatedAt") VALUES
(
  'prog_iberia', 'iberia', 'Iberia Club / Iberia Plus (Avios)', 'LATAM', NULL,
  '[{"ateMilhasVoadas":650,"milhas":6000},{"ateMilhasVoadas":1151,"milhas":9000},{"ateMilhasVoadas":2000,"milhas":11000},{"ateMilhasVoadas":3000,"milhas":13000},{"ateMilhasVoadas":4000,"milhas":20750}]',
  'https://ticobrazileiro.com.br/iberia-club-avios-guia-completo/',
  'não oficial', '2026-12-12', 'https://www.iberia.com/br/',
  ARRAY[
    'Entre na sua conta Iberia em iberia.com (site do Brasil).',
    'No menu de voos, escolha a opção de voar com Avios e busque só ida. Ida e volta se emite em duas reservas.',
    'Digite a origem, o destino e uma das datas sugeridas. Só voos operados pela LATAM entram nessa tabela.',
    'O preço depende da distância de cada trecho. Com conexão, o preço de cada trecho é somado, então prefira voo direto.',
    'No fim da página, escolha pagar só com Avios (a opção Avios + dinheiro muda a conta).',
    'Se o voo LATAM não aparecer, tente outra data sugerida. Se nenhuma data mostrar LATAM, a Iberia pode ter restringido a emissão: confirme no atendimento antes de comprar ou transferir pontos.',
    'Taxas de embarque são cobradas à parte, em dinheiro.',
    'Como ter Avios: comprar no site da Iberia (vale em promoções de bônus) ou transferir pontos do cartão (Esfera 2:1, Livelo 3,5:1, segundo blogs; confira a proporção e o bônus do dia).'
  ],
  CURRENT_TIMESTAMP
),
(
  'prog_tap', 'tap', 'TAP Miles&Go', 'Azul (ou GOL)', 45000, '[]',
  'https://passageirodeprimeira.com/tap-reajuste-tabela-fixa/',
  'não oficial', '2026-12-12', 'https://www.flytap.com/en-us/miles-and-go/partners',
  ARRAY[
    'Voos da Azul (e da GOL, que aparece como parceira no site da TAP) não são emitidos pelo site: a emissão é feita pela central de atendimento TAP Miles&Go.',
    'Antes de ligar, confira na própria Azul ou GOL se há voo na origem, destino e data sugerida. A TAP só emite se houver assento de prêmio liberado pela parceira.',
    'Peça a emissão só ida, em econômica, informando número do voo e data. Ida e volta são dois trechos.',
    'Preço por zona, não por distância: dentro da América do Sul a tabela passou de 35.000 para 45.000 milhas por trecho em 03/05/2026. Confirme o valor com o atendente antes de fechar.',
    'Com esse preço, a TAP só costuma compensar em trechos longos e caros na Smiles. Compare o valor em reais que o app mostra.',
    'Taxas de embarque são cobradas à parte, em dinheiro.',
    'Como ter milhas TAP: comprar no site da TAP (vale em promoções) ou transferir pontos Livelo (1:1, segundo blogs; confira o bônus do dia).'
  ],
  CURRENT_TIMESTAMP
)
ON CONFLICT ("slug") DO NOTHING;
