"use client";

import { useEffect, useId, useRef, useState } from "react";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];

/** "2027-06-01" → "01/06/2027" */
export function isoParaBr(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

/** "01/06/2027" → "2027-06-01" (ou "" se a data não existir). */
export function brParaIso(br: string): string {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(br);
  if (!m) return "";
  const [, d, mes, a] = m;
  const data = new Date(Date.UTC(Number(a), Number(mes) - 1, Number(d)));
  if (data.getUTCDate() !== Number(d) || data.getUTCMonth() !== Number(mes) - 1) return "";
  return `${a}-${mes}-${d}`;
}

/** Aplica a máscara dd/mm/aaaa enquanto a pessoa digita. */
function mascarar(texto: string): string {
  const n = texto.replace(/\D/g, "").slice(0, 8);
  if (n.length <= 2) return n;
  if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`;
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`;
}

function hojeIso(): string {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, "0")}-${String(h.getDate()).padStart(2, "0")}`;
}

function isoDe(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

interface Props {
  nome: string;
  valor: string;
  onChange: (iso: string) => void;
  /** Primeira data que pode ser escolhida (ISO). */
  minimo?: string;
  required?: boolean;
}

/**
 * Campo de data no formato brasileiro (dd/mm/aaaa) com calendário próprio.
 * Escolher um dia fecha o calendário. O formulário recebe a data em ISO num campo oculto.
 */
export function CampoData({ nome, valor, onChange, minimo, required }: Props) {
  const [texto, setTexto] = useState(isoParaBr(valor));
  const [aberto, setAberto] = useState(false);
  const base = valor || (minimo && minimo > hojeIso() ? minimo : hojeIso());
  const [mesVisto, setMesVisto] = useState(() => ({ ano: Number(base.slice(0, 4)), mes: Number(base.slice(5, 7)) - 1 }));
  const caixa = useRef<HTMLDivElement>(null);
  const idCalendario = useId();

  useEffect(() => {
    setTexto(isoParaBr(valor));
  }, [valor]);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);

  function abrir() {
    const ref = valor || (minimo && minimo > hojeIso() ? minimo : hojeIso());
    setMesVisto({ ano: Number(ref.slice(0, 4)), mes: Number(ref.slice(5, 7)) - 1 });
    setAberto(true);
  }

  function escolher(iso: string) {
    onChange(iso);
    setTexto(isoParaBr(iso));
    setAberto(false);
  }

  function digitar(v: string) {
    const m = mascarar(v);
    setTexto(m);
    const iso = brParaIso(m);
    if (iso) {
      onChange(iso);
      setMesVisto({ ano: Number(iso.slice(0, 4)), mes: Number(iso.slice(5, 7)) - 1 });
    } else if (m === "") onChange("");
  }

  function mudarMes(delta: number) {
    setMesVisto(({ ano, mes }) => {
      const d = new Date(ano, mes + delta, 1);
      return { ano: d.getFullYear(), mes: d.getMonth() };
    });
  }

  const { ano, mes } = mesVisto;
  const primeiroDiaSemana = new Date(ano, mes, 1).getDay();
  const diasNoMes = new Date(ano, mes + 1, 0).getDate();
  const hoje = hojeIso();
  const piso = minimo && minimo > hoje ? minimo : hoje;
  const celulas: (number | null)[] = [...Array(primeiroDiaSemana).fill(null), ...Array.from({ length: diasNoMes }, (_, i) => i + 1)];

  return (
    <div className="campo-data" ref={caixa}>
      <input
        type="text"
        inputMode="numeric"
        placeholder="dd/mm/aaaa"
        value={texto}
        onChange={(e) => digitar(e.target.value)}
        onFocus={abrir}
        onClick={abrir}
        onBlur={() => {
          if (texto && !brParaIso(texto)) setTexto(isoParaBr(valor));
        }}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-controls={idCalendario}
        autoComplete="off"
        required={required}
        pattern="\d{2}/\d{2}/\d{4}"
        title="Use o formato dd/mm/aaaa"
      />
      <input type="hidden" name={nome} value={valor} />
      {aberto && (
        <div className="calendario" id={idCalendario} role="dialog" aria-label="Escolher data">
          <div className="calendario-topo">
            <button type="button" className="calendario-seta" onClick={() => mudarMes(-1)} aria-label="Mês anterior">‹</button>
            <strong>{MESES[mes].charAt(0).toUpperCase() + MESES[mes].slice(1)} de {ano}</strong>
            <button type="button" className="calendario-seta" onClick={() => mudarMes(1)} aria-label="Próximo mês">›</button>
          </div>
          <div className="calendario-grade">
            {SEMANA.map((s, i) => <span key={i} className="calendario-semana">{s}</span>)}
            {celulas.map((d, i) => {
              if (d === null) return <span key={`v${i}`} />;
              const iso = isoDe(ano, mes, d);
              const classes = ["calendario-dia"];
              if (iso === valor) classes.push("escolhido");
              if (iso === hoje) classes.push("hoje");
              return (
                <button
                  key={iso}
                  type="button"
                  className={classes.join(" ")}
                  disabled={iso < piso}
                  onClick={() => escolher(iso)}
                  aria-label={isoParaBr(iso)}
                  aria-pressed={iso === valor}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
