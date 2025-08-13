#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { CodeAnalyzer } from './core/analyzer';
import { ConfigManager } from './core/config';
import { ConsoleReporter } from './reporters/console';

const program = new Command();

program
    .name('vibe-poo')
    .description('AI-powered code quality checker for Vibe Coding generated code')
    .version('1.0.0');

program
    .argument('<directory>', 'Directory to analyze')
    .option('-v, --verbose', 'Enable verbose output')
    .option('-f, --format <type>', 'Output format (console, json)', 'console')
    .option('--max-file-lines <number>', 'Maximum lines per file', '800')
    .option('--max-function-lines <number>', 'Maximum lines per function', '200')
    .action(async (directory: string, options) => {
        try {
            const configManager = new ConfigManager();

            // Update config with CLI options
            configManager.updateConfig({
                verbose: options.verbose || false,
                outputFormat: options.format || 'console',
                maxFileSize: parseInt(options.maxFileLines) || 800,
                maxFunctionLines: parseInt(options.maxFunctionLines) || 200,
            });

            // Validate configuration
            const validation = configManager.validateConfig();
            if (!validation.valid) {
                console.error(chalk.red('Configuration errors:'));
                validation.errors.forEach((error: string) => console.error(chalk.red(`  - ${error}`)));
                process.exit(1);
            }

            console.log(chalk.blue('🚽 Vibe-Poo Code Quality Analyzer'));
            console.log(chalk.gray(`Analyzing directory: ${directory}`));
            console.log();

            const analyzer = new CodeAnalyzer(configManager.getConfig());
            const report = await analyzer.analyzeDirectory(directory);

            const reporter = new ConsoleReporter();
            reporter.generateReport(report);

        } catch (error) {
            console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
            process.exit(1);
        }
    });

program.parse();
