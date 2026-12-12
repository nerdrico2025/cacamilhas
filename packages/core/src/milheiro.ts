/**
 * Custo equivalente em reais de uma tarifa em milhas:
 * (milhas / 1000 × valor do milheiro) + taxa de embarque.
 */
export function custoEquivalente(milhas: number, valorMilheiroBrl: number, taxaBrl: number): number {
  if (milhas < 0 || valorMilheiroBrl < 0 || taxaBrl < 0) {
    throw new Error("Valores negativos não são válidos no cálculo do milheiro");
  }
  return arredondar((milhas / 1000) * valorMilheiroBrl + taxaBrl);
}

export function arredondar(v: number): number {
  return Math.round(v * 100) / 100;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const inteiro = new Intl.NumberFormat("pt-BR");

export function formatarBrl(v: number): string {
  return brl.format(v).replace(/ /g, " ");
}

export function formatarMilhas(v: number): string {
  return `${inteiro.format(v).replace(/ /g, " ")} milhas`;
}
