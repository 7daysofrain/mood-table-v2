/**
 * La descripción de la regla de una incidencia de SonarQube (change pr-sonar-issue-context,
 * decisiones 1 y 2), con respuestas de `api/rules/show` de SonarCloud en `test/fixtures/sonar/`,
 * grabadas el 12-dic: `rule-S9382.json`, `rule-S5332.json` y `rule-S7044.json` con el token del
 * babysitter, y `rule-S9382-anonymous.json` sin token, que no trae la descripción. Recortadas a la
 * clave, el nombre, la severidad, el lenguaje y `descriptionSections`.
 */
import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

import { fakeFetch, json, text } from '../../test/fake-github.ts';
import { createSonarRules } from './sonar-rules.ts';

async function fixture(name: string): Promise<string> {
  return readFile(new URL(`../../test/fixtures/sonar/${name}`, import.meta.url), 'utf8');
}

const RULES: Record<string, string> = {
  'typescript:S9382': 'rule-S9382.json',
  'typescript:S5332': 'rule-S5332.json',
  'tssecurity:S7044': 'rule-S7044.json',
};

/** SonarCloud con las reglas grabadas; cualquier otra, la respuesta sin descripción. */
function sonarCloud() {
  return fakeFetch(async ({ url }) => {
    const key = new URL(url).searchParams.get('key') ?? '';
    return json(await fixture(RULES[key] ?? 'rule-S9382-anonymous.json'));
  });
}

function rules(
  fetch: typeof globalThis.fetch,
  token: string | null = 'sonar-token',
  timeoutMs?: number,
) {
  const logged: string[] = [];
  const sonarRules = createSonarRules({
    url: 'https://sonarcloud.io',
    organization: '7daysofrain',
    token,
    timeoutMs,
    fetch,
    log: (line) => logged.push(line),
  });
  return { sonarRules, logged };
}

describe('la descripción de una regla de SonarQube (change pr-sonar-issue-context, decisión 1)', () => {
  it('pide api/rules/show con la regla, la organización y el token', async () => {
    const { fetch, calls } = sonarCloud();
    await rules(fetch).sonarRules.description('typescript:S9382');

    expect(calls).toHaveLength(1);
    const [call] = calls;
    const url = new URL(call?.url ?? '');
    expect(call?.method).toBe('GET');
    expect(`${url.origin}${url.pathname}`).toBe('https://sonarcloud.io/api/rules/show');
    expect(url.searchParams.get('key')).toBe('typescript:S9382');
    expect(url.searchParams.get('organization')).toBe('7daysofrain');
    expect(call?.authorization).toBe('Bearer sonar-token');
  });

  it('sin token no pide nada y no hay descripción', async () => {
    const { fetch, calls } = sonarCloud();
    await expect(rules(fetch, null).sonarRules.description('typescript:S9382')).resolves.toBeNull();
    expect(calls).toHaveLength(0);
  });
});

describe('qué parte de la descripción (change pr-sonar-issue-context, decisión 2)', () => {
  it('da la introducción y después la causa, con sus excepciones, en texto plano', async () => {
    const { fetch } = sonarCloud();
    const description = await rules(fetch).sonarRules.description('typescript:S9382');

    expect(description).toMatch(
      /^This rule raises an issue when a Promise is awaited inside a loop body, forcing each iteration’s asynchronous operation to complete before the next one starts\.\n\nasync\/await lets asynchronous operations run concurrently/,
    );
    // Las excepciones de la causa, una vez.
    expect(description).toContain('the loop retries an asynchronous operation until it succeeds');
    expect(description?.match(/Exceptions/g)).toHaveLength(1);
    // Los enlaces de `resources` no.
    expect(description).not.toContain('MDN web docs');
  });

  it('resuelve las entidades, quita las etiquetas y junta los espacios', async () => {
    const { fetch } = sonarCloud();
    const description = await rules(fetch).sonarRules.description('typescript:S9382');

    expect(description).toContain('urls.map(url => fetch(url))');
    expect(description).not.toMatch(/<\/?[a-z][^>]*>/i);
    expect(description).not.toMatch(/&(?:[a-z]+|#\d+|#x[\da-f]+);/i);
    expect(description).not.toMatch(/[ \t]{2,}| \n|\n /);
  });

  it('un HTML con muchos `<` sin cerrar no tarda (S8786)', async () => {
    // Con `[^>]*` en las etiquetas, este texto tardaba unos 3 s: cada `<` recorría el resto.
    const unclosed = '<p '.repeat(40_000);
    const { fetch } = fakeFetch(() =>
      json(JSON.stringify({ rule: { descriptionSections: [{ key: 'introduction', content: unclosed }] } })),
    );
    const started = performance.now();
    await rules(fetch).sonarRules.description('typescript:S9382');

    expect(performance.now() - started).toBeLessThan(500);
  });

  it('añade los párrafos de «Exceptions» de otra sección, sin su código de ejemplo', async () => {
    const { fetch } = sonarCloud();
    const description = await rules(fetch).sonarRules.description('typescript:S5332');

    // Introducción, causa y, de la variante de AWS Kinesis de `how_to_fix`, sus excepciones.
    const intro = description?.indexOf('Using clear-text protocols exposes data in transit');
    const cause = description?.indexOf('An attacker who can observe network traffic');
    const exceptions = description?.indexOf('No issue is reported for the following cases');
    expect(intro).toBe(0);
    expect(cause).toBeGreaterThan(0);
    expect(exceptions).toBeGreaterThan(cause ?? Infinity);
    expect(description).toContain('IANA-reserved documentation and test domains');
    expect(description).not.toContain('new Stream(');
    expect(description).not.toContain('Noncompliant code example');
  });

  it('una regla sin introducción da su causa', async () => {
    const { fetch } = sonarCloud();
    const description = await rules(fetch).sonarRules.description('tssecurity:S7044');

    expect(description).toMatch(/^Path Traversal Server-Side Request Forgery is a sub-class/);
    expect(description).toContain('What is the potential impact?');
    expect(description).not.toContain('URL-encoding');
  });

  it('una regla sin esas secciones no tiene descripción', async () => {
    const { fetch } = sonarCloud();
    await expect(rules(fetch).sonarRules.description('typescript:S0000')).resolves.toBeNull();
  });
});

describe('se guarda por regla mientras el proceso vive (change pr-sonar-issue-context, decisión 1)', () => {
  it('dos incidencias de la misma regla hacen una sola petición', async () => {
    const { fetch, calls } = sonarCloud();
    const { sonarRules } = rules(fetch);

    const [first, second] = await Promise.all([
      sonarRules.description('typescript:S9382'),
      sonarRules.description('typescript:S9382'),
    ]);
    const third = await sonarRules.description('typescript:S9382');

    expect(first).not.toBeNull();
    expect(second).toBe(first);
    expect(third).toBe(first);
    expect(calls).toHaveLength(1);
  });

  it('también si la regla no tiene descripción', async () => {
    const { fetch, calls } = sonarCloud();
    const { sonarRules } = rules(fetch);

    await sonarRules.description('typescript:S0000');
    await expect(sonarRules.description('typescript:S0000')).resolves.toBeNull();

    expect(calls).toHaveLength(1);
  });

  it('cada regla, su petición', async () => {
    const { fetch, calls } = sonarCloud();
    const { sonarRules } = rules(fetch);

    await sonarRules.description('typescript:S9382');
    await sonarRules.description('typescript:S5332');

    expect(calls).toHaveLength(2);
  });
});

describe('si SonarCloud falla (change pr-sonar-issue-context, decisión 1)', () => {
  const failures: [string, () => Response | Promise<Response>][] = [
    ['un 401', () => text('', 401)],
    ['una respuesta sin la forma esperada', () => json('{"errors":[]}')],
    ['un 5xx', () => json('{"errors":[{"msg":"An error occurred"}]}', 503)],
    [
      'un fallo de red',
      () => {
        throw new TypeError('fetch failed');
      },
    ],
  ];

  it.each(failures)('%s no da descripción, se deja en el log y no se guarda', async (_, fail) => {
    let failing = true;
    const { fetch, calls } = fakeFetch(async () =>
      failing ? fail() : json(await fixture('rule-S9382.json')),
    );
    const { sonarRules, logged } = rules(fetch);

    await expect(sonarRules.description('typescript:S9382')).resolves.toBeNull();
    expect(logged).toHaveLength(1);
    expect(logged[0]).toContain('typescript:S9382');

    failing = false;
    await expect(sonarRules.description('typescript:S9382')).resolves.not.toBeNull();
    expect(calls).toHaveLength(2);
  });

  it('si no responde a tiempo, no da descripción y se deja en el log', async () => {
    // Un SonarCloud colgado: solo acaba cuando se cancela la petición.
    const hung: typeof globalThis.fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason as Error));
      });
    const { sonarRules, logged } = rules(hung, 'sonar-token', 20);

    await expect(sonarRules.description('typescript:S9382')).resolves.toBeNull();
    expect(logged).toHaveLength(1);
  });
});
