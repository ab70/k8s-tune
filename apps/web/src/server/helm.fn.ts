import { createServerFn } from '@tanstack/react-start';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, rm, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';

const execAsync = promisify(exec);

export const renderHelm = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const data = input as { chartYaml: string; valuesYaml: string; templateYaml: string };
    if (typeof data.chartYaml !== 'string' || typeof data.valuesYaml !== 'string' || typeof data.templateYaml !== 'string') {
      throw new Error('Invalid helm input: chartYaml, valuesYaml, and templateYaml must be strings');
    }
    return data;
  })
  .handler(async (ctx) => {
    const { chartYaml, valuesYaml, templateYaml } = ctx.data;
    const workDir = join(tmpdir(), `kubetune-helm-${randomUUID()}`);

    try {
      await mkdir(join(workDir, 'templates'), { recursive: true });
      await writeFile(join(workDir, 'Chart.yaml'), chartYaml);
      await writeFile(join(workDir, 'values.yaml'), valuesYaml);
      await writeFile(join(workDir, 'templates', 'manifest.yaml'), templateYaml);

      const { stdout, stderr } = await execAsync(
        `helm template kubetune-preview ${workDir}`,
        { timeout: 10_000 }
      );

      return { ok: true as const, rendered: stdout, warnings: stderr };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  });
