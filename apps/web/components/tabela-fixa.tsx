import { custoPelaTabela, datasSugeridas, rotuloAeroporto, type Oportunidade, type TarifaVoo } from "@cacamilhas/core";
import type { FixedChartProgram, Route } from "@prisma/client";
import Link from "next/link";
import { dataBr, dataCurta, diaSemana, formatarBrl, formatarMilhas } from "@/lib/formato";
import { paraPrograma } from "@/lib/tabelas";
import { IconeExterno } from "./icones";

interface Props {
  rota: Route;
  programas: FixedChartProgram[];
  taxaBrl: number;
  melhorSmiles: Oportunidade | null;
  idas: TarifaVoo[];
  voltas: TarifaVoo[];
}

function Sugestoes({ titulo, tarifas }: { titulo: string; tarifas: TarifaVoo[] }) {
  const datas = datasSugeridas(tarifas);
  return (
    <div className="sugestoes">
      <div className="mini-titulo">{titulo}</div>
      {datas.length === 0 ? (
        <p className="suave">Sem dados da Smiles ainda. Rode uma busca para o app sugerir datas.</p>
      ) : (
        <ol>
          {datas.map((d) => (
            <li key={d.date}>
              <b className="num">{dataCurta(d.date)}</b> <span className="suave">{diaSemana(d.date)}</span>
              <div className="suave">{d.motivos.join(" · ")}</div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function TabelaFixa({ rota, programas, taxaBrl, melhorSmiles, idas, voltas }: Props) {
  if (programas.length === 0) return null;
  const idaEVolta = rota.tripType === "ROUND_TRIP";
  return (
    <>
      <div className="secao-titulo">
        <h2>Procurar na tabela fixa</h2>
        <span className="suave">Preço fixo, o que varia é ter assento. As datas sugeridas são uma estimativa.</span>
      </div>
      <div className="grade-programas">
        {programas.map((p, i) => {
          const prog = paraPrograma(p);
          const ida = custoPelaTabela(prog, rota.origin, rota.destination, taxaBrl);
          const volta = idaEVolta ? custoPelaTabela(prog, rota.destination, rota.origin, taxaBrl) : null;
          const milhas = ida ? ida.milhas + (volta?.milhas ?? 0) : null;
          const total =
            ida?.equivalenteBrl != null && (!idaEVolta || volta?.equivalenteBrl != null)
              ? ida.equivalenteBrl + (volta?.equivalenteBrl ?? 0)
              : null;
          const diferenca = total !== null && melhorSmiles ? melhorSmiles.equivalenteBrl - total : null;
          return (
            <div key={p.id} className="cartao programa">
              <div className="programa-topo">
                <div>
                  <h3>{p.name}</h3>
                  <div className="suave">
                    Voos da <b>{p.airline}</b> · tabela {p.sourceKind === "oficial" ? "do site oficial" : "de fonte não oficial"}, conferida em {dataBr(p.checkedAt)}
                  </div>
                </div>
                <a className="btn btn-pequeno" href={p.siteUrl} target="_blank" rel="noreferrer">
                  Abrir site <IconeExterno />
                </a>
              </div>

              <div className="programa-preco">
                {ida === null ? (
                  <p className="suave">Não sei a distância desse trecho para aplicar a tabela.</p>
                ) : (
                  <>
                    <div className="preco-rotulo">{idaEVolta ? "Ida e volta pela tabela" : "Pela tabela"}</div>
                    <div className="preco num">{total !== null ? formatarBrl(total) : formatarMilhas(milhas!)}</div>
                    <div className="preco-sub num">
                      {formatarMilhas(milhas!)}
                      {total !== null ? ` + taxas estimadas` : ""} · {ida.regra}
                    </div>
                    {total === null ? (
                      <p className="dica">
                        <Link href="/configuracoes">Informe o milheiro desse programa</Link> para comparar com a Smiles.
                      </p>
                    ) : diferenca !== null ? (
                      diferenca > 0 ? (
                        <p className="dica ok">Sai {formatarBrl(diferenca)} mais barato que a melhor opção da Smiles ({formatarBrl(melhorSmiles!.equivalenteBrl)}), se houver assento.</p>
                      ) : (
                        <p className="dica">A Smiles está {formatarBrl(-diferenca)} mais barata agora ({formatarBrl(melhorSmiles!.equivalenteBrl)}).</p>
                      )
                    ) : null}
                  </>
                )}
              </div>

              <div className="programa-datas">
                <Sugestoes titulo="Datas mais promissoras (ida)" tarifas={idas} />
                {idaEVolta && <Sugestoes titulo="Datas mais promissoras (volta)" tarifas={voltas} />}
              </div>

              <details className="passos" open={i === 0}>
                <summary>Passo a passo da busca manual</summary>
                <div className="dados-busca">
                  <span>Origem <b>{rotuloAeroporto(rota.origin)}</b></span>
                  <span>Destino <b>{rotuloAeroporto(rota.destination)}</b></span>
                  <span>{rota.adults} adulto(s)</span>
                  <span>Só ida{idaEVolta ? " (busque ida e volta separadas)" : ""}</span>
                </div>
                <ol>
                  {p.instructions.map((passo, n) => (
                    <li key={n}>{passo}</li>
                  ))}
                </ol>
                <a className="link-externo" href={p.sourceUrl} target="_blank" rel="noreferrer">
                  Fonte da tabela <IconeExterno />
                </a>
              </details>
            </div>
          );
        })}
      </div>
    </>
  );
}
