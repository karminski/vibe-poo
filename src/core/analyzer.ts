import { VibePooConfig, AnalysisReport, DetectionResult } from './types';
import { FileUtils } from '../utils/file-utils';
import { OneBigShitDetector } from '../detectors/one-big-shit';
import { BaseDetector } from '../detectors/base';
import { TokenTracker } from './token-tracker';
import { ManySplashingShitDetector } from '../detectors/many-splashing-shit';
import { CloneShitDetector } from '../detectors/clone-shit';

export class CodeAnalyzer {
    private config: VibePooConfig;
    private detectors: Map<string, BaseDetector>;
    private tokenTracker: TokenTracker;

    constructor(config: VibePooConfig) {
        this.config = config;
        this.detectors = new Map();
        this.tokenTracker = TokenTracker.getInstance();
        this.initializeDetectors();
    }

    private initializeDetectors(): void {
        if (this.config.enabledDetectors.includes('one-big-shit')) {
            this.detectors.set('one-big-shit', new OneBigShitDetector(this.config));
        }
        
        if (this.config.enabledDetectors.includes('many-splashing-shit')) {
            this.detectors.set('many-splashing-shit', new ManySplashingShitDetector(this.config));
        }
        
        if (this.config.enabledDetectors.includes('clone-shit')) {
            this.detectors.set('clone-shit', new CloneShitDetector(this.config));
        }
    }

    async analyzeFile(filePath: string): Promise<AnalysisReport> {
        const startTime = Date.now();
        
        // Reset token statistics
        this.tokenTracker.reset();
        
        console.log(`Analyzing single file: ${filePath}`);

        const detectionResults: DetectionResult[] = [];
        let analyzedFiles = 0;

        try {
            const fileInfo = await FileUtils.readFileInfo(filePath);

            if (this.config.verbose) {
                console.log(`File: ${filePath} (${fileInfo.lines} lines, ${fileInfo.language})`);
            }

            for (const detector of this.detectors.values()) {
                const result = await detector.analyze(fileInfo);
                if (result.issues.length > 0 || result.score > 0) {
                    detectionResults.push(result);
                }
            }

            analyzedFiles = 1;
        } catch (error) {
            console.error(`Error analyzing ${filePath}:`, error);
        }

        const report = this.generateReport(1, analyzedFiles, detectionResults, startTime);
        return report;
    }

    async analyzeDirectory(directoryPath: string): Promise<AnalysisReport> {
        const startTime = Date.now();
        
        // Reset token statistics
        this.tokenTracker.reset();
        
        const files = await FileUtils.findCodeFiles(directoryPath);

        console.log(`Found ${files.length} code files to analyze...`);

        const detectionResults: DetectionResult[] = [];
        let analyzedFiles = 0;

        for (const filePath of files) {
            try {
                const fileInfo = await FileUtils.readFileInfo(filePath);

                if (this.config.verbose) {
                    console.log(`Analyzing: ${filePath} (${fileInfo.lines} lines)`);
                }

                for (const detector of this.detectors.values()) {
                    const result = await detector.analyze(fileInfo);
                    if (result.issues.length > 0 || result.score > 0) {
                        detectionResults.push(result);
                    }
                }

                analyzedFiles++;
            } catch (error) {
                console.error(`Error analyzing ${filePath}:`, error);
            }
        }

        const report = this.generateReport(files.length, analyzedFiles, detectionResults, startTime);
        return report;
    }

    private generateReport(
        totalFiles: number,
        analyzedFiles: number,
        detectionResults: DetectionResult[],
        startTime: number
    ): AnalysisReport {
        const summary = {
            criticalIssues: detectionResults.filter(r => r.severity === 'critical').length,
            highSeverityIssues: detectionResults.filter(r => r.severity === 'high').length,
            mediumSeverityIssues: detectionResults.filter(r => r.severity === 'medium').length,
            lowSeverityIssues: detectionResults.filter(r => r.severity === 'low').length,
        };

        // Calculate overall score (weighted average)
        let totalScore = 0;
        let totalWeight = 0;

        for (const result of detectionResults) {
            const weight = this.getSeverityWeight(result.severity);
            totalScore += result.score * weight;
            totalWeight += weight;
        }

        const overallScore = totalWeight > 0 ? Math.round(totalScore / totalWeight) : 0;

        return {
            totalFiles,
            analyzedFiles,
            overallScore,
            detectionResults,
            summary,
            timestamp: new Date().toISOString(),
            tokenUsage: this.tokenTracker.getStatistics()
        };
    }

    private getSeverityWeight(severity: string): number {
        switch (severity) {
            case 'critical': return 4;
            case 'high': return 3;
            case 'medium': return 2;
            case 'low': return 1;
            default: return 1;
        }
    }
}
