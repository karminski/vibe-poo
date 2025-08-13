// Core types for the vibe-poo analyzer

export interface VibePooConfig {
    apiEndpoint?: string;
    apiKey?: string;
    apiModel?: string;
    maxFileSize: number;
    maxFunctionLines: number;
    enabledDetectors: string[];
    outputFormat: 'console' | 'json' | 'html';
    verbose: boolean;
}

export interface TokenUsage {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
}

export interface TokenStatistics {
    totalCalls: number;
    totalPromptTokens: number;
    totalCompletionTokens: number;
    totalTokens: number;
    model: string;
    estimatedCost?: number; // 可选的成本估算
}

export interface DetectionResult {
    detectorName: string;
    filePath: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    score: number; // 0-100, where 100 is worst
    issues: Issue[];
    suggestions: string[];
}

export interface Issue {
    type: string;
    description: string;
    line?: number;
    column?: number;
    functionName?: string;
    details?: Record<string, any>;
}

export interface AnalysisReport {
    totalFiles: number;
    analyzedFiles: number;
    overallScore: number; // 0-100, where 100 is worst
    detectionResults: DetectionResult[];
    summary: {
        criticalIssues: number;
        highSeverityIssues: number;
        mediumSeverityIssues: number;
        lowSeverityIssues: number;
    };
    timestamp: string;
    tokenUsage?: TokenStatistics; // 添加token使用统计
}

export interface FileInfo {
    path: string;
    lines: number;
    content: string;
    language: string;
}

export interface FunctionInfo {
    name: string;
    startLine: number;
    endLine: number;
    lines: number;
}
