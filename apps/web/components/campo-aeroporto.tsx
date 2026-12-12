"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { buscarAeroportos, infoAeroporto, localAeroporto, nomeAeroporto, type Aeroporto } from "@cacamilhas/core/aeroportos";

const MAIS_BUSCADOS = ["GRU", "CGH", "GIG", "SDU", "BSB", "CNF", "SSA", "REC", "FOR", "POA"];
const SIGLA = /^[A-Za-z]{3}$/;

function detalhe(a: Aeroporto): string {
  return [a.nome, localAeroporto(a)].filter(Boolean).join(" · ");
}

/** Destaca o trecho digitado no nome da cidade, ignorando acentos. */
function destacar(texto: string, termo: string): ReactNode {
  const t = termo.trim();
  if (t.length < 2) return texto;
  const sem = texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const i = sem.indexOf(t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase());
  if (i < 0) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <mark>{texto.slice(i, i + t.length)}</mark>
      {texto.slice(i + t.length)}
    </>
  );
}

export function CampoAeroporto({
  nome,
  rotulo,
  icone,
  valor,
  aoMudar,
  placeholder,
}: {
  nome: string;
  rotulo: string;
  icone: ReactNode;
  valor: string;
  aoMudar: (iata: string) => void;
  placeholder: string;
}) {
  const id = useId();
  const listaId = `${id}-lista`;
  const [texto, setTexto] = useState(() => (valor ? nomeAeroporto(valor) : ""));
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const campo = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);

  // Quando o valor muda por fora (botão de inverter), mostra o nome do novo aeroporto.
  useEffect(() => {
    if (valor && infoAeroporto(valor) && document.activeElement !== campo.current) setTexto(nomeAeroporto(valor));
    if (!valor && document.activeElement !== campo.current) setTexto("");
  }, [valor]);

  const buscando = texto.trim() !== "" && !(valor && texto === nomeAeroporto(valor));
  const opcoes = useMemo(
    () => (buscando ? buscarAeroportos(texto, 8) : MAIS_BUSCADOS.map((s) => infoAeroporto(s)!)),
    [buscando, texto],
  );
  const conhecido = valor ? infoAeroporto(valor) : undefined;
  const desconhecido = valor !== "" && !conhecido;

  useEffect(() => {
    lista.current?.querySelector<HTMLElement>(`[data-i="${ativo}"]`)?.scrollIntoView({ block: "nearest" });
  }, [ativo]);

  function escolher(a: Aeroporto) {
    aoMudar(a.iata);
    setTexto(nomeAeroporto(a.iata));
    setAberto(false);
  }

  function digitar(v: string) {
    setTexto(v);
    setAberto(true);
    setAtivo(0);
    // Só vale como escolha se for a sigla de um aeroporto da lista ("rio" e "sao" não são siglas).
    const sigla = v.trim().toUpperCase();
    aoMudar(SIGLA.test(sigla) && infoAeroporto(sigla) ? sigla : "");
  }

  function sair() {
    setAberto(false);
    if (valor) {
      if (conhecido) setTexto(nomeAeroporto(valor));
      return;
    }
    // Digitou "Recife" e saiu sem escolher: fica com o primeiro resultado.
    if (buscando && opcoes[0]) escolher(opcoes[0]);
    // Sigla de 3 letras que não está na lista: usa assim mesmo e avisa.
    else if (SIGLA.test(texto.trim())) aoMudar(texto.trim().toUpperCase());
  }

  return (
    <div className="campo">
      <label htmlFor={id}>{rotulo}</label>
      <div className={`aeroporto${aberto ? " aberto" : ""}${valor ? " escolhido" : ""}`}>
        <span className="aeroporto-icone" aria-hidden>{icone}</span>
        <input
          ref={campo}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={aberto}
          aria-controls={listaId}
          aria-autocomplete="list"
          aria-activedescendant={aberto && opcoes[ativo] ? `${id}-${opcoes[ativo].iata}` : undefined}
          value={texto}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => digitar(e.target.value)}
          onFocus={(e) => {
            setAberto(true);
            setAtivo(0);
            e.currentTarget.select();
          }}
          onClick={() => setAberto(true)}
          onBlur={sair}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setAberto(true);
              setAtivo((i) => Math.min(i + 1, opcoes.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setAtivo((i) => Math.max(i - 1, 0));
            } else if (e.key === "Enter" && aberto && opcoes[ativo]) {
              e.preventDefault();
              escolher(opcoes[ativo]);
            } else if (e.key === "Escape") {
              setAberto(false);
            }
          }}
        />
        {valor && <span className={desconhecido ? "aeroporto-sigla fora" : "aeroporto-sigla"}>{valor}</span>}
        <input type="hidden" name={nome} value={valor} />

        {aberto && (
          <ul ref={lista} id={listaId} role="listbox" className="aeroporto-lista" onMouseDown={(e) => e.preventDefault()}>
            {!buscando && <li className="aeroporto-grupo" role="presentation">Mais buscados</li>}
            {opcoes.length === 0 ? (
              <li className="aeroporto-vazio" role="presentation">
                {SIGLA.test(texto.trim())
                  ? <>Não temos <b>{texto.trim().toUpperCase()}</b> na lista. Ao sair do campo, a sigla será usada assim mesmo.</>
                  : <>Nenhum aeroporto encontrado. Tente o nome da cidade ou a sigla de 3 letras.</>}
              </li>
            ) : (
              opcoes.map((a, i) => (
                <li
                  key={a.iata}
                  id={`${id}-${a.iata}`}
                  data-i={i}
                  role="option"
                  aria-selected={i === ativo}
                  className={i === ativo ? "ativo" : undefined}
                  onMouseEnter={() => setAtivo(i)}
                  onClick={() => escolher(a)}
                >
                  <span className="opcao-sigla">{a.iata}</span>
                  <span className="opcao-texto">
                    <b>{destacar(a.cidade, buscando ? texto : "")}</b>
                    <small>{detalhe(a)}</small>
                  </span>
                  {a.pais && <span className="opcao-intl">Internacional</span>}
                </li>
              ))
            )}
          </ul>
        )}
      </div>
      {desconhecido && !aberto && (
        <small className="aeroporto-aviso">Sigla fora da nossa lista. Confira se {valor} é o aeroporto certo.</small>
      )}
    </div>
  );
}
