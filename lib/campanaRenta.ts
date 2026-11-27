/**
 * Campaña de la renta 2026: fechas y fase del calendario.
 *
 * La cinta de la home y el aviso cambian de mensaje solos según el día del
 * visitante, sin publicar nada: hasta el cierre del ejercicio, en enero
 * (Hacienda recibe los modelos 172 y 173), de febrero a la apertura, durante la
 * campaña y, desde el 1 de julio de 2027, desaparecen.
 *
 * Lo único que hay que tocar es la apertura cuando la AEAT publique el día: la
 * fecha de aquí y la etiqueta del hito `apertura` en los tres idiomas
 * (`campanaRenta.hitos` de messages/*.json), que hasta entonces dice solo «Abril 2027».
 */

export const FECHAS_RENTA = {
  cierre: "2026-12-31",
  datos: "2027-01-31",
  fin721: "2027-03-31",
  /** Provisional: la de 2025 abrió el 8 de abril. */
  apertura: "2027-04-07",
  fin: "2027-06-30",
} as const;

export type HitoRenta = keyof typeof FECHAS_RENTA;
export const HITOS_RENTA = Object.keys(FECHAS_RENTA) as HitoRenta[];

/**
 * - cierre: hasta el 31 de diciembre.
 * - enero: los exchanges con sede en España envían los modelos 172 y 173.
 * - datos: Hacienda ya los tiene; cuenta atrás al 721.
 * - antes: del 1 de abril a la apertura; cuenta atrás a la apertura.
 * - campana: abierta hasta el 30 de junio.
 */
export type FaseRenta = "cierre" | "enero" | "datos" | "antes" | "campana";

export interface EstadoRenta {
  fase: FaseRenta;
  /** Días hasta el plazo que manda en esta fase. */
  dias: number;
}

/** Día de hoy en España, como AAAA-MM-DD. Las fechas de la AEAT van en hora peninsular. */
export function hoyEnEspana(ahora: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ahora);
}

function utc(iso: string): number {
  const [a, m, d] = iso.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
}

export function diasEntre(desde: string, hasta: string): number {
  return Math.round((utc(hasta) - utc(desde)) / 86_400_000);
}

/** Fase del calendario para un día dado, o null cuando la campaña ya ha cerrado. */
export function estadoRenta(hoy: string): EstadoRenta | null {
  const f = FECHAS_RENTA;
  if (hoy <= f.cierre) return { fase: "cierre", dias: diasEntre(hoy, f.cierre) };
  if (hoy <= f.datos) return { fase: "enero", dias: diasEntre(hoy, f.fin721) };
  if (hoy <= f.fin721) return { fase: "datos", dias: diasEntre(hoy, f.fin721) };
  if (hoy < f.apertura) return { fase: "antes", dias: diasEntre(hoy, f.apertura) };
  if (hoy <= f.fin) return { fase: "campana", dias: diasEntre(hoy, f.fin) };
  return null;
}

/** Evento con el que la cinta abre el aviso, que vive en el layout. */
export const EVENTO_AVISO_RENTA = "cleriontax:aviso-renta";

/** De dónde se abrió el aviso. Viaja al formulario como `?origen=` y llega a Airtable. */
export type OrigenAviso = "cinta" | "aviso";

export const ORIGENES_RENTA: Record<string, string> = {
  "renta-2026-cinta": "Renta 2026 · cinta",
  "renta-2026-aviso": "Renta 2026 · aviso",
};
