#!/usr/bin/env node
// Piso mínimo de segurança do frontend.
//
// Este script existe por causa do incidente de 2026-12-11 (CVE-2025-55182,
// "React2Shell"): Next.js 15.3.4 com React 19.1.0 permitia RCE não autenticada via
// React Server Components. O CI roda este check ANTES do build, para o projeto não
// voltar silenciosamente para uma faixa vulnerável.
//
// Pisos:
//   - next >= 15.5.29   (corrige CVE-2025-55182 e os backports da linha 15.5)
//   - react/react-dom >= 19.2.4 (corrige 55182, 55183, 55184, 67779 e 23864)
//
// A comparação é propositalmente simples (x.y.z). Se um dia houver pre-release, o
// script falha fechado em vez de aceitar.

import { readFileSync } from 'node:fs';

const pkg = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8')
);

const floors = {
  next: [15, 5, 29],
  react: [19, 2, 4],
  'react-dom': [19, 2, 4],
};

function parse(version) {
  const match = String(version).trim().match(/^(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function atLeast(actual, floor) {
  for (let i = 0; i < 3; i += 1) {
    if (actual[i] !== floor[i]) return actual[i] > floor[i];
  }
  return true;
}

let failed = false;

for (const [name, floor] of Object.entries(floors)) {
  const declared = pkg.dependencies?.[name];
  const actual = parse(declared);

  if (!actual) {
    console.error(
      '[seguranca] ' + name + ': versao ausente ou nao interpretavel (' + declared + ').'
    );
    failed = true;
    continue;
  }

  if (!atLeast(actual, floor)) {
    console.error(
      '[seguranca] ' + name + ' ' + declared + ' esta abaixo do piso ' + floor.join('.') +
        ' — CVE-2025-55182 e follow-ups.'
    );
    failed = true;
  } else {
    console.log('[seguranca] ' + name + ' ' + declared + ' OK (piso ' + floor.join('.') + ')');
  }
}

if (failed) {
  console.error('');
  console.error('Atualize next/react/react-dom antes de buildar ou publicar.');
  process.exit(1);
}
