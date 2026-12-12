import Link from "next/link";
import { cidadeAeroporto } from "@cacamilhas/core";
import { IconeAlerta, IconeAviao, IconeMais } from "@/components/icones";
import { Status } from "@/components/status";
import { Trecho, TrechoCompacto } from "@/components/trecho";
import { lerConfiguracoes, prisma } from "@/lib/db";
import { dataCurta, dataHoraBr, formatarBrl, formatarMilhas, haQuanto } from "@/lib/formato";
import { resumirRota } from "@/lib/resumo";
import { retomarColetor } from "./acoes";

export const dynamic = "force-dynamic";

export default async function VisaoGeral() {
  const cfg = await lerConfiguracoes();
  const rotas = await prisma.route.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] });
  const resumos = await Promise.all(rotas.map((r) => resumirRota(r, cfg)));
  const desde = new Date(Date.now() - 24 * 3600_000);
  const [consultas24h, bloqueios24h, logs] = await Promise.all([
    prisma.searchLog.count({ where: { createdAt: { gte: desde } } }),
    prisma.searchLog.count({ where: { createdAt: { gte: desde }, status: "BLOCKED" } }),
    prisma.searchLog.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
  ]);
  const ativas = rotas.filter((r) => r.isActive).length;
  const melhorGeral = resumos
    .filter((r) => r.melhor)
    .sort((a, b) => a.melhor!.equivalenteBrl - b.melhor!.equivalenteBrl)[0];

  return (
    <>
      {cfg.collectorPaused && (
        <div className="faixa">
          <div className="faixa-icone"><IconeAlerta /></div>
          <div className="faixa-texto">
            <strong>Coletor pausado por bloqueio da Smiles</strong>
            {cfg.collectorPauseReason} · desde {dataHoraBr(cfg.collectorPausedAt)}. Nenhuma consulta é feita até você retomar.
          </div>
          <form action={retomarColetor}>
            <button className="btn btn-primario">Retomar coletor</button>
          </form>
        </div>
      )}

      <div className="pagina-topo">
        <div>
          <h1>Visão geral</h1>
          <p className="subtitulo">
            Milheiro a {formatarBrl(Number(cfg.smilesMileCostBrl))} · taxa estimada de {formatarBrl(Number(cfg.estimatedTaxBrl))} por trecho
          </p>
        </div>
        <Link href="/rotas/nova" className="btn btn-primario"><IconeMais /> Nova rota</Link>
      </div>

      <div className="kpis">
        <div className="cartao kpi">
          <div className="kpi-rotulo">Rotas ativas</div>
          <div className="kpi-valor num">{ativas}</div>
          <div className="kpi-extra">{rotas.length} cadastradas</div>
        </div>
        <div className="cartao kpi">
          <div className="kpi-rotulo">Melhor oferta agora</div>
          <div className="kpi-valor num">{melhorGeral ? formatarBrl(melhorGeral.melhor!.equivalenteBrl) : "—"}</div>
          <div className="kpi-extra">
            {melhorGeral ? `${cidadeAeroporto(melhorGeral.rota.origin) ?? melhorGeral.rota.origin} → ${cidadeAeroporto(melhorGeral.rota.destination) ?? melhorGeral.rota.destination} · ${formatarMilhas(melhorGeral.melhor!.milhas)}` : "sem dados ainda"}
          </div>
        </div>
        <div className="cartao kpi">
          <div className="kpi-rotulo">Consultas em 24 h</div>
          <div className="kpi-valor num">{consultas24h}</div>
          <div className="kpi-extra">uma por vez, com intervalo</div>
        </div>
        <div className="cartao kpi">
          <div className="kpi-rotulo">Bloqueios em 24 h</div>
          <div className={bloqueios24h > 0 ? "kpi-valor num erro" : "kpi-valor num"}>{bloqueios24h}</div>
          <div className="kpi-extra">{cfg.collectorPaused ? "coletor pausado" : "coletor ativo"}</div>
        </div>
      </div>

      <div className="secao-titulo"><h2>Rotas</h2></div>
      {rotas.length === 0 ? (
        <div className="cartao vazio">
          <div className="vazio-icone"><IconeAviao /></div>
          <h3>Nenhuma rota monitorada</h3>
          <p>Cadastre um trecho com a janela de datas e o preço-alvo. O alerta chega no Telegram quando a tarifa Clube Smiles ficar abaixo do alvo.</p>
          <Link href="/rotas/nova" className="btn btn-primario"><IconeMais /> Cadastrar a primeira rota</Link>
        </div>
      ) : (
        <div className="grade-rotas">
          {resumos.map(({ rota: r, melhor, noAlvo, ultimoStatus, ultimaConsulta }) => (
            <Link key={r.id} href={`/rotas/${r.id}`} className={r.isActive ? "cartao rota" : "cartao rota inativa"}>
              <div className="rota-topo">
                <div className="rota-meta">
                  {r.tripType === "ROUND_TRIP" ? `Ida e volta · ${r.minDays}–${r.maxDays} dias` : "Somente ida"} · {dataCurta(r.dateStart)} a {dataCurta(r.dateEnd)}
                </div>
                {r.isActive ? <Status s={ultimoStatus} /> : <span className="pill">Pausada</span>}
              </div>
              <div className="rota-trecho">
                <Trecho origem={r.origin} destino={r.destination} />
              </div>
              <div className="rota-preco">
                <div className="preco-rotulo">Melhor opção</div>
                {melhor ? (
                  <>
                    <div className="preco num">{formatarBrl(melhor.equivalenteBrl)}</div>
                    <div className="preco-sub num">
                      {formatarMilhas(melhor.milhas)} · {dataCurta(melhor.ida.date)}
                      {melhor.volta ? ` → ${dataCurta(melhor.volta.date)}` : ""}
                    </div>
                  </>
                ) : (
                  <div className="preco-vazio">Ainda sem tarifas coletadas</div>
                )}
              </div>
              <div className="rota-rodape">
                <span className="quando">Última consulta {haQuanto(ultimaConsulta)}</span>
                {noAlvo ? (
                  <span className="alvo-ok">No alvo</span>
                ) : (
                  <span className="quando">
                    Alvo {r.targetPriceBrl !== null ? formatarBrl(Number(r.targetPriceBrl)) : r.targetMiles !== null ? formatarMilhas(r.targetMiles) : "não definido"}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="secao-titulo"><h2>Saúde do coletor</h2></div>
      <div className="cartao">
        {logs.length === 0 ? (
          <div className="cartao-corpo suave">Nenhuma consulta feita ainda.</div>
        ) : (
          <div className="tabela-envolve">
            <table>
              <thead>
                <tr><th>Quando</th><th>Trecho</th><th>Data do voo</th><th>Resultado</th><th>HTTP</th><th>Voos</th><th>Detalhe</th></tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="suave">{haQuanto(l.createdAt)}</td>
                    <td><TrechoCompacto origem={l.origin} destino={l.destination} /></td>
                    <td className="num">{dataCurta(l.departureDate)}</td>
                    <td><Status s={l.status} /></td>
                    <td className="num suave">{l.httpStatus ?? "—"}</td>
                    <td className="num">{l.flightsFound}</td>
                    <td className="suave">{l.message ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
