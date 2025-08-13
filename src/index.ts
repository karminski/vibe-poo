#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import * as fs from 'fs';
import * as path from 'path';
import { CodeAnalyzer } from './core/analyzer';
import { ConfigManager } from './core/config';
import { ConsoleReporter } from './reporters/console';

const program = new Command();

function displayAsciiArt() {
    const art = `
██╗   ██╗██╗██████╗ ███████╗      ██████╗  ██████╗  ██████╗ 
██║   ██║██║██╔══██╗██╔════╝      ██╔══██╗██╔═══██╗██╔═══██╗
██║   ██║██║██████╔╝█████╗  █████╗██████╔╝██║   ██║██║   ██║
╚██╗ ██╔╝██║██╔══██╗██╔══╝  ╚════╝██╔═══╝ ██║   ██║██║   ██║
 ╚████╔╝ ██║██████╔╝███████╗      ██║     ╚██████╔╝╚██████╔╝
  ╚═══╝  ╚═╝╚═════╝ ╚══════╝      ╚═╝      ╚═════╝  ╚═════╝ 
    
    🚽 AI-Powered Code Quality Analyzer 🚽
    ════════════════════════════════════════
    `;
    
    console.log(chalk.cyan(art));
}

async function validatePath(inputPath: string): Promise<{ isValid: boolean; isFile: boolean; isDirectory: boolean }> {
    try {
        const stats = await fs.promises.stat(inputPath);
        return {
            isValid: true,
            isFile: stats.isFile(),
            isDirectory: stats.isDirectory()
        };
    } catch (error) {
        return {
            isValid: false,
            isFile: false,
            isDirectory: false
        };
    }
}

program
    .name('vibe-poo')
    .description('AI-powered code quality checker for Vibe Coding generated code')
    .version('1.0.0');

program
    .argument('<path>', 'File or directory to analyze')
    .option('-v, --verbose', 'Enable verbose output')
    .option('-f, --format <type>', 'Output format (console, json)', 'console')
    .option('--max-file-lines <number>', 'Maximum lines per file', '800')
    .option('--max-function-lines <number>', 'Maximum lines per function', '200')
    .action(async (inputPath: string, options) => {
        try {
            // Validate input path
            const pathInfo = await validatePath(inputPath);
            if (!pathInfo.isValid) {
                console.error(chalk.red(`Error: Path "${inputPath}" does not exist.`));
                process.exit(1);
            }

            if (!pathInfo.isFile && !pathInfo.isDirectory) {
                console.error(chalk.red(`Error: Path "${inputPath}" is neither a file nor a directory.`));
                process.exit(1);
            }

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

            // Display ASCII art banner
            displayAsciiArt();
            
            // Display appropriate analysis message
            if (pathInfo.isFile) {
                console.log(chalk.yellow(`📄 Analyzing file: ${path.basename(inputPath)}`));
                console.log(chalk.gray(`   Full path: ${path.resolve(inputPath)}`));
            } else {
                console.log(chalk.yellow(`📁 Analyzing directory: ${inputPath}`));
            }
            console.log(chalk.gray('   Detecting code quality issues...'));
            console.log();

            const analyzer = new CodeAnalyzer(configManager.getConfig());
            
            // Call appropriate analysis method based on input type
            const report = pathInfo.isFile 
                ? await analyzer.analyzeFile(inputPath)
                : await analyzer.analyzeDirectory(inputPath);

            const reporter = new ConsoleReporter();
            reporter.generateReport(report);

        } catch (error) {
            console.error(chalk.red('Error:'), error instanceof Error ? error.message : error);
            process.exit(1);
        }
    });

program.parse();
