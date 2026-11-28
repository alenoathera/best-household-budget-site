// Submission packager for The Household Ledger (Node 22 stdlib)
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });

// Copy static web application files
const targetAppDir = join(outputDir, 'app');
cpSync(join(rootDir, 'app'), targetAppDir, { recursive: true });

// Copy screenshots directory
const targetScreenshotsDir = join(outputDir, 'screenshots');
mkdirSync(targetScreenshotsDir, { recursive: true });
const sourceScreenshotsDir = join(rootDir, 'screenshots');
if (existsSync(sourceScreenshotsDir)) {
  cpSync(sourceScreenshotsDir, targetScreenshotsDir, { recursive: true });
}

// Build deterministic dossier matching makefun competition requirements
const dossierContent = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});

writeFileSync(join(outputDir, 'dossier.json'), dossierContent);
