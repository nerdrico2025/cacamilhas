"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { DIAS } from "@/lib/formato";
import { criarRota, type EstadoForm } from "../../acoes";

function Dias({ nome }: { nome: string }) {
  return (
    <div className="dias">
      {DIAS.map((d, i) => (
        <label key={d}>
          <input type="checkbox" name={nome} value={i} />
          <span>{d}</span>
        </label>
      ))}
    </div>
  );
}

export function FormRota() {
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(criarRota, { erro: null });
  const [tipo, setTipo] = useState<"ONE_WAY" | "ROUND_TRIP">("ONE_WAY");
  const idaEVolta = tipo === "ROUND_TRIP";

  return (
    <form
      className="form"
      // onSubmit em vez de action: assim o React não limpa os campos quando há erro de validação.
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <section className="cartao form-secao">
        <h3>Trecho</h3>
        <div className="linha">
          <label className="campo">
            <span>Origem</span>
            <input name="origin" className="iata" required maxLength={3} placeholder="GIG" autoComplete="off" />
          </label>
          <label className="campo">
            <span>Destino</span>
            <input name="destination" className="iata" required maxLength={3} placeholder="REC" autoComplete="off" />
          </label>
          <label className="campo">
            <span>Adultos</span>
            <input type="number" name="adults" min={1} max={9} defaultValue={1} />
          </label>
        </div>
        <div className="segmentado" role="radiogroup" aria-label="Tipo de viagem">
          <label>
            <input type="radio" name="tripType" value="ONE_WAY" checked={!idaEVolta} onChange={() => setTipo("ONE_WAY")} />
            <span>Somente ida</span>
          </label>
          <label>
            <input type="radio" name="tripType" value="ROUND_TRIP" checked={idaEVolta} onChange={() => setTipo("ROUND_TRIP")} />
            <span>Ida e volta</span>
          </label>
        </div>
      </section>

      <section className="cartao form-secao">
        <h3>Datas</h3>
        <p className="ajuda">Cada data da janela vira uma consulta à Smiles. Janelas curtas dão resultados mais rápidos.</p>
        <div className="linha">
          <label className="campo">
            <span>Ida a partir de</span>
            <input type="date" name="dateStart" required />
          </label>
          <label className="campo">
            <span>Ida até</span>
            <input type="date" name="dateEnd" required />
          </label>
        </div>
        {idaEVolta && (
          <div className="linha">
            <label className="campo">
              <span>Estadia mínima (dias)</span>
              <input type="number" name="minDays" min={1} defaultValue={3} required />
            </label>
            <label className="campo">
              <span>Estadia máxima (dias)</span>
              <input type="number" name="maxDays" min={1} defaultValue={7} required />
            </label>
          </div>
        )}
        <div className="campo">
          <span>Dias da semana para a ida <small>(nenhum marcado = qualquer dia)</small></span>
          <Dias nome="outboundWeekdays" />
        </div>
        {idaEVolta && (
          <div className="campo">
            <span>Dias da semana para a volta <small>(nenhum marcado = qualquer dia)</small></span>
            <Dias nome="returnWeekdays" />
          </div>
        )}
      </section>

      <section className="cartao form-secao">
        <h3>Alvo e filtros</h3>
        <p className="ajuda">O alerta dispara quando o custo equivalente ou as milhas ficarem abaixo do alvo. Preencha pelo menos um.</p>
        <div className="linha">
          <label className="campo">
            <span>Custo equivalente até</span>
            <div className="com-prefixo"><i>R$</i><input name="targetPriceBrl" inputMode="decimal" placeholder="350" /></div>
          </label>
          <label className="campo">
            <span>Ou até (milhas)</span>
            <input type="number" name="targetMiles" min={0} step={500} placeholder="15000" />
          </label>
        </div>
        <div className="linha">
          <label className="campo">
            <span>Máximo de paradas</span>
            <input type="number" name="maxStops" min={0} max={3} placeholder="Sem limite" />
          </label>
          <label className="campo">
            <span>Verificar a cada (horas)</span>
            <input type="number" name="checkIntervalHours" min={1} defaultValue={6} />
          </label>
        </div>
        <label className="interruptor">
          <input type="checkbox" name="directOnly" /> Só voos diretos
        </label>
      </section>

      {estado.erro && <p className="erro-form">{estado.erro}</p>}
      <div className="form-rodape">
        <Link href="/" className="btn btn-fantasma">Cancelar</Link>
        <button className="btn btn-primario" disabled={enviando}>{enviando ? "Salvando…" : "Salvar rota"}</button>
      </div>
    </form>
  );
}
