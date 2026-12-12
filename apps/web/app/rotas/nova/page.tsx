import { DIAS } from "@/lib/formato";
import { criarRota } from "../../acoes";

export default function NovaRota() {
  return (
    <>
      <h1>Nova rota</h1>
      <form action={criarRota} className="formulario">
        <div className="linha">
          <label>Origem (IATA)<input name="origin" required maxLength={3} placeholder="GIG" /></label>
          <label>Destino (IATA)<input name="destination" required maxLength={3} placeholder="REC" /></label>
        </div>
        <label>
          Tipo de viagem
          <select name="tripType" defaultValue="ONE_WAY">
            <option value="ONE_WAY">Somente ida</option>
            <option value="ROUND_TRIP">Ida e volta</option>
          </select>
        </label>
        <div className="linha">
          <label>Ida a partir de<input type="date" name="dateStart" required /></label>
          <label>Ida até<input type="date" name="dateEnd" required /></label>
        </div>
        <div className="linha">
          <label>Estadia mínima (dias)<input type="number" name="minDays" min={1} /></label>
          <label>Estadia máxima (dias)<input type="number" name="maxDays" min={1} /></label>
        </div>
        <fieldset>
          <legend>Dias da semana para a ida (vazio = todos)</legend>
          <div className="dias">
            {DIAS.map((d, i) => (
              <label key={d}><input type="checkbox" name="outboundWeekdays" value={i} /> {d}</label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Dias da semana para a volta (vazio = todos)</legend>
          <div className="dias">
            {DIAS.map((d, i) => (
              <label key={d}><input type="checkbox" name="returnWeekdays" value={i} /> {d}</label>
            ))}
          </div>
        </fieldset>
        <div className="linha">
          <label className="dias"><input type="checkbox" name="directOnly" /> Só voos diretos</label>
          <label>Máx. paradas<input type="number" name="maxStops" min={0} /></label>
          <label>Adultos<input type="number" name="adults" min={1} defaultValue={1} /></label>
        </div>
        <div className="linha">
          <label>Alvo: custo equivalente até (R$)<input name="targetPriceBrl" inputMode="decimal" placeholder="300" /></label>
          <label>Alvo: até (milhas)<input type="number" name="targetMiles" min={0} placeholder="15000" /></label>
        </div>
        <label>Verificar a cada (horas)<input type="number" name="checkIntervalHours" min={1} defaultValue={6} /></label>
        <p className="suave">
          Cada data da janela é uma consulta à Smiles (ida e volta: datas de ida + datas de volta). As consultas saem uma por vez,
          com pelo menos 30 segundos entre elas, e cada varredura tem um limite de consultas.
        </p>
        <button className="primario">Salvar rota</button>
      </form>
    </>
  );
}
