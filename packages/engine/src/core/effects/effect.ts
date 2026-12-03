/**
 * Contrato común de los efectos (`docs/arquitectura.md` §2, decisión 1 del change virtual-strip-breathing): el
 * mismo para los de ambiente y los reactivos (patrón *Strategy*). Un efecto no lee el reloj ni
 * guarda nada fuera de su memoria, así que con la misma entrada da siempre el mismo frame.
 */
import type { StripConfig } from '@moodtable/shared';
import type { TSchema } from 'typebox';
import Value from 'typebox/value';

import type { AudioFeatures } from '../audio/analysis.ts';

/** Lo que el bucle le pasa al efecto en cada frame. Es el mismo objeto en todos los frames. */
export interface FrameContext {
  /** Segundos desde que arrancó el bucle: el ambiente se anima con él. */
  time: number;
  /** Segundos desde el frame anterior. */
  dt: number;
  /**
   * Rasgos del audio del pulso, los mismos para todas las tiras. `null` solo si no hay fuente de
   * audio (decisión 4 del change strip-effect-switch).
   */
  audio: AudioFeatures | null;
}

export interface Effect<P, M> {
  /** Identificador estable: `"breathing"`, `"spectrum"`… */
  id: string;
  /** Reactivo (`true`) o de ambiente (`false`), como `usesAudio` del catálogo de efectos. */
  usesAudio: boolean;
  /** Tipos, rangos y valores por defecto de los parámetros: el panel genera sus controles con él. */
  paramsSchema: TSchema;
  /** Memoria del efecto entre frames, una por tira. No es el estado del instrumento. */
  createMemory(strip: StripConfig): M;
  /**
   * Escribe el frame en `out` (RGB, 3 bytes por LED). Se llama en cada frame: no debe crear
   * objetos, para no provocar pausas del recolector de basura.
   *
   * Escribe **todo** `out` en cada llamada y **nunca lee** lo que había: el bucle lo escala en su
   * sitio con la intensidad antes de las salidas (decisión 2 del change instrument-intensity). Si
   * un efecto necesita su frame anterior, lo guarda en su memoria. Un test del registro lo comprueba
   * para todos los efectos.
   */
  render(ctx: FrameContext, params: P, memory: M, out: Uint8Array): void;
}

/** Los parámetros de un efecto con los valores por defecto de su esquema. */
export function defaultParams<P>(effect: Effect<P, unknown>): P {
  return Value.Create(effect.paramsSchema) as P;
}
