/** Coordenadas aproximadas dos principais aeroportos do Brasil (lat, lon). */
export const AEROPORTOS: Record<string, [number, number]> = {
  GRU: [-23.4356, -46.4731], CGH: [-23.6261, -46.6564], VCP: [-23.0074, -47.1345],
  GIG: [-22.8099, -43.2506], SDU: [-22.9105, -43.1631], CNF: [-19.6244, -43.9719],
  PLU: [-19.8512, -43.9506], BSB: [-15.8692, -47.9208], SSA: [-12.9086, -38.3225],
  REC: [-8.1265, -34.9236], FOR: [-3.7763, -38.5326], NAT: [-5.7681, -35.3761],
  MCZ: [-9.5108, -35.7917], AJU: [-10.984, -37.0703], JPA: [-7.1484, -34.9504],
  SLZ: [-2.5854, -44.2341], THE: [-5.0599, -42.8235], BEL: [-1.3793, -48.4763],
  MAO: [-3.0386, -60.0497], POA: [-29.9944, -51.1714], CWB: [-25.5285, -49.1758],
  FLN: [-27.6703, -48.5525], NVT: [-26.88, -48.6514], JOI: [-26.2245, -48.7974],
  IGU: [-25.6003, -54.4873], LDB: [-23.3336, -51.1301], MGF: [-23.4761, -52.0162],
  CGB: [-15.6529, -56.1167], CGR: [-20.4687, -54.6725], GYN: [-16.632, -49.2207],
  VIX: [-20.2581, -40.2864], PMW: [-10.2915, -48.357], PVH: [-8.7093, -63.9023],
  RBR: [-9.8689, -67.8981], BVB: [2.8463, -60.6922], MCP: [0.0507, -51.0722],
  STM: [-2.4247, -54.7858], IOS: [-14.816, -39.0333], BPS: [-16.4386, -39.0809],
  UDI: [-18.8836, -48.2253], RAO: [-21.1364, -47.7767], SJP: [-20.8166, -49.4065],
  XAP: [-27.1342, -52.6566], CXJ: [-29.1971, -51.1875], JDO: [-7.2189, -39.2701],
  FEN: [-3.8549, -32.4233], PNZ: [-9.3624, -40.5691], MOC: [-16.7069, -43.8189],
  IMP: [-5.5313, -47.46], MAB: [-5.3686, -49.138], CPV: [-7.2699, -35.8964],
  JJD: [-2.9067, -40.3581], PHB: [-2.8939, -41.7319], SSZ: [-23.9281, -46.2994],
};

/** Distância em linha reta, em milhas terrestres, entre dois aeroportos conhecidos. */
export function distanciaMilhas(origem: string, destino: string): number | null {
  const a = AEROPORTOS[origem];
  const b = AEROPORTOS[destino];
  if (!a || !b) return null;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * 3958.8 * Math.asin(Math.sqrt(h)));
}
