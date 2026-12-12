/**
 * Lista local de aeroportos: os do Brasil com voos regulares e os principais destinos
 * internacionais a partir daqui. Serve para mostrar o nome da cidade junto da sigla
 * e para a busca do formulário de rotas. As coordenadas (lat, lon) só existem onde a
 * tabela fixa precisa da distância.
 */
export interface Aeroporto {
  iata: string;
  cidade: string;
  /** Nome curto do aeroporto, quando ajuda a distinguir (Galeão, Congonhas…). */
  nome?: string;
  /** Sigla do estado, para aeroportos do Brasil. */
  uf?: string;
  /** País, para aeroportos fora do Brasil. */
  pais?: string;
  coords?: [number, number];
}

const A = (iata: string, cidade: string, uf: string, nome?: string, coords?: [number, number]): Aeroporto => ({ iata, cidade, uf, nome, coords });
const X = (iata: string, cidade: string, pais: string, nome?: string): Aeroporto => ({ iata, cidade, pais, nome });

export const LISTA_AEROPORTOS: readonly Aeroporto[] = [
  // Capitais e principais aeroportos do Brasil
  A("GRU", "São Paulo", "SP", "Guarulhos", [-23.4356, -46.4731]),
  A("CGH", "São Paulo", "SP", "Congonhas", [-23.6261, -46.6564]),
  A("VCP", "Campinas", "SP", "Viracopos", [-23.0074, -47.1345]),
  A("GIG", "Rio de Janeiro", "RJ", "Galeão", [-22.8099, -43.2506]),
  A("SDU", "Rio de Janeiro", "RJ", "Santos Dumont", [-22.9105, -43.1631]),
  A("CNF", "Belo Horizonte", "MG", "Confins", [-19.6244, -43.9719]),
  A("PLU", "Belo Horizonte", "MG", "Pampulha", [-19.8512, -43.9506]),
  A("BSB", "Brasília", "DF", undefined, [-15.8692, -47.9208]),
  A("SSA", "Salvador", "BA", undefined, [-12.9086, -38.3225]),
  A("REC", "Recife", "PE", "Guararapes", [-8.1265, -34.9236]),
  A("FOR", "Fortaleza", "CE", "Pinto Martins", [-3.7763, -38.5326]),
  A("NAT", "Natal", "RN", "São Gonçalo do Amarante", [-5.7681, -35.3761]),
  A("MCZ", "Maceió", "AL", "Zumbi dos Palmares", [-9.5108, -35.7917]),
  A("AJU", "Aracaju", "SE", undefined, [-10.984, -37.0703]),
  A("JPA", "João Pessoa", "PB", "Castro Pinto", [-7.1484, -34.9504]),
  A("SLZ", "São Luís", "MA", undefined, [-2.5854, -44.2341]),
  A("THE", "Teresina", "PI", undefined, [-5.0599, -42.8235]),
  A("BEL", "Belém", "PA", "Val-de-Cans", [-1.3793, -48.4763]),
  A("MAO", "Manaus", "AM", "Eduardo Gomes", [-3.0386, -60.0497]),
  A("POA", "Porto Alegre", "RS", "Salgado Filho", [-29.9944, -51.1714]),
  A("CWB", "Curitiba", "PR", "Afonso Pena", [-25.5285, -49.1758]),
  A("FLN", "Florianópolis", "SC", "Hercílio Luz", [-27.6703, -48.5525]),
  A("CGB", "Cuiabá", "MT", "Marechal Rondon", [-15.6529, -56.1167]),
  A("CGR", "Campo Grande", "MS", undefined, [-20.4687, -54.6725]),
  A("GYN", "Goiânia", "GO", "Santa Genoveva", [-16.632, -49.2207]),
  A("VIX", "Vitória", "ES", undefined, [-20.2581, -40.2864]),
  A("PMW", "Palmas", "TO", undefined, [-10.2915, -48.357]),
  A("PVH", "Porto Velho", "RO", undefined, [-8.7093, -63.9023]),
  A("RBR", "Rio Branco", "AC", undefined, [-9.8689, -67.8981]),
  A("BVB", "Boa Vista", "RR", undefined, [2.8463, -60.6922]),
  A("MCP", "Macapá", "AP", undefined, [0.0507, -51.0722]),
  // Demais cidades do Brasil
  A("NVT", "Navegantes", "SC", undefined, [-26.88, -48.6514]),
  A("JOI", "Joinville", "SC", undefined, [-26.2245, -48.7974]),
  A("XAP", "Chapecó", "SC", undefined, [-27.1342, -52.6566]),
  A("IGU", "Foz do Iguaçu", "PR", "Cataratas", [-25.6003, -54.4873]),
  A("LDB", "Londrina", "PR", undefined, [-23.3336, -51.1301]),
  A("MGF", "Maringá", "PR", undefined, [-23.4761, -52.0162]),
  A("CAC", "Cascavel", "PR"),
  A("CXJ", "Caxias do Sul", "RS", undefined, [-29.1971, -51.1875]),
  A("PFB", "Passo Fundo", "RS"),
  A("PET", "Pelotas", "RS"),
  A("STM", "Santarém", "PA", undefined, [-2.4247, -54.7858]),
  A("MAB", "Marabá", "PA", undefined, [-5.3686, -49.138]),
  A("CKS", "Parauapebas", "PA", "Carajás"),
  A("ATM", "Altamira", "PA"),
  A("IOS", "Ilhéus", "BA", undefined, [-14.816, -39.0333]),
  A("BPS", "Porto Seguro", "BA", undefined, [-16.4386, -39.0809]),
  A("VDC", "Vitória da Conquista", "BA"),
  A("LEC", "Lençóis", "BA", "Chapada Diamantina"),
  A("BRA", "Barreiras", "BA"),
  A("UDI", "Uberlândia", "MG", undefined, [-18.8836, -48.2253]),
  A("MOC", "Montes Claros", "MG", undefined, [-16.7069, -43.8189]),
  A("UBA", "Uberaba", "MG"),
  A("IZA", "Juiz de Fora", "MG", "Zona da Mata"),
  A("GVR", "Governador Valadares", "MG"),
  A("IPN", "Ipatinga", "MG", "Usiminas"),
  A("VAG", "Varginha", "MG"),
  A("RAO", "Ribeirão Preto", "SP", undefined, [-21.1364, -47.7767]),
  A("SJP", "São José do Rio Preto", "SP", undefined, [-20.8166, -49.4065]),
  A("SJK", "São José dos Campos", "SP"),
  A("PPB", "Presidente Prudente", "SP"),
  A("ARU", "Araçatuba", "SP"),
  A("MII", "Marília", "SP"),
  A("JTC", "Bauru", "SP", "Arealva"),
  A("SSZ", "Santos", "SP", "Guarujá", [-23.9281, -46.2994]),
  A("CFB", "Cabo Frio", "RJ"),
  A("MEA", "Macaé", "RJ"),
  A("CAW", "Campos dos Goytacazes", "RJ"),
  A("JDO", "Juazeiro do Norte", "CE", undefined, [-7.2189, -39.2701]),
  A("JJD", "Jericoacoara", "CE", undefined, [-2.9067, -40.3581]),
  A("FEN", "Fernando de Noronha", "PE", undefined, [-3.8549, -32.4233]),
  A("PNZ", "Petrolina", "PE", undefined, [-9.3624, -40.5691]),
  A("CPV", "Campina Grande", "PB", undefined, [-7.2699, -35.8964]),
  A("IMP", "Imperatriz", "MA", undefined, [-5.5313, -47.46]),
  A("PHB", "Parnaíba", "PI", undefined, [-2.8939, -41.7319]),
  A("AUX", "Araguaína", "TO"),
  A("CLV", "Caldas Novas", "GO"),
  A("RVD", "Rio Verde", "GO"),
  A("OPS", "Sinop", "MT"),
  A("ROO", "Rondonópolis", "MT"),
  A("AFL", "Alta Floresta", "MT"),
  A("BYO", "Bonito", "MS"),
  A("CMG", "Corumbá", "MS"),
  A("DOU", "Dourados", "MS"),
  A("TJL", "Três Lagoas", "MS"),
  A("TBT", "Tabatinga", "AM"),
  A("TFF", "Tefé", "AM"),
  A("CZS", "Cruzeiro do Sul", "AC"),
  // Internacionais mais procurados a partir do Brasil
  X("EZE", "Buenos Aires", "Argentina", "Ezeiza"),
  X("AEP", "Buenos Aires", "Argentina", "Aeroparque"),
  X("BRC", "Bariloche", "Argentina"),
  X("MDZ", "Mendoza", "Argentina"),
  X("COR", "Córdoba", "Argentina"),
  X("SCL", "Santiago", "Chile"),
  X("MVD", "Montevidéu", "Uruguai"),
  X("PDP", "Punta del Este", "Uruguai"),
  X("ASU", "Assunção", "Paraguai"),
  X("LIM", "Lima", "Peru"),
  X("CUZ", "Cusco", "Peru"),
  X("BOG", "Bogotá", "Colômbia"),
  X("CTG", "Cartagena", "Colômbia"),
  X("UIO", "Quito", "Equador"),
  X("PTY", "Cidade do Panamá", "Panamá", "Tocumen"),
  X("SJO", "San José", "Costa Rica"),
  X("PUJ", "Punta Cana", "República Dominicana"),
  X("AUA", "Aruba", "Aruba"),
  X("CUR", "Curaçao", "Curaçao"),
  X("HAV", "Havana", "Cuba"),
  X("CUN", "Cancún", "México"),
  X("MEX", "Cidade do México", "México"),
  X("MIA", "Miami", "Estados Unidos"),
  X("FLL", "Fort Lauderdale", "Estados Unidos"),
  X("MCO", "Orlando", "Estados Unidos"),
  X("JFK", "Nova York", "Estados Unidos", "JFK"),
  X("EWR", "Nova York", "Estados Unidos", "Newark"),
  X("ATL", "Atlanta", "Estados Unidos"),
  X("IAH", "Houston", "Estados Unidos"),
  X("DFW", "Dallas", "Estados Unidos"),
  X("LAX", "Los Angeles", "Estados Unidos"),
  X("YYZ", "Toronto", "Canadá"),
  X("LIS", "Lisboa", "Portugal"),
  X("OPO", "Porto", "Portugal"),
  X("MAD", "Madri", "Espanha", "Barajas"),
  X("BCN", "Barcelona", "Espanha"),
  X("CDG", "Paris", "França", "Charles de Gaulle"),
  X("ORY", "Paris", "França", "Orly"),
  X("LHR", "Londres", "Reino Unido", "Heathrow"),
  X("FCO", "Roma", "Itália", "Fiumicino"),
  X("MXP", "Milão", "Itália", "Malpensa"),
  X("FRA", "Frankfurt", "Alemanha"),
  X("AMS", "Amsterdã", "Holanda"),
  X("ZRH", "Zurique", "Suíça"),
  X("DXB", "Dubai", "Emirados Árabes"),
  X("DOH", "Doha", "Catar"),
  X("JNB", "Joanesburgo", "África do Sul"),
];

const POR_IATA = new Map(LISTA_AEROPORTOS.map((a) => [a.iata, a]));
const AEROPORTOS_POR_CIDADE = new Map<string, number>();
for (const a of LISTA_AEROPORTOS) {
  const k = `${a.cidade}|${a.uf ?? a.pais}`;
  AEROPORTOS_POR_CIDADE.set(k, (AEROPORTOS_POR_CIDADE.get(k) ?? 0) + 1);
}

/** Coordenadas aproximadas (lat, lon) dos aeroportos usados no cálculo de distância. */
export const AEROPORTOS: Record<string, [number, number]> = Object.fromEntries(
  LISTA_AEROPORTOS.filter((a) => a.coords).map((a) => [a.iata, a.coords!]),
);

export function infoAeroporto(iata: string): Aeroporto | undefined {
  return POR_IATA.get(iata.trim().toUpperCase());
}

/** A cidade tem mais de um aeroporto na lista (São Paulo, Rio, BH, Paris…). */
export function cidadeComVariosAeroportos(a: Aeroporto): boolean {
  return (AEROPORTOS_POR_CIDADE.get(`${a.cidade}|${a.uf ?? a.pais}`) ?? 0) > 1;
}

/**
 * Nome legível do aeroporto: "Rio de Janeiro – Galeão" quando a cidade tem mais de um,
 * só "Recife" quando tem um. Para siglas fora da lista, devolve a própria sigla.
 */
export function nomeAeroporto(iata: string): string {
  const a = infoAeroporto(iata);
  if (!a) return iata.toUpperCase();
  return a.nome && cidadeComVariosAeroportos(a) ? `${a.cidade} – ${a.nome}` : a.cidade;
}

/** Cidade do aeroporto ou null quando a sigla não está na lista. */
export function cidadeAeroporto(iata: string): string | null {
  return infoAeroporto(iata)?.cidade ?? null;
}

/** "Rio de Janeiro – Galeão (GIG)", "Recife (REC)" ou só "XYZ" se a sigla não for conhecida. */
export function rotuloAeroporto(iata: string): string {
  const cod = iata.toUpperCase();
  return infoAeroporto(cod) ? `${nomeAeroporto(cod)} (${cod})` : cod;
}

/** Onde fica: "RJ" para o Brasil, o país para os internacionais. */
export function localAeroporto(a: Aeroporto): string {
  return a.uf ?? a.pais ?? "";
}

export function normalizarBusca(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

/**
 * Busca por sigla, cidade, nome do aeroporto, estado ou país, sem ligar para acentos.
 * Sigla exata vem primeiro; depois cidades que começam com o termo; depois o resto.
 */
export function buscarAeroportos(termo: string, limite = 8): Aeroporto[] {
  const t = normalizarBusca(termo);
  if (!t) return [];
  const pontuados: { a: Aeroporto; p: number; i: number }[] = [];
  LISTA_AEROPORTOS.forEach((a, i) => {
    const iata = a.iata.toLowerCase();
    const cidade = normalizarBusca(a.cidade);
    const nome = normalizarBusca(a.nome ?? "");
    const local = normalizarBusca(localAeroporto(a));
    let p = -1;
    if (iata === t) p = 0;
    else if (cidade.startsWith(t)) p = 1;
    else if (cidade.split(/\s+/).some((w) => w.startsWith(t))) p = 2;
    else if (t.length <= 3 && iata.startsWith(t)) p = 3;
    else if (nome && (nome.startsWith(t) || nome.split(/\s+/).some((w) => w.startsWith(t)))) p = 4;
    else if (t.length >= 3 && (cidade.includes(t) || nome.includes(t))) p = 5;
    else if (t.length >= 2 && local === t) p = 6;
    else if (t.length >= 4 && local.startsWith(t)) p = 6;
    if (p >= 0) pontuados.push({ a, p, i });
  });
  return pontuados.sort((x, y) => x.p - y.p || x.i - y.i).slice(0, limite).map((x) => x.a);
}

/** Distância em linha reta, em milhas terrestres, entre dois aeroportos conhecidos. */
export function distanciaMilhas(origem: string, destino: string): number | null {
  const a = AEROPORTOS[origem];
  const b = AEROPORTOS[destino];
  if (!a || !b) return null;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * 3958.8 * Math.asin(Math.sqrt(h)));
}
