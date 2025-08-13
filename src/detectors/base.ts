import { DetectionResult, FileInfo, VibePooConfig } from '../core/types';

export abstract class BaseDetector {
    protected config: VibePooConfig;

    constructor(config: VibePooConfig) {
        this.config = config;
    }

    abstract getName(): string;
    abstract getDescription(): string;
    abstract analyze(fileInfo: FileInfo): Promise<DetectionResult>;

    protected createResult(
        filePath: string,
        score: number,
        severity: 'low' | 'medium' | 'high' | 'critical'
    ): DetectionResult {
        return {
            detectorName: this.getName(),
            filePath,
            score,
            severity,
            issues: [],
            suggestions: []
        };
    }
}
