"use client";

import Link from "next/link";
import { blocosDaJanela } from "@cacamilhas/core";
import { startTransition, useActionState, useCallback, useEffect, useRef, useState } from "react";
import { CampoData } from "@/components/campo-data";
import { CampoAeroporto } from "@/components/campo-aeroporto";
import { IconeDecolagem, IconePouso, IconeTroca } from "@/components/icones";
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

interface Estimativa {
  consultas: number;
  varreduras: number;
  intervaloHoras: number;
}

function duracao(horas: number): string {
  if (horas < 48) return `${horas} horas`;
  return `${Math.round(horas / 24)} dias`;
}

function numeros(f: FormData, nome: string): number[] {
  return f.getAll(nome).map((v) => Number(v)).filter((n) => Number.isInteger(n));
}

/** Quantas consultas a janela gera e em quantas varreduras ela é coberta. */
function estimar(form: HTMLFormElement, maxPorVarredura: number): Estimativa | null {
  const f = new FormData(form);
  const dateStart = String(f.get("dateStart") ?? "");
  const dateEnd = String(f.get("dateEnd") ?? "");
  if (!dateStart || !dateEnd || dateEnd < dateStart) return null;
  const tripType = f.get("tripType") === "ROUND_TRIP" ? "ROUND_TRIP" : "ONE_WAY";
  const minDays = Number(f.get("minDays")) || 1;
  const maxDays = Math.max(minDays, Number(f.get("maxDays")) || minDays);
  const hoje = new Date();
  const hojeIso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(hoje.getDate()).padStart(2, "0")}`;
  const blocos = blocosDaJanela(
    {
      tripType,
      origin: "AAA",
      destination: "BBB",
      dateStart,
      dateEnd,
      minDays: tripType === "ROUND_TRIP" ? minDays : null,
      maxDays: tripType === "ROUND_TRIP" ? maxDays : null,
      outboundWeekdays: numeros(f, "outboundWeekdays"),
      returnWeekdays: numeros(f, "returnWeekdays"),
    },
    hojeIso,
    maxPorVarredura,
  );
  const intervaloHoras = Math.max(1, Number(f.get("checkIntervalHours")) || 6);
  return { consultas: blocos.reduce((s, b) => s + b.length, 0), varreduras: blocos.length, intervaloHoras };
}

export function FormRota({ maxPorVarredura }: { maxPorVarredura: number }) {
  const [estado, acao, enviando] = useActionState<EstadoForm, FormData>(criarRota, { erro: null });
  const [tipo, setTipo] = useState<"ONE_WAY" | "ROUND_TRIP">("ONE_WAY");
  const idaEVolta = tipo === "ROUND_TRIP";
  const [origem, setOrigem] = useState("");
  const [destino, setDestino] = useState("");
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [estimativa, setEstimativa] = useState<Estimativa | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const recalcular = useCallback(() => {
    if (formRef.current) setEstimativa(estimar(formRef.current, maxPorVarredura));
  }, [maxPorVarredura]);
  useEffect(recalcular, [dataInicio, dataFim, tipo, recalcular]);

  return (
    <form
      className="form"
      ref={formRef}
      onChange={recalcular}
      // onSubmit em vez de action: assim o React não limpa os campos quando há erro de validação.
      onSubmit={(e) => {
        e.preventDefault();
        const dados = new FormData(e.currentTarget);
        startTransition(() => acao(dados));
      }}
    >
      <section className="cartao form-secao">
        <h3>Trecho</h3>
        <div className="trecho-campos">
          <CampoAeroporto
            nome="origin"
            rotulo="Origem"
            icone={<IconeDecolagem />}
            valor={origem}
            aoMudar={setOrigem}
            placeholder="De onde? Cidade ou sigla"
          />
          <button
            type="button"
            className="inverter"
            title="Inverter origem e destino"
            aria-label="Inverter origem e destino"
            disabled={!origem && !destino}
            onClick={() => {
              setOrigem(destino);
              setDestino(origem);
            }}
          >
            <IconeTroca />
          </button>
          <CampoAeroporto
            nome="destination"
            rotulo="Destino"
            icone={<IconePouso />}
            valor={destino}
            aoMudar={setDestino}
            placeholder="Para onde? Cidade ou sigla"
          />
        </div>
        {origem && origem === destino && <p className="erro-form">Origem e destino precisam ser diferentes.</p>}
        <div className="trecho-opcoes">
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
          <label className="campo campo-adultos">
            <span>Adultos</span>
            <input type="number" name="adults" min={1} max={9} defaultValue={1} />
          </label>
        </div>
      </section>

      <section className="cartao form-secao">
        <h3>Datas</h3>
        <p className="ajuda">Cada data da janela vira uma consulta à Smiles. Janelas curtas dão resultados mais rápidos.</p>
        <div className="linha">
          <div className="campo">
            <span>Ida a partir de</span>
            <CampoData
              nome="dateStart"
              valor={dataInicio}
              required
              onChange={(v) => {
                setDataInicio(v);
                if (v && dataFim && dataFim < v) setDataFim("");
              }}
            />
          </div>
          <div className="campo">
            <span>Ida até</span>
            <CampoData nome="dateEnd" valor={dataFim} minimo={dataInicio || undefined} required onChange={setDataFim} />
          </div>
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
        {estimativa && estimativa.consultas > 0 && (
          <p className={estimativa.varreduras > 1 ? "aviso-janela atencao" : "aviso-janela"}>
            {estimativa.varreduras > 1
              ? `Essa janela tem ${estimativa.consultas} consultas. Cada varredura faz até ${maxPorVarredura}, então o app passa por ela inteira em ${estimativa.varreduras} varreduras, um pedaço de cada vez. Verificando a cada ${estimativa.intervaloHoras} h, uma volta completa leva cerca de ${duracao(estimativa.varreduras * estimativa.intervaloHoras)}. Para ir mais rápido, encurte a janela ou a estadia.`
              : `Essa janela tem ${estimativa.consultas} consulta${estimativa.consultas > 1 ? "s" : ""} e cabe numa varredura só (cerca de ${Math.max(1, Math.round((estimativa.consultas * 40) / 60))} min).`}
          </p>
        )}
      </section>

      <section className="cartao form-secao">
        <h3>Alvo e filtros</h3>
        <p className="ajuda">
          O alerta dispara quando o custo equivalente ou as milhas Smiles ficarem abaixo do alvo. Preencha pelo menos um.
          O custo equivalente em reais é o que serve para comparar programas, porque cada um tem o seu milheiro.
        </p>
        <div className="linha">
          <label className="campo">
            <span>Custo equivalente até</span>
            <div className="com-prefixo"><i>R$</i><input name="targetPriceBrl" inputMode="decimal" placeholder="350" /></div>
          </label>
          <label className="campo">
            <span>Ou até (milhas Smiles)</span>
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
