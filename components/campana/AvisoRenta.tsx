"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { ArrowRight, Check, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import IconoWhatsApp from "@/components/brand/IconoWhatsApp";
import { useCookieConsent } from "@/contexts/CookieConsentContext";
import {
  EVENTO_AVISO_RENTA,
  FECHAS_RENTA,
  HITOS_RENTA,
  diasEntre,
  estadoRenta,
  hoyEnEspana,
  type HitoRenta,
  type OrigenAviso,
} from "@/lib/campanaRenta";

/**
 * Aviso de la campaña de la renta 2026.
 *
 * Arriba, siempre, «CAMPAÑA DE LA RENTA 2026» en una banda roja, la misma
 * señal que la cinta; debajo, el mensaje de la fase y el calendario con quién
 * hace qué en cada fecha; en azul, las dos acciones: reservar (al diagnóstico)
 * y WhatsApp. Cabe entero en pantalla: en móvil el calendario se queda en
 * fecha y título.
 *
 * Cuándo sale solo: una vez por carga de la web. Al pasar de una página a otra
 * dentro de ella no vuelve a saltar; al recargar, sí (lo pidió así el
 * usuario: sin límite entre visitas). No salta al entrar, sino a los 15 s o al
 * pasar del 40 % de la página (en escritorio, también al ir a salir de ella);
 * después de responder a las cookies, y nunca en contacto ni en las páginas
 * legales. Si ya se abrió desde la cinta, cuenta como esa vez. Desde la cinta
 * se abre siempre. En móvil es una hoja desde abajo que deja ver la página detrás,
 * para que no cuente como intersticial intrusivo.
 *
 * Es un <dialog> nativo: el foco entra y vuelve solo, y Esc lo cierra. En una
 * pantalla tan baja que no quepa, el botón de reservar queda fijo abajo
 * mientras el principal no se ve.
 */

const ESPERA_MS = 15_000;
const UMBRAL_SCROLL = 0.4;
const SIN_AVISO = /^\/(es|en|ca)\/(contacto|contact|contacte|aviso-legal|privacidad|cookies)(\/|$)/;
const WHATSAPP = "https://wa.me/34663482301";
/**
 * Si ya salió en esta carga de la web. Vive fuera del componente: sobrevive a
 * la navegación entre páginas (y a que el layout se vuelva a montar al cambiar
 * de idioma) y solo se borra al recargar.
 */
let yaSalio = false;

/** Hitos que dependen de otros y no del visitante. */
const DE_OTROS: HitoRenta[] = ["datos"];

export default function AvisoRenta() {
  const t = useTranslations("campanaRenta");
  const pathname = usePathname();
  const { hasConsented } = useCookieConsent();
  const dialogo = useRef<HTMLDialogElement>(null);
  const principal = useRef<HTMLDivElement>(null);
  const [hoy, setHoy] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const [origen, setOrigen] = useState<OrigenAviso>("aviso");
  const [principalVisible, setPrincipalVisible] = useState(true);

  useEffect(() => setHoy(hoyEnEspana()), []);
  const estado = hoy ? estadoRenta(hoy) : null;
  const fase = estado?.fase;

  const abrir = useCallback((desde: OrigenAviso) => {
    yaSalio = true;
    setOrigen(desde);
    setAbierto(true);
  }, []);

  const cerrar = useCallback(() => dialogo.current?.close(), []);

  // El estado manda; el <dialog> lo sigue.
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    }
  }, [abierto]);

  // El botón fijo de abajo solo aparece mientras el principal está fuera de la vista.
  useEffect(() => {
    const d = dialogo.current;
    const p = principal.current;
    if (!abierto || !d || !p) return;
    const observador = new IntersectionObserver(([e]) => setPrincipalVisible(e.isIntersecting), { root: d });
    observador.observe(p);
    return () => observador.disconnect();
  }, [abierto]);

  // Una navegación dentro de la web (al formulario, por ejemplo) lo cierra.
  useEffect(() => {
    cerrar();
  }, [pathname, cerrar]);

  // La cinta lo abre con un evento.
  useEffect(() => {
    const alPedirlo = (e: Event) => {
      const desde = (e as CustomEvent<{ origen?: OrigenAviso }>).detail?.origen ?? "cinta";
      abrir(desde);
    };
    window.addEventListener(EVENTO_AVISO_RENTA, alPedirlo);
    return () => window.removeEventListener(EVENTO_AVISO_RENTA, alPedirlo);
  }, [abrir]);

  // Cuándo sale solo.
  useEffect(() => {
    // Se vuelve a preparar en cada página por si en la anterior no llegó a
    // saltar (por ejemplo, en contacto), pero solo salta una vez por carga.
    if (yaSalio || !fase || !hasConsented || SIN_AVISO.test(pathname)) return;

    const disparar = () => {
      limpiar();
      if (!yaSalio) abrir("aviso");
    };
    const alDesplazar = () => {
      const recorrido = document.documentElement.scrollHeight - window.innerHeight;
      if (recorrido > 0 && window.scrollY / recorrido >= UMBRAL_SCROLL) disparar();
    };
    // El puntero sale por arriba, hacia las pestañas o la barra de direcciones.
    const alSalir = (e: MouseEvent) => {
      if (!e.relatedTarget && e.clientY <= 0) disparar();
    };
    const puntero = window.matchMedia("(pointer: fine)").matches;

    const temporizador = window.setTimeout(disparar, ESPERA_MS);
    window.addEventListener("scroll", alDesplazar, { passive: true });
    if (puntero) document.addEventListener("mouseout", alSalir);

    function limpiar() {
      window.clearTimeout(temporizador);
      window.removeEventListener("scroll", alDesplazar);
      document.removeEventListener("mouseout", alSalir);
    }
    return limpiar;
  }, [fase, hasConsented, pathname, abrir]);

  if (!estado || !hoy) return null;

  const clave = `fases.${estado.fase}`;
  const dias = t("dias", { n: estado.dias });
  const proximo = HITOS_RENTA.find((h) => FECHAS_RENTA[h] >= hoy);

  const reservar = (fijo: boolean) => (
    <Link
      href={`/contacto?origen=renta-2026-${origen}#diagnostico`}
      tabIndex={fijo ? -1 : undefined}
      className="flex h-[54px] w-full items-center justify-between gap-4 bg-rojo px-5 text-[17px] font-bold text-blanco transition-colors hover:bg-rojo/90 sm:h-[58px] sm:text-[18px]"
    >
      <span>{t(`${clave}.accion`)}</span>
      <ArrowRight className="h-5 w-5 flex-none" aria-hidden="true" />
    </Link>
  );

  return (
    <dialog
      ref={dialogo}
      aria-labelledby="aviso-renta-titulo"
      onClose={() => {
        setAbierto(false);
        document.documentElement.style.overflow = "";
      }}
      // Pulsar fuera del panel, sobre el velo, lo cierra.
      onClick={(e) => {
        if (e.target === e.currentTarget) cerrar();
      }}
      className="m-0 mt-auto max-h-[94dvh] w-full max-w-none overflow-y-auto overscroll-contain bg-blanco p-0 text-azul backdrop:bg-azul/60 sm:m-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-3rem)] sm:max-w-[920px]"
    >
      {/* El título de la campaña, siempre el mismo y siempre arriba. */}
      <div className="sticky top-0 z-10 bg-rojo px-14 py-4 sm:py-5">
        <h2
          id="aviso-renta-titulo"
          className="text-balance text-center text-[20px] font-extrabold uppercase leading-[1.15] tracking-[0.02em] text-blanco sm:text-[30px]"
        >
          {t("titulo")}
        </h2>
        <button
          type="button"
          onClick={cerrar}
          aria-label={t("cerrar")}
          className="absolute right-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-blanco transition-colors hover:bg-blanco/15 focus-visible:outline-blanco sm:right-3"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <div className="px-5 py-5 sm:px-8 sm:py-6">
        <h3 className="text-[21px] font-extrabold leading-[1.15] tracking-[-0.03em] text-azul sm:text-[26px]">
          {t(`${clave}.titulo`)}
        </h3>
        <p className="mt-2 hidden max-w-[70ch] text-[16px] leading-[25px] text-pizarra sm:block">
          {t(`${clave}.sub`, { dias })}
        </p>

        <ol className="mt-5 grid grid-cols-1 sm:mt-6 lg:grid-cols-5">
          {HITOS_RENTA.map((h, i) => {
            const pasado = FECHAS_RENTA[h] < hoy;
            const esProximo = h === proximo;
            const ultimo = i === HITOS_RENTA.length - 1;
            const faltan = diasEntre(hoy, FECHAS_RENTA[h]);
            const quien = (
              <span
                className={`inline-block border px-1.5 py-[3px] text-[10.5px] font-bold uppercase leading-[13px] tracking-[0.06em] ${
                  DE_OTROS.includes(h) ? "border-azul text-azul" : "border-niebla text-pizarra"
                }`}
              >
                {t(`hitos.${h}.quien`)}
              </span>
            );
            return (
              <li
                key={h}
                className="grid grid-cols-[16px_minmax(0,1fr)] gap-x-3 pb-3.5 last:pb-0 lg:flex lg:flex-col lg:gap-2.5 lg:pb-0 lg:pr-4"
              >
                <div aria-hidden="true" className="relative lg:h-4">
                  {!ultimo ? (
                    <span
                      className={`absolute -bottom-3.5 left-[7px] top-0 w-0.5 lg:-right-4 lg:bottom-auto lg:left-0 lg:top-[7px] lg:h-0.5 lg:w-auto ${
                        pasado ? "bg-azul" : "bg-niebla"
                      }`}
                    />
                  ) : null}
                  <span
                    className={`absolute left-0 top-0.5 grid h-4 w-4 place-items-center border-2 lg:top-0 ${
                      pasado ? "border-azul bg-azul" : esProximo ? "border-rojo bg-rojo" : "border-azul bg-blanco"
                    }`}
                  >
                    {pasado ? <Check className="h-2.5 w-2.5 text-blanco" strokeWidth={3.5} /> : null}
                  </span>
                </div>
                <div className={`grid content-start gap-0.5 lg:gap-1 ${pasado ? "opacity-60" : ""}`}>
                  <p
                    className={`flex flex-wrap items-baseline gap-x-2 gap-y-1 font-dato text-[16px] font-extrabold leading-tight tracking-[-0.02em] lg:text-[18px] ${
                      esProximo ? "text-rojo" : "text-azul"
                    }`}
                  >
                    {t(`hitos.${h}.etiqueta`)}
                    {esProximo ? (
                      <span className="bg-rojo px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.04em] text-blanco">
                        {faltan === 0 ? t("hoy") : t("en", { dias: t("dias", { n: faltan }) })}
                      </span>
                    ) : null}
                  </p>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-bold leading-snug text-azul">
                    {t(`hitos.${h}.titulo`)}
                    {/* En móvil, quién va al lado del título; en escritorio, al pie. */}
                    <span className="lg:hidden">{quien}</span>
                  </p>
                  <p className="hidden text-[13px] leading-[1.45] text-pizarra lg:block">{t(`hitos.${h}.desc`)}</p>
                  <span className="mt-1 hidden lg:block">{quien}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="bg-azul px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] pt-5 text-blanco sm:px-8 sm:py-6">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div ref={principal}>{reservar(false)}</div>
          <a
            href={`${WHATSAPP}?text=${encodeURIComponent(t("whatsappTexto"))}`}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="flex h-[54px] items-center justify-center gap-2.5 border-[1.5px] border-blanco/60 px-5 text-[16px] font-bold text-blanco transition-colors hover:border-blanco hover:bg-blanco/5 sm:h-[58px] sm:text-[17px]"
          >
            <IconoWhatsApp className="h-5 w-5 flex-none" />
            {t("whatsapp")}
          </a>
        </div>
        <p className="mt-3 text-nota text-niebla">{t(`${clave}.promesa`)}</p>
      </div>

      {/* El mismo botón, fijo abajo, mientras el principal no se ve. Para el
          teclado y los lectores de pantalla ya está el principal. */}
      <div
        aria-hidden="true"
        className={`sticky bottom-0 z-10 border-t border-blanco/20 bg-azul px-5 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 sm:px-8 ${
          principalVisible ? "hidden" : ""
        }`}
      >
        {reservar(true)}
      </div>
    </dialog>
  );
}
