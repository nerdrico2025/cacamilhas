import Link from "next/link";
import { notFound } from "next/navigation";
import { IconeAlerta, IconeBusca, IconeExterno, IconeLixo, IconePausa, IconePlay } from "@/components/icones";
import { Status } from "@/components/status";
import { Trecho, TrechoCompacto } from "@/components/trecho";
import { lerConfiguracoes, prisma } from "@/lib/db";
import { DIAS, dataCurta, dataHoraBr, diaSemana, duracao, formatarBrl, formatarMilhas, haQuanto } from "@/lib/formato";
import { paraTarifa, resumirRota } from "@/lib/resumo";
import { listarProgramas } from "@/lib/tabelas";
import { TabelaFixa } from "@/components/tabela-fixa";
import { alternarRota, buscarAgora, excluirRota, retomarColetor } from "../../acoes";

export const dynamic = "force-dynamic";

export default async function DetalheRota({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await prisma.route.findUnique({ where: { id } });
  if (!r) notFound();
  const cfg = await lerConfiguracoes();
  const { snapshots, melhor, noAlvo, ultimoStatus, ultimaConsulta } = await resumirRota(r, cfg);
  const [alertas, logs, programas] = await Promise.all([
    prisma.alertSent.findMany({ where: { routeId: id }, orderBy: { sentAt: "desc" }, take: 8 }),
    prisma.searchLog.findMany({ where: { routeId: id }, orderBy: { createdAt: "desc" }, take: 8 }),
    listarProgramas(true),
  ]);
  const dias = (l: number[]) => (l.length ? l.map((d) => DIAS[d]).join(", ") : "qualquer dia");
  const maisBaratoPorData = new Map<string, string>();
  for (const s of snapshots) {
    const k = `${s.direction}-${s.departureDate.toISOString()}`;
    if (!maisBaratoPorData.has(k)) maisBaratoPorData.set(k, s.id); // já vem ordenado por milhas
  }

  return (
    <>
      <Link href="/" className="voltar">← Visão geral</Link>
      {cfg.collectorPaused && (
        <div className="faixa">
          <div className="faixa-icone"><IconeAlerta /></div>
          <div className="faixa-texto">
            <strong>Coletor pausado por bloqueio da Smiles</strong>
            {cfg.collectorPauseReason} · desde {dataHoraBr(cfg.collectorPausedAt)}. “Buscar agora” fica desligado até você retomar.
          </div>
          <form action={retomarColetor}>
            <button className="btn btn-primario">Retomar coletor</button>
          </form>
        </div>
      )}
      <div className="pagina-topo">
        <div>
          <div className="detalhe-status">
            {r.isActive ? <Status s={ultimoStatus} /> : <span className="pill">Pausada</span>}
          </div>
          <h1 className="detalhe-trecho">
            <Trecho origem={r.origin} destino={r.destination} grande />
          </h1>
          <div className="chips">
            <span className="chip"><b>{r.tripType === "ROUND_TRIP" ? "Ida e volta" : "Somente ida"}</b></span>
            <span className="chip">Ida entre <b>{dataCurta(r.dateStart)}</b> e <b>{dataCurta(r.dateEnd)}</b></span>
            {r.tripType === "ROUND_TRIP" && <span className="chip">Estadia <b>{r.minDays}–{r.maxDays} dias</b></span>}
            <span className="chip">Ida: <b>{dias(r.outboundWeekdays)}</b></span>
            {r.tripType === "ROUND_TRIP" && <span className="chip">Volta: <b>{dias(r.returnWeekdays)}</b></span>}
            <span className="chip"><b>{r.directOnly ? "Só diretos" : r.maxStops !== null ? `Até ${r.maxStops} parada(s)` : "Aceita conexões"}</b></span>
            <span className="chip"><b>{r.adults}</b> adulto(s)</span>
            <span className="chip">A cada <b>{r.checkIntervalHours} h</b></span>
          </div>
        </div>
        <div className="acoes">
          <form action={buscarAgora}>
            <input type="hidden" name="id" value={r.id} />
            <button className="btn btn-primario" disabled={cfg.collectorPaused} title={cfg.collectorPaused ? "Coletor pausado por bloqueio. Retome o coletor primeiro." : undefined}><IconeBusca /> Buscar agora</button>
          </form>
          <form action={alternarRota}>
            <input type="hidden" name="id" value={r.id} />
            <button className="btn">{r.isActive ? <><IconePausa /> Pausar</> : <><IconePlay /> Ativar</>}</button>
          </form>
          <form action={excluirRota}>
            <input type="hidden" name="id" value={r.id} />
            <button className="btn btn-perigo btn-icone" title="Excluir rota" aria-label="Excluir rota"><IconeLixo /></button>
          </form>
        </div>
      </div>

      <div className="kpis">
        <div className="cartao kpi">
          <div className="kpi-rotulo">Melhor opção</div>
          <div className="kpi-valor num">{melhor ? formatarBrl(melhor.equivalenteBrl) : "—"}</div>
          <div className="kpi-extra">{melhor ? `${formatarMilhas(melhor.milhas)} + ${formatarBrl(melhor.taxaBrl)} de taxa` : "sem tarifas ainda"}</div>
        </div>
        <div className="cartao kpi">
          <div className="kpi-rotulo">Datas</div>
          <div className="kpi-valor num" style={{ fontSize: 20 }}>
            {melhor ? `${dataCurta(melhor.ida.date)}${melhor.volta ? ` → ${dataCurta(melhor.volta.date)}` : ""}` : "—"}
          </div>
          <div className="kpi-extra">{melhor ? (melhor.ida.stops === 0 ? "ida direta" : `ida com ${melhor.ida.stops} parada(s)`) : ""}</div>
        </div>
        <div className="cartao kpi">
          <div className="kpi-rotulo">Alvo</div>
          <div className="kpi-valor num" style={{ fontSize: 20 }}>
            {r.targetPriceBrl !== null ? formatarBrl(Number(r.targetPriceBrl)) : "—"}
          </div>
          <div className="kpi-extra">{r.targetMiles !== null ? `ou até ${formatarMilhas(r.targetMiles)}` : "sem alvo em milhas"}{noAlvo ? " · atingido" : ""}</div>
        </div>
        <div className="cartao kpi">
          <div className="kpi-rotulo">Última consulta</div>
          <div className="kpi-valor" style={{ fontSize: 20 }}>{haQuanto(ultimaConsulta)}</div>
          <div className="kpi-extra">{alertas.length} alerta(s) enviados</div>
        </div>
      </div>

      <TabelaFixa
        rota={r}
        programas={programas}
        taxaBrl={Number(cfg.estimatedTaxBrl)}
        melhorSmiles={melhor}
        idas={snapshots.filter((s) => s.direction === "OUTBOUND").map(paraTarifa)}
        voltas={snapshots.filter((s) => s.direction === "INBOUND").map(paraTarifa)}
      />

      <div className="secao-titulo"><h2>Smiles</h2></div>
      <div className="duas-colunas">
        <div className="cartao">
          <div className="cartao-corpo" style={{ paddingBottom: 8 }}><h2 style={{ fontSize: 16 }}>Tarifas mais recentes</h2></div>
          {snapshots.length === 0 ? (
            <div className="cartao-corpo suave">Nada coletado ainda. Use “Buscar agora” ou espere a próxima varredura.</div>
          ) : (
            <div className="tabela-envolve">
              <table>
                <thead>
                  <tr><th>Trecho</th><th>Data</th><th>Voo</th><th>Milhas</th><th>Equivalente</th><th></th></tr>
                </thead>
                <tbody>
                  {snapshots.map((s) => {
                    const destaque = maisBaratoPorData.get(`${s.direction}-${s.departureDate.toISOString()}`) === s.id;
                    return (
                      <tr key={s.id} className={destaque ? "destaque" : undefined}>
                        <td><span className="etiqueta">{s.direction === "OUTBOUND" ? "Ida" : "Volta"}</span></td>
                        <td className="num">{dataCurta(s.departureDate)} <span className="suave">{diaSemana(s.departureDate)}</span></td>
                        <td className="num">
                          {s.stops === 0 ? "Direto" : `${s.stops} parada${s.stops > 1 ? "s" : ""}`}
                          <span className="suave"> · {duracao(s.durationMinutes)}</span>
                        </td>
                        <td className="num"><b>{s.priceMiles !== null ? formatarMilhas(s.priceMiles) : "—"}</b></td>
                        <td className="num">{s.equivalentBrl !== null ? formatarBrl(Number(s.equivalentBrl)) : "—"}</td>
                        <td><a className="link-externo" href={s.deepLink} target="_blank" rel="noreferrer">Abrir <IconeExterno /></a></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={{ display: "grid", gap: 16 }}>
          <div className="cartao">
            <div className="cartao-corpo" style={{ paddingBottom: 8 }}><h2 style={{ fontSize: 16 }}>Alertas enviados</h2></div>
            {alertas.length === 0 ? (
              <div className="cartao-corpo suave" style={{ paddingTop: 0 }}>Nenhum alerta ainda.</div>
            ) : (
              <ul className="lista-alertas">
                {alertas.map((a) => (
                  <li key={a.id}><b className="num">{formatarBrl(Number(a.sentPriceBrl))}</b><span className="suave">{haQuanto(a.sentAt)}</span></li>
                ))}
              </ul>
            )}
          </div>
          <div className="cartao">
            <div className="cartao-corpo" style={{ paddingBottom: 8 }}><h2 style={{ fontSize: 16 }}>Consultas recentes</h2></div>
            {logs.length === 0 ? (
              <div className="cartao-corpo suave" style={{ paddingTop: 0 }}>Nenhuma consulta ainda.</div>
            ) : (
              <ul className="lista-alertas">
                {logs.map((l) => (
                  <li key={l.id}>
                    <span className="consulta-trecho"><TrechoCompacto origem={l.origin} destino={l.destination} /><span className="num suave">{dataCurta(l.departureDate)}</span></span>
                    <Status s={l.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
