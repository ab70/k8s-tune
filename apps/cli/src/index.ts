import { Command } from 'commander';
import chalk from 'chalk';
import { glob } from 'glob';
import { readFile } from 'fs/promises';
import { parseManifests, buildDependencyGraph, validateResources } from '@kubetune/core';

const program = new Command()
  .name('kubetune')
  .description('KubeTune — Kubernetes manifest validation and FinOps analysis')
  .version('0.1.0');

program
  .command('validate <pattern>')
  .description('Validate manifests matching a glob pattern')
  .option('--fail-on <level>', 'Fail on: error | warning', 'error')
  .option('--output <format>',  'Output format: text | json | github', 'text')
  .action(async (pattern: string, opts) => {
    const files = await glob(pattern);
    if (files.length === 0) {
      console.error(chalk.red(`No files matched: ${pattern}`));
      process.exit(1);
    }

    console.log(chalk.blue(`\n⎈ KubeTune — validating ${files.length} file(s)\n`));

    let totalErrors = 0;
    let totalWarnings = 0;
    const jsonOutput: object[] = [];

    for (const file of files) {
      const content = await readFile(file, 'utf-8');
      const { resources, parseErrors } = parseManifests(content);

      if (parseErrors.length > 0) {
        parseErrors.forEach(e => {
          if (opts.output === 'github')
            console.log(`::error file=${file},line=${e.line}::Parse error: ${e.message}`);
          else
            console.error(chalk.red(`✗ ${file}:${e.line} — ${e.message}`));
        });
        totalErrors++;
        continue;
      }

      const result = validateResources(resources);
      const errors   = result.diagnostics.filter(d => d.severity === 'error');
      const warnings = result.diagnostics.filter(d => d.severity === 'warning');

      totalErrors   += errors.length;
      totalWarnings += warnings.length;

      if (opts.output === 'text') {
        const icon = errors.length > 0 ? chalk.red('✗') : chalk.green('✓');
        console.log(`${icon} ${chalk.bold(file)} — score ${result.score}/100`);
        errors.forEach(d => {
          console.log(chalk.red(`    [${d.ruleId}] ${d.resourceKind}/${d.resourceName}: ${d.message}`));
          if (d.suggestion) console.log(chalk.gray(`    💡 ${d.suggestion}`));
        });
        warnings.forEach(d => {
          console.log(chalk.yellow(`    [${d.ruleId}] ${d.resourceKind}/${d.resourceName}: ${d.message}`));
        });
      }

      if (opts.output === 'github') {
        errors.forEach(d =>
          console.log(`::error file=${file}::${d.ruleId} ${d.resourceKind}/${d.resourceName}: ${d.message}`)
        );
        warnings.forEach(d =>
          console.log(`::warning file=${file}::${d.ruleId} ${d.resourceKind}/${d.resourceName}: ${d.message}`)
        );
      }

      jsonOutput.push({ file, score: result.score, errors: errors.length, warnings: warnings.length, diagnostics: result.diagnostics });
    }

    if (opts.output === 'json') {
      console.log(JSON.stringify(jsonOutput, null, 2));
    }

    if (opts.output === 'text') {
      console.log('\n' + '─'.repeat(50));
      console.log(`${chalk.red(totalErrors + ' errors')}  ${chalk.yellow(totalWarnings + ' warnings')}`);
    }

    const shouldFail =
      totalErrors > 0 ||
      (opts.failOn === 'warning' && totalWarnings > 0);

    process.exit(shouldFail ? 1 : 0);
  });

program.parse();
