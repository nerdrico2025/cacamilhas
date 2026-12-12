import { cidadeAeroporto, nomeAeroporto, rotuloAeroporto } from "@cacamilhas/core";
import { IconeAviao } from "./icones";

function Ponto({ iata, completo, alinhar }: { iata: string; completo: boolean; alinhar?: "direita" }) {
  const cidade = completo ? nomeAeroporto(iata) : cidadeAeroporto(iata);
  return (
    <div className={alinhar ? "ponto direita" : "ponto"} title={rotuloAeroporto(iata)}>
      <span className="ponto-sigla">{iata}</span>
      <span className="ponto-cidade">{cidade && cidade !== iata ? cidade : "Aeroporto fora da lista"}</span>
    </div>
  );
}

/**
 * Sigla grande com a cidade embaixo, ligadas por uma linha tracejada, como num cartão de embarque.
 * `completo` mostra também o nome do aeroporto quando a cidade tem mais de um (Galeão, Congonhas…).
 */
export function Trecho({ origem, destino, grande = false }: { origem: string; destino: string; grande?: boolean }) {
  return (
    <div className={grande ? "trecho-cidades grande" : "trecho-cidades"}>
      <Ponto iata={origem} completo={grande} />
      <span className="trecho-linha" aria-label="para"><IconeAviao /></span>
      <Ponto iata={destino} completo={grande} alinhar="direita" />
    </div>
  );
}

/** Versão em uma linha, para tabelas e listas: "GIG Rio de Janeiro → REC Recife". */
export function TrechoCompacto({ origem, destino }: { origem: string; destino: string }) {
  const parte = (iata: string) => {
    const cidade = cidadeAeroporto(iata);
    return (
      <span className="trecho-compacto-ponto" title={rotuloAeroporto(iata)}>
        <b>{iata}</b>
        {cidade && <span>{cidade}</span>}
      </span>
    );
  };
  return (
    <span className="trecho-compacto">
      {parte(origem)}
      <span className="trecho-compacto-seta">→</span>
      {parte(destino)}
    </span>
  );
}
