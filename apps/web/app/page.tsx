import Link from "next/link";
import { prisma, lerConfiguracoes } from "@/lib/db";
import { dataBr, dataHoraBr, formatarBrl, formatarMilhas } from "@/lib/formato";
import { alternarRota, retomarColetor } from "./acoes";

export const dynamic = "force-dynamic";

function Status({ s }: { s: string | undefined }) {
  if (!s) return <span className="suave">sem varredura</span>;
  const nome = { OK: "Sucesso", BLOCKED: "Bloqueio", ERROR: "Erro" }[s] ?? s;
  const cls = { OK: "ok", BLOCKED: "bloqueio", ERROR: "erro" }[s] ?? "";
  return <span className={cls}>{nome}</span>;
}

export default async function Painel() {
  const cfg = await lerConfiguracoes();
  const rotas = await prisma.route.findMany({ orderBy: { createdAt: "desc" } });
  const resumo = await Promise.all(
    rotas.map(async (r) => {
      const ultimoLog = await prisma.searchLog.findFirst({ where: { routeId: r.id }, orderBy: { createdAt: "desc" } });
      const melhor = ultimoLog
        ? await prisma.priceSnapshot.findFirst({
            where: { routeId: r.id, runId: ultimoLog.runId, direction: "OUTBOUND", equivalentBrl: { not: null } },
            orderBy: { equivalentBrl: "asc" },
          })
        : null;
      return { r, ultimoLog, melhor };
    }),
  );
  const logs = await prisma.searchLog.findMany({ orderBy: { createdAt: "desc" }, take: 15 });

  return (
    <>
      {cfg.collectorPaused && (
        <div className="aviso">
          <div>
            <strong>Coletor pausado</strong> desde {dataHoraBr(cfg.collectorPausedAt)}: {cfg.collectorPauseReason}.
            <br />O monitor não tenta contornar bloqueios. Retome quando quiser tentar de novo.
          </div>
          <form action={retomarColetor}>
            <button className="primario">Retomar coletor</button>
          </form>
        </div>
      )}

      <h1>Rotas monitoradas</h1>
      <p className="suave">
        Milheiro: {formatarBrl(Number(cfg.smilesMileCostBrl))} · Taxa estimada por trecho: {formatarBrl(Number(cfg.estimatedTaxBrl))}
      </p>
      {rotas.length === 0 ? (
        <p>
          Nenhuma rota ainda. <Link href="/rotas/nova">Cadastre a primeira</Link>.
        </p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Trecho</th>
              <th>Janela</th>
              <th>Menor ida (última varredura)</th>
              <th>Última consulta</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {resumo.map(({ r, ultimoLog, melhor }) => (
              <tr key={r.id}>
                <td>
                  <Link href={`/rotas/${r.id}`}>
                    {r.origin} → {r.destination}
                  </Link>
                  <div className="suave">{r.tripType === "ROUND_TRIP" ? `ida e volta, ${r.minDays}–${r.maxDays} dias` : "somente ida"}</div>
                </td>
                <td>
                  {dataBr(r.dateStart)} a {dataBr(r.dateEnd)}
                  <div className="suave">a cada {r.checkIntervalHours}h</div>
                </td>
                <td>
                  {melhor ? (
                    <>
                      {formatarMilhas(melhor.priceMiles ?? 0)} = {formatarBrl(Number(melhor.equivalentBrl))}
                      <div className="suave">{dataBr(melhor.departureDate)}</div>
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td>
                  <Status s={ultimoLog?.status} />
                  <div className="suave">{dataHoraBr(ultimoLog?.createdAt)}</div>
                </td>
                <td>
                  <form action={alternarRota} className="inline">
                    <input type="hidden" name="id" value={r.id} />
                    <button>{r.isActive ? "Pausar" : "Ativar"}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Saúde do coletor (últimas consultas)</h2>
      {logs.length === 0 ? (
        <p className="suave">Nenhuma consulta feita ainda.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Quando</th>
              <th>Trecho</th>
              <th>Resultado</th>
              <th>HTTP</th>
              <th>Voos</th>
              <th>Detalhe</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((l) => (
              <tr key={l.id}>
                <td>{dataHoraBr(l.createdAt)}</td>
                <td>
                  {l.origin} → {l.destination} {dataBr(l.departureDate)}
                </td>
                <td>
                  <Status s={l.status} />
                </td>
                <td>{l.httpStatus ?? "—"}</td>
                <td>{l.flightsFound}</td>
                <td className="suave">{l.message ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
