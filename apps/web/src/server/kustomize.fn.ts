import { createServerFn } from '@tanstack/react-start';
import { exec } from 'child_process';
import { promisify } from 'util';
import { writeFile, rm, mkdir } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';
import { randomUUID } from 'crypto';

const execAsync = promisify(exec);

export const renderKustomize = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => {
    const data = input as { kustomizationYaml: string; baseFiles: { name: string; content: string }[] };
    if (typeof data.kustomizationYaml !== 'string') {
      throw new Error('Invalid kustomize input: kustomizationYaml must be a string');
    }
    return data;
  })
  .handler(async (ctx) => {
    const { kustomizationYaml, baseFiles } = ctx.data;
    const workDir = join(tmpdir(), `kubetune-kustomize-${randomUUID()}`);

    try {
      await mkdir(workDir, { recursive: true });
      await writeFile(join(workDir, 'kustomization.yaml'), kustomizationYaml);
      for (const file of baseFiles) {
        await writeFile(join(workDir, file.name), file.content);
      }

      const { stdout } = await execAsync(
        `kubectl kustomize ${workDir}`,
        { timeout: 10_000 }
      );

      return { ok: true as const, rendered: stdout };
    } catch (err) {
      return { ok: false as const, error: (err as Error).message };
    } finally {
      await rm(workDir, { recursive: true, force: true });
    }
  });
