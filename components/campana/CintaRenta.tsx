"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { EVENTO_AVISO_RENTA, estadoRenta, hoyEnEspana } from "@/lib/campanaRenta";

/** Velocidad del texto, en píxeles por segundo: se lee sin perseguirlo. */
const VELOCIDAD = 40;

/**
 * Cinta de la campaña de la renta 2026, justo debajo del hero de la home.
 *
 * Tres bloques: en rojo y fijo, la cuenta atrás al plazo que manda en cada
 * fase; en papel, corriendo, los mensajes de acción (el primero cambia con la
 * fase); en azul y fijo, «Reservar mi renta», que abre el aviso. El papel
 * separa lo que corre del rojo y del hero, que es azul. En móvil va en dos
 * filas: la cuenta atrás arriba y debajo los mensajes con la flecha.
 *
 * Toda la banda es un único botón: un botón que se mueve no se puede pulsar,
 * así que lo que corre es solo texto.
 *
 * §12 — Es la excepción al «nunca en bucle» que se propuso como enmienda v1.4:
 * lenta, se para con el puntero encima o con el foco, queda quieta si el
 * sistema pide menos movimiento (globals.css) y solo existe mientras dura la
 * campaña. §10 — El rojo queda en un bloque fino: la primera pantalla sigue
 * siendo mucho más azul que roja.
 *
 * La página es estática: `hoyInicial` es el día en que se generó, y al montar
 * se cambia por el del visitante.
 */
export default function CintaRenta({ hoyInicial }: { hoyInicial: string }) {
  const t = useTranslations("campanaRenta");
  const [hoy, setHoy] = useState(hoyInicial);
  const grupo = useRef<HTMLSpanElement>(null);
  const carril = useRef<HTMLSpanElement>(null);

  useEffect(() => setHoy(hoyEnEspana()), []);

  const estado = estadoRenta(hoy);

  // La duración sale del ancho real del texto para que la velocidad sea la
  // misma en cualquier idioma y fase, también cuando termina de cargar la fuente.
  useEffect(() => {
    const g = grupo.current;
    const c = carril.current;
    if (!g || !c) return;
    const ajustar = () =>
      c.style.setProperty("--duracion-cinta", `${Math.max(20, g.offsetWidth / VELOCIDAD)}s`);
    ajustar();
    const observador = new ResizeObserver(ajustar);
    observador.observe(g);
    return () => observador.disconnect();
  }, [estado?.fase]);

  if (!estado) return null;

  const clave = `fases.${estado.fase}`;
  const dias = t("dias", { n: estado.dias });
  const cuenta = t.rich(`${clave}.cinta`, { dias, b: (c) => <b className="font-extrabold">{c}</b> });
  const cuentaTexto = t.markup(`${clave}.cinta`, { dias, b: (c) => c });
  const mensajes = t.raw(`${clave}.mensajes`) as string[];

  // Los mensajes van dos veces en cada mitad del carril: así cada mitad es más
  // ancha que cualquier pantalla y el bucle no deja hueco.
  const contenido = [0, 1].map((vuelta) => (
    <span key={vuelta} className="flex flex-none items-center">
      {mensajes.map((m, i) => (
        <span key={i} className="flex flex-none items-center gap-5 pr-5">
          <span>{m}</span>
          <span aria-hidden="true" className="h-[7px] w-[7px] flex-none bg-rojo" />
        </span>
      ))}
    </span>
  ));

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`${t("titulo")}. ${cuentaTexto}. ${t("reservar")}`}
      onClick={() =>
        window.dispatchEvent(new CustomEvent(EVENTO_AVISO_RENTA, { detail: { origen: "cinta" } }))
      }
      // Tres bloques hermanos: en escritorio, una fila; en móvil el rojo ocupa
      // la primera y los otros dos bajan a la segunda (el que corre parte de
      // todo el ancho menos la flecha; con base 0 se quedaba en la primera fila
      // sin ancho). Los rellenos en % miden el ancho de la banda y alinean el
      // texto con el contenido de la página.
      className="group flex w-full flex-wrap text-left text-[14.5px] focus-visible:-outline-offset-4 md:h-[50px] md:flex-nowrap"
    >
      {/* Fija: la cuenta atrás. */}
      <span className="flex h-10 w-full flex-none items-center gap-3 whitespace-nowrap bg-rojo px-6 font-semibold text-blanco md:h-auto md:w-auto md:pl-[max(1.5rem,calc((100%-72rem)/2+1.5rem))] md:pr-6">
        <span className="border-[1.5px] border-blanco px-2 py-[3px] text-[11px] font-extrabold uppercase leading-none tracking-[0.1em]">
          {t("chip")}
        </span>
        <span>{cuenta}</span>
      </span>

      {/* Lo que corre. Solo texto, sin nada que pulsar dentro. */}
      <span
        aria-hidden="true"
        className="relative flex h-11 min-w-0 grow basis-[calc(100%-3rem)] items-center overflow-hidden bg-papel font-semibold text-azul md:h-auto md:basis-0"
      >
        <span
          ref={carril}
          className="flex w-max flex-none animate-cinta whitespace-nowrap pl-5 will-change-transform group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused]"
        >
          <span ref={grupo} className="flex flex-none">
            {contenido}
          </span>
          <span className="flex flex-none">{contenido}</span>
        </span>
      </span>

      {/* Fija: la acción. */}
      <span className="flex h-11 w-12 flex-none items-center justify-center gap-2 whitespace-nowrap bg-azul font-bold md:w-auto md:justify-start text-blanco transition-colors group-hover:bg-[#121a52] md:h-auto md:pl-6 md:pr-[max(1.5rem,calc((100%-72rem)/2+1.5rem))]">
        <span className="hidden md:inline">{t("reservar")}</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </span>
    </button>
  );
}
