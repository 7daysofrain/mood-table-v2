import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { loadConfig } from './config.ts';

/** La clave privada de la App, en un fichero como el secreto que monta el compose. */
const keyFile = join(mkdtempSync(join(tmpdir(), 'pb-config-')), 'app-private-key.pem');
writeFileSync(keyFile, '-----BEGIN RSA PRIVATE KEY-----\nclave\n-----END RSA PRIVATE KEY-----\n');

const env = {
  GITHUB_TOKEN: 'github_pat_x',
  GITHUB_MAINTAINER: '7daysofrain',
  LINEAR_CLIENT_ID: 'client-id',
  LINEAR_CLIENT_SECRET: 'client-secret',
  LINEAR_MAINTAINER_PROFILE_URL: 'https://linear.app/7daysofrain/profiles/joseba',
  LINEAR_INBOX_ISSUE_ID: 'f2b9c3d4-0000-4000-8000-000000000086',
  DECISION_MODEL_API_KEY: 'ollama-key',
  GITHUB_APP_CLIENT_ID: 'Iv23liPrBabysitter',
  GITHUB_APP_PRIVATE_KEY_FILE: keyFile,
};

describe('la configuración del entorno', () => {
  it('con todas las variables, da la configuración y los valores por defecto', () => {
    expect(loadConfig(env)).toEqual({
      ok: true,
      config: {
        githubToken: 'github_pat_x',
        githubMaintainer: '7daysofrain',
        githubReviewer: 'chatgpt-codex-connector[bot]',
        githubApp: {
          clientId: 'Iv23liPrBabysitter',
          privateKey: '-----BEGIN RSA PRIVATE KEY-----\nclave\n-----END RSA PRIVATE KEY-----\n',
          login: 'mood-table-pr-babysitter[bot]',
        },
        linearClientId: 'client-id',
        linearClientSecret: 'client-secret',
        linearMaintainerProfileUrl: 'https://linear.app/7daysofrain/profiles/joseba',
        linearInboxIssueId: 'f2b9c3d4-0000-4000-8000-000000000086',
        pollIntervalMs: 60_000,
        trackingTimeoutMs: 30 * 60_000,
        trackingNotRunMarginMs: 120_000,
        decisionModelBaseUrl: 'https://ollama.com',
        decisionModel: 'clef:27b',
        decisionModelApiKey: 'ollama-key',
        decisionModelInputPricePerMTok: 0.24,
        triageThreshold: 0.8,
        triageBudgetUsd: 0.05,
        triageRuleChecks: ['lint', 'typecheck', 'SonarCloud Code Analysis'],
        triageSonarIssuesCheck: 'sonar-issues',
        rerunChecks: ['test', 'e2e'],
        sonar: { url: 'https://sonarcloud.io', organization: '7daysofrain', token: null },
        fix: null,
      },
    });
  });

  it('lee SonarCloud: el token del babysitter, la organización y la URL (change pr-sonar-issue-context)', () => {
    expect(
      loadConfig({
        ...env,
        SONAR_TOKEN: ' sonar-token ',
        SONAR_ORGANIZATION: 'otra',
        SONAR_URL: 'https://sonar.example.com',
      }),
    ).toMatchObject({
      config: {
        sonar: { url: 'https://sonar.example.com', organization: 'otra', token: 'sonar-token' },
      },
    });
  });

  it('SONAR_TOKEN vacío es como no tenerlo: las incidencias van sin descripción', () => {
    expect(loadConfig({ ...env, SONAR_TOKEN: '' })).toMatchObject({
      config: { sonar: { token: null } },
    });
  });

  it('SONAR_URL tiene que ser una URL', () => {
    const result = loadConfig({ ...env, SONAR_URL: 'sonarcloud' });

    expect(!result.ok && result.error.split('\n').slice(1)).toEqual(['- SONAR_URL: no es una URL']);
  });

  it('lee el nombre de la comprobación que lista las incidencias nuevas de SonarQube, sin espacios alrededor', () => {
    expect(loadConfig({ ...env, TRIAGE_SONAR_ISSUES_CHECK: ' sonar-nuevas ' })).toMatchObject({
      config: { triageSonarIssuesCheck: 'sonar-nuevas' },
    });
  });

  it('lee las comprobaciones relanzables; sin ningún nombre no relanza ninguna (change pr-check-rerun)', () => {
    expect(loadConfig({ ...env, RERUN_CHECKS: ' test , build ' })).toMatchObject({
      config: { rerunChecks: ['test', 'build'] },
    });
    expect(loadConfig({ ...env, RERUN_CHECKS: ',' })).toMatchObject({
      config: { rerunChecks: [] },
    });
    expect(loadConfig({ ...env, RERUN_CHECKS: '' })).toMatchObject({
      config: { rerunChecks: ['test', 'e2e'] },
    });
  });

  it('lee las comprobaciones que decide la regla, separadas por comas y sin los espacios de alrededor', () => {
    const result = loadConfig({ ...env, TRIAGE_RULE_CHECKS: ' lint , SonarCloud Code Analysis,build ' });

    expect(result).toMatchObject({
      config: { triageRuleChecks: ['lint', 'SonarCloud Code Analysis', 'build'] },
    });
  });

  it('una lista sin ningún nombre apaga la regla; la variable vacía es la lista por defecto', () => {
    expect(loadConfig({ ...env, TRIAGE_RULE_CHECKS: ',' })).toMatchObject({
      config: { triageRuleChecks: [] },
    });
    expect(loadConfig({ ...env, TRIAGE_RULE_CHECKS: '' })).toMatchObject({
      config: { triageRuleChecks: ['lint', 'typecheck', 'SonarCloud Code Analysis'] },
    });
  });

  it('lee la cuenta del revisor', () => {
    const result = loadConfig({ ...env, GITHUB_REVIEWER: 'otro-revisor[bot]' });
    expect(result.ok && result.config.githubReviewer).toBe('otro-revisor[bot]');
  });

  it('con FIXER_URL, arregla: por defecto encendido, con 2 $ de tope, una hora de espera y 3 vueltas (change pr-fixer)', () => {
    const result = loadConfig({ ...env, FIXER_URL: 'http://fixer:8080' });

    expect(result.ok && result.config.fix).toEqual({
      url: 'http://fixer:8080',
      enabled: true,
      budgetUsd: 2,
      timeoutMs: 60 * 60_000,
      maxRounds: 3,
    });
  });

  it('lee si se arregla, el tope, la espera y las vueltas del arreglo', () => {
    const result = loadConfig({
      ...env,
      FIXER_URL: 'http://fixer:8080',
      FIX_ENABLED: 'false',
      FIX_BUDGET_USD: '0.5',
      FIX_TIMEOUT_MINUTES: '30',
      FIX_MAX_ROUNDS: '1',
    });

    expect(result.ok && result.config.fix).toMatchObject({
      enabled: false,
      budgetUsd: 0.5,
      timeoutMs: 30 * 60_000,
      maxRounds: 1,
    });
  });

  it('FIX_ENABLED solo vale true o false', () => {
    const result = loadConfig({ ...env, FIX_ENABLED: 'no' });

    expect(result.ok).toBe(false);
    expect(result.ok ? '' : result.error).toContain('- FIX_ENABLED: tiene que ser true o false');
  });

  it('lee el tiempo de espera en minutos', () => {
    const result = loadConfig({ ...env, TRACKING_TIMEOUT_MINUTES: '5' });
    expect(result.ok && result.config.trackingTimeoutMs).toBe(5 * 60_000);
  });

  it('lee el margen de las comprobaciones que no van a ejecutarse en segundos (change pr-checks-not-run)', () => {
    const result = loadConfig({ ...env, TRACKING_NOT_RUN_MARGIN_SECONDS: '60' });
    expect(result.ok && result.config.trackingNotRunMarginMs).toBe(60_000);
  });

  it('lee la cadencia en segundos', () => {
    const result = loadConfig({ ...env, POLL_INTERVAL_SECONDS: '30' });
    expect(result.ok && result.config.pollIntervalMs).toBe(30_000);
  });

  it('lee el modelo de decisión, su precio, el umbral y el tope del triaje', () => {
    const result = loadConfig({
      ...env,
      DECISION_MODEL_BASE_URL: 'http://localhost:11434',
      DECISION_MODEL: 'clef',
      DECISION_MODEL_INPUT_PRICE_PER_MTOK: '0',
      TRIAGE_THRESHOLD: '0.9',
      TRIAGE_BUDGET_USD: '0.1',
    });

    expect(result.ok && result.config).toMatchObject({
      decisionModelBaseUrl: 'http://localhost:11434',
      decisionModel: 'clef',
      decisionModelInputPricePerMTok: 0,
      triageThreshold: 0.9,
      triageBudgetUsd: 0.1,
    });
  });

  it('sin la clave del modelo de decisión, no arranca', () => {
    const withoutKey = Object.fromEntries(
      Object.entries(env).filter(([name]) => name !== 'DECISION_MODEL_API_KEY'),
    );

    expect(loadConfig(withoutKey)).toEqual({
      ok: false,
      error: [
        'La configuración del PR Babysitter no vale (mira .env.example):',
        '- DECISION_MODEL_API_KEY: falta',
      ].join('\n'),
    });
  });

  it('un umbral que no pasa de 0,5 o pasa de 1 no vale', () => {
    const low = loadConfig({ ...env, TRIAGE_THRESHOLD: '0.5' });
    const high = loadConfig({ ...env, TRIAGE_THRESHOLD: '1.2' });

    expect(!low.ok && low.error.split('\n').slice(1)).toEqual([
      '- TRIAGE_THRESHOLD: tiene que ser mayor que 0,5',
    ]);
    expect(!high.ok && high.error.split('\n').slice(1)).toEqual([
      '- TRIAGE_THRESHOLD: no puede pasar de 1',
    ]);
  });

  it('con las variables vacías, dice cuáles faltan', () => {
    const empty = Object.fromEntries(Object.keys(env).map((name) => [name, '']));
    const result = loadConfig({ ...empty, POLL_INTERVAL_SECONDS: '' });

    expect(result).toEqual({
      ok: false,
      error: [
        'La configuración del PR Babysitter no vale (mira .env.example):',
        '- GITHUB_TOKEN: falta',
        '- GITHUB_MAINTAINER: falta',
        '- LINEAR_CLIENT_ID: falta',
        '- LINEAR_CLIENT_SECRET: falta',
        '- LINEAR_MAINTAINER_PROFILE_URL: falta',
        '- LINEAR_INBOX_ISSUE_ID: falta',
        '- DECISION_MODEL_API_KEY: falta',
        '- GITHUB_APP_CLIENT_ID: falta',
        '- GITHUB_APP_PRIVATE_KEY_FILE: falta',
      ].join('\n'),
    });
  });

  it('dice qué variable no vale y por qué', () => {
    const result = loadConfig({
      ...env,
      LINEAR_MAINTAINER_PROFILE_URL: 'joseba',
      POLL_INTERVAL_SECONDS: 'cada minuto',
    });

    expect(result.ok).toBe(false);
    expect(!result.ok && result.error.split('\n').slice(1)).toEqual([
      '- LINEAR_MAINTAINER_PROFILE_URL: no es una URL',
      '- POLL_INTERVAL_SECONDS: no es un número',
    ]);
  });
});

describe('la GitHub App del PR Babysitter (change pr-app-identity, decisión 4)', () => {
  const without = (name: string) => Object.fromEntries(Object.entries(env).filter(([key]) => key !== name));

  it.each(['GITHUB_APP_CLIENT_ID', 'GITHUB_APP_PRIVATE_KEY_FILE'])('sin %s, no arranca y dice que falta', (name) => {
    const result = loadConfig(without(name));

    expect(!result.ok && result.error.split('\n').slice(1)).toEqual([`- ${name}: falta`]);
  });

  it('con un fichero de clave que no se puede leer, no arranca y dice cuál', () => {
    const missing = join(tmpdir(), 'no-existe', 'app-private-key.pem');

    const result = loadConfig({ ...env, GITHUB_APP_PRIVATE_KEY_FILE: missing });

    expect(!result.ok && result.error.split('\n').slice(1)).toEqual([
      `- GITHUB_APP_PRIVATE_KEY_FILE: no se puede leer ${missing}`,
    ]);
  });

  it('el login de la App vale por defecto el del bot, también sin fixer', () => {
    const result = loadConfig(env);

    expect(result.ok && result.config.fix).toBeNull();
    expect(result.ok && result.config.githubApp.login).toBe('mood-table-pr-babysitter[bot]');
  });

  it('lee el login de la App de GITHUB_APP_LOGIN, y ya no de FIX_APP_LOGIN', () => {
    const renamed = loadConfig({ ...env, GITHUB_APP_LOGIN: 'otra-app[bot]' });
    const old = loadConfig({ ...env, FIXER_URL: 'http://fixer:8080', FIX_APP_LOGIN: 'vieja-app[bot]' });

    expect(renamed.ok && renamed.config.githubApp.login).toBe('otra-app[bot]');
    expect(old.ok && old.config.githubApp.login).toBe('mood-table-pr-babysitter[bot]');
    expect(old.ok && old.config.fix).not.toHaveProperty('appLogin');
  });
});
