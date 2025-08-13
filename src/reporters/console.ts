import chalk from 'chalk';
import { AnalysisReport } from '../core/types';

export class ConsoleReporter {
    generateReport(report: AnalysisReport): void {
        this.printHeader(report);
        this.printSummary(report);
        this.printIssues(report);
        this.printTokenUsage(report); // 添加token使用统计
        this.printOverallScore(report);
    }

    private printHeader(report: AnalysisReport): void {
        console.log(chalk.blue('\n🚽 Analysis Complete'));
        console.log(chalk.gray(`Analyzed ${report.analyzedFiles}/${report.totalFiles} files`));
        console.log(chalk.gray(`Timestamp: ${new Date(report.timestamp).toLocaleString()}\n`));
    }

    private printSummary(report: AnalysisReport): void {
        const { summary } = report;
        
        console.log(chalk.yellow('📊 Issue Summary:'));
        console.log(`   Critical: ${chalk.red(summary.criticalIssues)}`);
        console.log(`   High:     ${chalk.yellow(summary.highSeverityIssues)}`);
        console.log(`   Medium:   ${chalk.blue(summary.mediumSeverityIssues)}`);
        console.log(`   Low:      ${chalk.green(summary.lowSeverityIssues)}`);
        console.log();
    }

    private printIssues(report: AnalysisReport): void {
        if (report.detectionResults.length === 0) {
            console.log(chalk.green('✅ No issues found!'));
            return;
        }

        for (const result of report.detectionResults) {
            this.printFileResult(result);
        }
    }

    private printFileResult(result: any): void {
        const severityColor = this.getSeverityColor(result.severity);
        const scoreColor = result.score >= 50 ? chalk.red : result.score >= 25 ? chalk.yellow : chalk.green;
        
        console.log(severityColor(`\n📁 ${result.filePath}`));
        console.log(chalk.gray(`   Severity: ${result.severity.toUpperCase()}, Score: ${scoreColor(result.score)}/100`));
        
        if (result.issues.length > 0) {
            console.log(chalk.gray('   Issues:'));
            for (const issue of result.issues) {
                this.printIssue(issue);
            }
        }

        if (result.suggestions.length > 0) {
            console.log(chalk.cyan('   💡 Suggestions:'));
            for (const suggestion of result.suggestions) {
                console.log(chalk.cyan(`     • ${suggestion}`));
            }
        }
    }

    private printIssue(issue: any): void {
        const typeColor = issue.type === 'large-file' ? chalk.red : 
                         issue.type === 'large-function' ? chalk.yellow : 
                         issue.type === 'function-warning' ? chalk.blue : chalk.gray;
        
        let location = '';
        if (issue.functionName) {
            location = ` Function: ${issue.functionName}`;
        }
        if (issue.line) {
            location += ` (line ${issue.line})`;
        }
        
        console.log(`   ${typeColor('●')} ${issue.description}`);
        if (location) {
            console.log(chalk.gray(`     ${location}`));
        }
        
        if (issue.details) {
            const details = Object.entries(issue.details)
                .map(([key, value]) => `${key}: ${value}`)
                .join(', ');
            console.log(chalk.gray(`     ${details}`));
        }
    }

    private printTokenUsage(report: AnalysisReport): void {
        if (!report.tokenUsage || report.tokenUsage.totalCalls === 0) {
            return;
        }

        const { tokenUsage } = report;
        
        console.log(chalk.magenta('\n🤖 AI Token Usage:'));
        console.log(`   Model: ${chalk.cyan(tokenUsage.model)}`);
        console.log(`   API Calls: ${chalk.yellow(tokenUsage.totalCalls)}`);
        console.log(`   Prompt Tokens: ${chalk.blue(tokenUsage.totalPromptTokens.toLocaleString())}`);
        console.log(`   Completion Tokens: ${chalk.green(tokenUsage.totalCompletionTokens.toLocaleString())}`);
        console.log(`   Total Tokens: ${chalk.white(tokenUsage.totalTokens.toLocaleString())}`);
        
        if (tokenUsage.estimatedCost !== undefined && tokenUsage.estimatedCost > 0) {
            console.log(`   Estimated Cost: ${chalk.yellow('$' + tokenUsage.estimatedCost.toFixed(5))}`);
        }
        console.log();
    }

    private printOverallScore(report: AnalysisReport): void {
        const scoreColor = report.overallScore >= 75 ? chalk.red :
                          report.overallScore >= 50 ? chalk.yellow :
                          report.overallScore >= 25 ? chalk.blue : chalk.green;
        
        console.log(chalk.white(`\n🎯 Overall Code Quality Score: ${scoreColor(report.overallScore)}/100`));
        
        let assessment = '';
        if (report.overallScore >= 75) {
            assessment = chalk.red('Needs significant improvement');
        } else if (report.overallScore >= 50) {
            assessment = chalk.yellow('Needs improvement');
        } else if (report.overallScore >= 25) {
            assessment = chalk.blue('Good, with room for improvement');
        } else {
            assessment = chalk.green('Excellent');
        }
        
        console.log(chalk.gray(`Assessment: ${assessment}\n`));
    }

    private getSeverityColor(severity: string): typeof chalk.red {
        switch (severity) {
            case 'critical': return chalk.red;
            case 'high': return chalk.yellow;
            case 'medium': return chalk.blue;
            case 'low': return chalk.green;
            default: return chalk.gray;
        }
    }
}
