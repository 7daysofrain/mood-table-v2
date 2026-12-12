/**
 * La configuración del PR Babysitter (change pr-tracking, decisiones 3 y 8), de las variables de
 * entorno del contenedor, que vienen de un `.env` sin commitear (`.env.example` tiene los nombres).
 * Se valida con zod al arrancar: si falta algo o no vale, el proceso no arranca y dice qué
 * variable.
 */
import { readFileSync } from 'node:fs';

import * as z from 'zod';

const required = z.string().trim().min(1, 'falta');
const positiveInteger = z.coerce
  .number('no es un número')
  .int('no es un número entero')
  .positive('tiene que ser mayor que 0');
const positiveNumber = z.coerce.number('no es un número').positive('tiene que ser mayor que 0');

/** Una lista de nombres separados por comas, sin los espacios de alrededor ni los vacíos. */
function names(list: string): string[] {
  return list
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');
}

const envSchema = z.object({
  GITHUB_TOKEN: required,
  GITHUB_MAINTAINER: required,
  LINEAR_CLIENT_ID: required,
  LINEAR_CLIENT_SECRET: required,
  LINEAR_MAINTAINER_PROFILE_URL: required.pipe(z.url('no es una URL')),
  LINEAR_INBOX_ISSUE_ID: required,
  DECISION_MODEL_API_KEY: required,
  // La GitHub App del PR Babysitter (change pr-app-identity, decisión 4; D136): el client ID va en el
  // `.env` y la ruta de la clave la pone el compose. Obligatorias: sin ellas no hay resumen ni
  // relanzamientos, y nunca se escriben con el PAT.
  GITHUB_APP_CLIENT_ID: required,
  GITHUB_APP_PRIVATE_KEY_FILE: required,
  // El login de la App: sus resúmenes cuentan y sus commits son las vueltas del arreglo.
  GITHUB_APP_LOGIN: z.string().trim().min(1).default('mood-table-pr-babysitter[bot]'),
  GITHUB_REVIEWER: z.string().trim().min(1).default('chatgpt-codex-connector[bot]'),
  POLL_INTERVAL_SECONDS: positiveInteger.default(60),
  TRACKING_TIMEOUT_MINUTES: positiveInteger.default(30),
  TRACKING_NOT_RUN_MARGIN_SECONDS: positiveInteger.default(120),
  DECISION_MODEL_BASE_URL: z.url('no es una URL').default('https://ollama.com'),
  DECISION_MODEL: z.string().trim().min(1).default('clef:27b'),
  // 0 vale: Clef en local no cobra.
  DECISION_MODEL_INPUT_PRICE_PER_MTOK: z.coerce
    .number('no es un número')
    .min(0, 'no puede ser negativo')
    .default(0.24),
  // Por encima de 0,5: si no, los cortes de real y no aplica se cruzarían.
  TRIAGE_THRESHOLD: z.coerce
    .number('no es un número')
    .gt(0.5, 'tiene que ser mayor que 0,5')
    .max(1, 'no puede pasar de 1')
    .default(0.8),
  TRIAGE_BUDGET_USD: positiveNumber.default(0.05),
  // Separadas por comas. Sin ningún nombre (`,`), la regla no decide ninguna.
  TRIAGE_RULE_CHECKS: z.string().default('lint,typecheck,SonarCloud Code Analysis').transform(names),
  // La comprobación que lista las incidencias nuevas de SonarQube, por su nombre en main.
  TRIAGE_SONAR_ISSUES_CHECK: z
    .string()
    .default('sonar-issues')
    .transform((name) => name.trim()),
  // Separadas por comas. Sin ningún nombre (`,`), no se relanza ninguna.
  RERUN_CHECKS: z.string().default('test,e2e').transform(names),
  // SonarCloud, para la descripción de la regla de cada incidencia (change pr-sonar-issue-context,
  // decisión 1; D139). El token es opcional: sin él (o vacío), las incidencias van sin descripción.
  SONAR_TOKEN: z
    .string()
    .optional()
    .transform((token) => token?.trim() || null),
  SONAR_ORGANIZATION: z.string().trim().min(1).default('7daysofrain'),
  SONAR_URL: z.url('no es una URL').default('https://sonarcloud.io'),
  // El fixer del compose (change pr-fixer, decisión 4). Sin él, el sistema no arregla.
  FIXER_URL: z.url('no es una URL').optional(),
  // La vuelta atrás del arreglo (decisión 11): con `false`, avisa en vez de arreglar.
  FIX_ENABLED: z
    .enum(['true', 'false'], 'tiene que ser true o false')
    .default('true')
    .transform((value) => value === 'true'),
  FIX_BUDGET_USD: positiveNumber.default(2),
  FIX_TIMEOUT_MINUTES: positiveInteger.default(60),
  // Push del sistema seguidos que se permiten en una PR (decisión 7): 3, asumido.
  FIX_MAX_ROUNDS: positiveInteger.default(3),
});

export interface Config {
  /**
   * PAT fine-grained del mantenedor, limitado al repo (decisión 3): con él se lee GitHub y se pide la
   * revisión, que Codex solo atiende del mantenedor (BA7, D83). Tiene *Contents* solo en lectura
   * (D117), así que no puede subir commits ni integrar (change pr-review-request, decisión 1).
   */
  githubToken: string;
  /**
   * La GitHub App del PR Babysitter (D128, D136): con ella se publica el resumen del triaje y se
   * relanza (change pr-app-identity, decisiones 3 y 4). Su login cuenta para no repetir el resumen y
   * para las vueltas del arreglo.
   */
  githubApp: { clientId: string; privateKey: string; login: string };
  /**
   * Login de GitHub del mantenedor, dueño de `githubToken`: solo se siguen sus PR, y solo cuentan las
   * peticiones de revisión de su cuenta (change pr-review-request, decisión 3).
   */
  githubMaintainer: string;
  /** Cuenta de GitHub del revisor: solo cuentan sus comentarios (decisión 7). */
  githubReviewer: string;
  linearClientId: string;
  linearClientSecret: string;
  /** URL del perfil del mantenedor en Linear, con la que se le menciona. */
  linearMaintainerProfileUrl: string;
  /** ID del issue buzón, para los avisos sin tarea (decisión 2). */
  linearInboxIssueId: string;
  /** Tiempo entre vueltas (decisión 8). */
  pollIntervalMs: number;
  /**
   * Cuánto se esperan las comprobaciones, desde que se ve un push, y la revisión, desde que pasan
   * (decisión 8; change pr-review-request, decisión 5).
   */
  trackingTimeoutMs: number;
  /**
   * Cuánto se espera, con una comprobación que falla y nada en cola ni en curso, a las que no tienen
   * *check run* antes de darlas por no ejecutadas (change pr-checks-not-run, decisión 3).
   */
  trackingNotRunMarginMs: number;
  /**
   * El modelo de decisión del triaje (change pr-shadow-triage, decisión 3): la URL del proveedor,
   * sin `/v1/systemone`, el modelo fijado por su id y la clave de la cuenta.
   */
  decisionModelBaseUrl: string;
  decisionModel: string;
  decisionModelApiKey: string;
  /** Lo que cobra el proveedor por millón de tokens de entrada; la salida es gratis (decisión 6). */
  decisionModelInputPricePerMTok: number;
  /** La probabilidad a partir de la que un hallazgo es real; su complemento, no aplica (decisión 4). */
  triageThreshold: number;
  /** El tope de gasto del triaje de cada PR, en dólares (decisión 6). */
  triageBudgetUsd: number;
  /**
   * Las comprobaciones deterministas, por su nombre en la rama base: si fallan, salen reales por
   * regla, sin preguntar al modelo (change pr-check-triage, decisión 6).
   */
  triageRuleChecks: string[];
  /**
   * La comprobación que lista las incidencias nuevas de SonarQube: cada incidencia que anota es un
   * hallazgo (change pr-sonar-issue-triage, decisión 2).
   */
  triageSonarIssuesCheck: string;
  /**
   * Las comprobaciones relanzables, por su nombre en la rama base: si fallan en su primer intento,
   * se relanzan una vez antes del estado final (change pr-check-rerun, decisión 7).
   */
  rerunChecks: string[];
  /**
   * SonarCloud, de donde sale la descripción de la regla de cada incidencia (change
   * pr-sonar-issue-context, decisión 1; D139): su URL, la organización y el token de solo lectura
   * del babysitter, propio y no el de la CI. `token` es `null` sin `SONAR_TOKEN`: no se pide nada.
   */
  sonar: { url: string; organization: string; token: string | null };
  /**
   * El arreglo (change pr-fixer, decisiones 3, 8 y 11): dónde está el *fixer*, si se arregla, el tope
   * de gasto de cada PR en dólares y cuánto se espera un trabajo desde que se pide. `null` sin
   * `FIXER_URL`: el sistema no arregla.
   */
  fix: {
    url: string;
    enabled: boolean;
    budgetUsd: number;
    timeoutMs: number;
    maxRounds: number;
  } | null;
}

const INVALID = 'La configuración del PR Babysitter no vale (mira .env.example):';

export type ConfigResult = { ok: true; config: Config } | { ok: false; error: string };

/** Lee la configuración de las variables de entorno. Una variable vacía cuenta como que falta. */
export function loadConfig(env: Record<string, string | undefined>): ConfigResult {
  const present = Object.fromEntries(Object.entries(env).filter(([, value]) => value !== ''));
  const parsed = envSchema.safeParse(present);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((issue) => {
      const name = issue.path.join('.');
      return `- ${name}: ${name in present ? issue.message : 'falta'}`;
    });
    return {
      ok: false,
      error: [INVALID, ...lines].join('\n'),
    };
  }
  const vars = parsed.data;
  let privateKey: string;
  try {
    privateKey = readFileSync(vars.GITHUB_APP_PRIVATE_KEY_FILE, 'utf8');
  } catch {
    return {
      ok: false,
      error: [
        INVALID,
        `- GITHUB_APP_PRIVATE_KEY_FILE: no se puede leer ${vars.GITHUB_APP_PRIVATE_KEY_FILE}`,
      ].join('\n'),
    };
  }
  return {
    ok: true,
    config: {
      githubToken: vars.GITHUB_TOKEN,
      githubMaintainer: vars.GITHUB_MAINTAINER,
      githubReviewer: vars.GITHUB_REVIEWER,
      githubApp: {
        clientId: vars.GITHUB_APP_CLIENT_ID,
        privateKey,
        login: vars.GITHUB_APP_LOGIN,
      },
      linearClientId: vars.LINEAR_CLIENT_ID,
      linearClientSecret: vars.LINEAR_CLIENT_SECRET,
      linearMaintainerProfileUrl: vars.LINEAR_MAINTAINER_PROFILE_URL,
      linearInboxIssueId: vars.LINEAR_INBOX_ISSUE_ID,
      pollIntervalMs: vars.POLL_INTERVAL_SECONDS * 1000,
      trackingTimeoutMs: vars.TRACKING_TIMEOUT_MINUTES * 60_000,
      trackingNotRunMarginMs: vars.TRACKING_NOT_RUN_MARGIN_SECONDS * 1000,
      decisionModelBaseUrl: vars.DECISION_MODEL_BASE_URL,
      decisionModel: vars.DECISION_MODEL,
      decisionModelApiKey: vars.DECISION_MODEL_API_KEY,
      decisionModelInputPricePerMTok: vars.DECISION_MODEL_INPUT_PRICE_PER_MTOK,
      triageThreshold: vars.TRIAGE_THRESHOLD,
      triageBudgetUsd: vars.TRIAGE_BUDGET_USD,
      triageRuleChecks: vars.TRIAGE_RULE_CHECKS,
      triageSonarIssuesCheck: vars.TRIAGE_SONAR_ISSUES_CHECK,
      rerunChecks: vars.RERUN_CHECKS,
      sonar: {
        url: vars.SONAR_URL,
        organization: vars.SONAR_ORGANIZATION,
        token: vars.SONAR_TOKEN,
      },
      fix:
        vars.FIXER_URL === undefined
          ? null
          : {
              url: vars.FIXER_URL,
              enabled: vars.FIX_ENABLED,
              budgetUsd: vars.FIX_BUDGET_USD,
              timeoutMs: vars.FIX_TIMEOUT_MINUTES * 60_000,
              maxRounds: vars.FIX_MAX_ROUNDS,
            },
    },
  };
}
