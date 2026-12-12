/**
 * La descripción de la regla de una incidencia de SonarQube (change pr-sonar-issue-context,
 * decisiones 1 y 2; D139): la premisa de la regla y cuándo no se cumple, que es lo que decide si
 * la incidencia es *real*. Es un módulo del adaptador de los hallazgos, como `sonar-issues.ts`.
 *
 * - **De SonarCloud** (`api/rules/show`), con un token propio y de solo lectura: sin token, la
 *   respuesta no trae la descripción. Sin token configurado no se pide nada.
 * - **Solo la introducción, la causa (`root_cause`) y los párrafos de «Exceptions» de cualquier
 *   sección**, en texto plano: el resto de `how_to_fix` es código de ejemplo por *framework*, y
 *   `resources`, enlaces.
 * - **Se guarda por regla mientras el proceso vive**, también la de una regla sin descripción. Un
 *   fallo (red, 401, 5xx, o SonarCloud que no responde en 10 s) no se guarda ni se reintenta: se
 *   deja en el log y la incidencia se tría sin descripción. Sin el límite de tiempo, un SonarCloud
 *   colgado pararía el triaje del push. Una respuesta que no tiene la forma esperada es otro fallo.
 */
import * as z from 'zod';

export interface SonarRulesOptions {
  /** La raíz de SonarCloud, p. ej. `https://sonarcloud.io`. */
  url: string;
  organization: string;
  /** El token de solo lectura del babysitter; `null` si no se ha configurado. */
  token: string | null;
  log: (line: string) => void;
  /** Cuánto se espera la respuesta de SonarCloud. Por defecto, 10 s. */
  timeoutMs?: number;
  /** Para los tests; por defecto, el `fetch` de Node. */
  fetch?: typeof globalThis.fetch;
}

export interface SonarRules {
  /** La descripción de la regla en texto plano, o `null` si no la hay o no ha llegado. */
  description(rule: string): Promise<string | null>;
}

/** Lo que se lee de `api/rules/show`: sin token, `descriptionSections` no viene. */
const ruleSchema = z.object({
  rule: z.object({
    descriptionSections: z.array(z.object({ key: z.string(), content: z.string() })).optional(),
  }),
});

type DescriptionSection = { key: string; content: string };

/** Las secciones que van enteras, en este orden. */
const WHOLE = ['introduction', 'root_cause'];
/** Un encabezado HTML, para cortar los párrafos de «Exceptions» en el siguiente. */
const HEADING = /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi;

export function createSonarRules({
  url,
  organization,
  token,
  log,
  timeoutMs = 10_000,
  fetch = globalThis.fetch,
}: SonarRulesOptions): SonarRules {
  const descriptions = new Map<string, Promise<string | null>>();

  async function request(rule: string): Promise<string | null> {
    const endpoint = new URL('/api/rules/show', url);
    endpoint.searchParams.set('key', rule);
    endpoint.searchParams.set('organization', organization);
    const response = await fetch(endpoint, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { rule: read } = ruleSchema.parse(await response.json());
    return describe(read.descriptionSections ?? []);
  }

  return {
    description(rule) {
      if (token === null) return Promise.resolve(null);
      let description = descriptions.get(rule);
      if (!description) {
        description = request(rule).catch((error: unknown) => {
          descriptions.delete(rule);
          const reason = error instanceof Error ? error.message : String(error);
          log(`SonarCloud no ha dado la descripción de ${rule}: ${reason}`);
          return null;
        });
        descriptions.set(rule, description);
      }
      return description;
    },
  };
}

/** La introducción, la causa y las excepciones de las demás secciones, o `null` si no queda texto. */
function describe(sections: DescriptionSection[]): string | null {
  const whole = WHOLE.flatMap((key) =>
    sections.filter((section) => section.key === key).map(({ content }) => content),
  );
  const exceptions = sections
    .filter(({ key }) => !WHOLE.includes(key))
    .flatMap(({ content }) => exceptionsOf(content));
  const parts = [...whole, ...exceptions].map(plain).filter((part) => part !== '');
  return parts.length === 0 ? null : parts.join('\n\n');
}

/** Cada encabezado «Exceptions» de un HTML con lo que le sigue hasta el encabezado siguiente. */
function exceptionsOf(html: string): string[] {
  const headings = [...html.matchAll(HEADING)];
  return headings.flatMap((heading, index) => {
    if (plain(heading[1] ?? '') !== 'Exceptions') return [];
    const next = headings[index + 1];
    return [html.slice(heading.index, next?.index ?? html.length)];
  });
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
};

/** El texto de un HTML: sin etiquetas, con las entidades resueltas y los espacios juntos. */
function plain(html: string): string {
  return html
    // Un bloque separa palabras; una etiqueta de línea (`<code>`, `<a>`), no. Una etiqueta acaba en el
    // primer `<` o `>`: con `[^>]*`, un HTML con muchos `<` sin cerrar costaría tiempo cuadrático.
    .replace(/<\/?(?:p|li|ul|ol|h[1-6]|pre|br|div|table|tr|td|th)\b[^<>]*>/gi, ' ')
    .replace(/<[^<>]*>/g, '')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, name: string) => {
      if (name.startsWith('#x') || name.startsWith('#X')) {
        return String.fromCodePoint(Number.parseInt(name.slice(2), 16));
      }
      if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
      return ENTITIES[name.toLowerCase()] ?? entity;
    })
    .replace(/\s+/g, ' ')
    .trim();
}
