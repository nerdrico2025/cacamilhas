import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { DIAS, dataBr, dataHoraBr, formatarBrl, formatarMilhas } from "@/lib/formato";
import { alternarRota, buscarAgora, excluirRota } from "../../acoes";

export const dynamic = "force-dynamic";

export default async function DetalheRota({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = await prisma.route.findUnique({ where: { id } });
  if (!r) notFound();

  const ultimoRun = await prisma.searchLog.findFirst({ where: { routeId: id, status: "OK" }, orderBy: { createdAt: "desc" } });
  const snaps = ultimoRun
    ? await prisma.priceSnapshot.findMany({
        where: { routeId: id, runId: ultimoRun.runId },
        orderBy: [{ direction: "asc" }, { departureDate: "asc" }, { equivalentBrl: "asc" }],
      })
    : [];
  const alertas = await prisma.alertSent.findMany({ where: { routeId: id }, orderBy: { sentAt: "desc" }, take: 10 });
  const dias = (l: number[]) => (l.length ? l.map((d) => DIAS[d]).join(", ") : "todos");

  return (
    <>
      <h1>
        {r.origin} → {r.destination} {r.isActive ? "" : <span className="suave">(pausada)</span>}
      </h1>
      <p>
        {r.tripType === "ROUND_TRIP" ? `Ida e volta, estadia de ${r.minDays} a ${r.maxDays} dias` : "Somente ida"} · ida entre{" "}
        {dataBr(r.dateStart)} e {dataBr(r.dateEnd)} · dias de ida: {dias(r.outboundWeekdays)}
        {r.tripType === "ROUND_TRIP" && <> · dias de volta: {dias(r.returnWeekdays)}</>}
        <br />
        {r.directOnly ? "Só diretos" : r.maxStops !== null ? `Até ${r.maxStops} parada(s)` : "Aceita conexões"} · {r.adults} adulto(s) ·
        alvo: {r.targetPriceBrl !== null ? formatarBrl(Number(r.targetPriceBrl)) : "—"} / {r.targetMiles !== null ? formatarMilhas(r.targetMiles) : "—"} · a
        cada {r.checkIntervalHours}h · última varredura: {dataHoraBr(r.lastCheckedAt)}
      </p>
      <div className="linha" style={{ flex: "none", maxWidth: 420 }}>
        <form action={buscarAgora}>
          <input type="hidden" name="id" value={r.id} />
          <button className="primario">Buscar agora</button>
        </form>
        <form action={alternarRota}>
          <input type="hidden" name="id" value={r.id} />
          <button>{r.isActive ? "Pausar rota" : "Ativar rota"}</button>
        </form>
        <form action={excluirRota}>
          <input type="hidden" name="id" value={r.id} />
          <button>Excluir</button>
        </form>
      </div>

      <h2>Tarifas da última varredura bem-sucedida</h2>
      {snaps.length === 0 ? (
        <p className="suave">Nada coletado ainda.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Sentido</th>
              <th>Data</th>
              <th>Voo</th>
              <th>Paradas</th>
              <th>Milhas (Clube)</th>
              <th>Equivalente</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {snaps.map((s) => (
              <tr key={s.id}>
                <td>{s.direction === "OUTBOUND" ? "Ida" : "Volta"}</td>
                <td>{dataBr(s.departureDate)}</td>
                <td>{s.flightNumber ?? "—"}</td>
                <td>{s.stops === 0 ? "direto" : s.stops}</td>
                <td>{s.priceMiles !== null ? formatarMilhas(s.priceMiles) : "—"}</td>
                <td>{s.equivalentBrl !== null ? formatarBrl(Number(s.equivalentBrl)) : "—"}</td>
                <td>
                  <a href={s.deepLink} target="_blank" rel="noreferrer">
                    Smiles
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2>Alertas enviados</h2>
      {alertas.length === 0 ? (
        <p className="suave">Nenhum alerta enviado.</p>
      ) : (
        <ul>
          {alertas.map((a) => (
            <li key={a.id}>
              {dataHoraBr(a.sentAt)}: {formatarBrl(Number(a.sentPriceBrl))} via {a.channel.toLowerCase()}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
