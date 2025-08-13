import { BaseDetector } from './base';
import { DetectionResult, FileInfo, FunctionInfo, Issue, VibePooConfig } from '../core/types';
import { AIClient } from '../ai/client';

export class OneBigShitDetector extends BaseDetector {
    private aiClient?: AIClient;

    constructor(config: VibePooConfig) {
        super(config);
        
        // 只有当配置了API相关信息时才创建AI客户端
        if (config.apiEndpoint && config.apiKey) {
            try {
                this.aiClient = new AIClient(config); // 直接传递整个config
            } catch (error) {
                console.warn(`Failed to initialize AI client: ${error instanceof Error ? error.message : error}`);
            }
        }
    }

    getName(): string {
        return 'one-big-shit';
    }

    getDescription(): string {
        return 'Detects files or functions that are too large (One Big Shit anti-pattern)';
    }

    async analyze(fileInfo: FileInfo): Promise<DetectionResult> {
        const result: DetectionResult = {
            detectorName: this.getName(),
            filePath: fileInfo.path,
            severity: 'low',
            score: 0,
            issues: [],
            suggestions: []
        };

        // First check file size
        if (fileInfo.lines > this.config.maxFileSize) {
            result.score = this.calculateFileScore(fileInfo.lines);
            result.severity = this.getSeverityFromScore(result.score);

            result.issues.push({
                type: 'large-file',
                description: `File has ${fileInfo.lines} lines, exceeding the recommended maximum of ${this.config.maxFileSize} lines`,
                details: {
                    actualLines: fileInfo.lines,
                    maxLines: this.config.maxFileSize
                }
            });

            result.suggestions.push(
                `Consider breaking this file into smaller, more focused modules`,
                `Current file is ${(fileInfo.lines / this.config.maxFileSize * 100).toFixed(1)}% larger than recommended`
            );

            return result;
        }

        // If file size is OK, check for large functions using AI
        if (this.aiClient) {
            try {
                const functionAnalysis = await this.analyzeFunctionsWithAI(fileInfo);
                
                if (functionAnalysis.largeFunctions.length > 0 || functionAnalysis.warningFunctions.length > 0) {
                    // 计算分数时只考虑真正超过限制的函数
                    result.score = this.calculateFunctionScore(functionAnalysis.largeFunctions);
                    result.severity = this.getSeverityFromScore(result.score);

                    // 处理超过限制的函数
                    for (const func of functionAnalysis.largeFunctions) {
                        result.issues.push({
                            type: 'large-function',
                            description: `Function '${func.name}' has approximately ${func.lines} lines, exceeding the recommended maximum of ${this.config.maxFunctionLines} lines`,
                            functionName: func.name,
                            line: func.startLine,
                            details: {
                                estimatedLines: func.lines,
                                maxLines: this.config.maxFunctionLines
                            }
                        });
                    }

                    // 处理接近限制的函数（警告）
                    for (const func of functionAnalysis.warningFunctions) {
                        result.issues.push({
                            type: 'function-warning',
                            description: `Function '${func.name}' has approximately ${func.lines} lines, approaching the recommended maximum of ${this.config.maxFunctionLines} lines`,
                            functionName: func.name,
                            line: func.startLine,
                            details: {
                                estimatedLines: func.lines,
                                maxLines: this.config.maxFunctionLines
                            }
                        });
                    }

                    result.suggestions.push(
                        ...functionAnalysis.suggestions,
                        `Consider breaking large functions into smaller, more focused functions`,
                        `Target: Keep functions under ${this.config.maxFunctionLines} lines`
                    );
                }
            } catch (error) {
                result.issues.push({
                    type: 'analysis-error',
                    description: `Failed to analyze functions: ${error instanceof Error ? error.message : 'Unknown error'}`
                });
            }
        }

        return result;
    }

    private async analyzeFunctionsWithAI(fileInfo: FileInfo): Promise<{
        largeFunctions: FunctionInfo[];
        warningFunctions: FunctionInfo[];
        suggestions: string[];
    }> {
        if (!this.aiClient) {
            throw new Error('AI client not initialized');
        }

        const prompt = this.buildPrompt();
        const response = await this.aiClient.analyzeCode(prompt, fileInfo.content);

        if (!response.success) {
            throw new Error(response.error || 'AI analysis failed');
        }

        return this.parseFunctionAnalysisResponse(response.content);
    }

    private buildPrompt(): string {
        return `You are a code quality analyzer. Analyze the given code and identify functions that exceed ${this.config.maxFunctionLines} lines.

IMPORTANT RULES:
- Only count actual code lines (exclude empty lines and single-line comments in your count, but include multi-line comments)
- Include method/function declarations, class methods, arrow functions, anonymous functions
- Be precise with function names - use the exact name as it appears in code
- largeFunctions: functions that EXCEED ${this.config.maxFunctionLines} lines
- warningFunctions: functions that are close to the limit (within 10 lines of ${this.config.maxFunctionLines} but still under)

OUTPUT FORMAT (respond in JSON):
{
  "largeFunctions": [
    {
      "name": "exact_function_name",
      "estimatedLines": 250,
      "startLine": 15,
      "reason": "why this function is too long"
    }
  ],
  "warningFunctions": [
    {
      "name": "function_name_near_limit", 
      "estimatedLines": 195,
      "startLine": 45
    }
  ],
  "suggestions": [
    "Extract user validation logic into a separate function",
    "Break down the data processing pipeline into smaller functions"
  ]
}

If no functions exceed the limit, return empty arrays but still provide general suggestions for code organization.`;
    }

    private parseFunctionAnalysisResponse(content: string): {
        largeFunctions: FunctionInfo[];
        warningFunctions: FunctionInfo[];
        suggestions: string[];
    } {
        try {
            // Try to extract JSON from the response
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in AI response');
            }

            const data = JSON.parse(jsonMatch[0]);

            const largeFunctions: FunctionInfo[] = [];
            const warningFunctions: FunctionInfo[] = [];

            // 处理真正超过限制的函数
            if (data.largeFunctions && Array.isArray(data.largeFunctions)) {
                for (const func of data.largeFunctions) {
                    largeFunctions.push({
                        name: func.name || 'unknown',
                        startLine: func.startLine || 1,
                        endLine: (func.startLine || 1) + (func.estimatedLines || 0),
                        lines: func.estimatedLines || 0
                    });
                }
            }

            // 处理接近限制的函数（警告）
            if (data.warningFunctions && Array.isArray(data.warningFunctions)) {
                for (const func of data.warningFunctions) {
                    warningFunctions.push({
                        name: func.name || 'unknown',
                        startLine: func.startLine || 1,
                        endLine: (func.startLine || 1) + (func.estimatedLines || 0),
                        lines: func.estimatedLines || 0
                    });
                }
            }

            const suggestions = Array.isArray(data.suggestions) ? data.suggestions : [];

            return { largeFunctions, warningFunctions, suggestions };
        } catch (error) {
            throw new Error(`Failed to parse AI response: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private calculateFileScore(lines: number): number {
        // Score calculation: exponential growth after threshold
        const ratio = lines / this.config.maxFileSize;
        if (ratio <= 1) return 0;

        // Score grows exponentially: 1.2x = 20%, 1.5x = 45%, 2x = 75%, 3x = 90%
        return Math.min(90, Math.round(50 * Math.log(ratio) + 25));
    }

    private calculateFunctionScore(functions: FunctionInfo[]): number {
        if (functions.length === 0) return 0;

        // Calculate score based on worst function and number of violations
        const maxLines = Math.max(...functions.map(f => f.lines));
        const baseScore = this.calculateFileScore(maxLines); // Reuse file scoring logic

        // Penalty for multiple large functions
        const multipleFunctionPenalty = Math.min(20, (functions.length - 1) * 5);

        return Math.min(85, baseScore + multipleFunctionPenalty);
    }

    private getSeverityFromScore(score: number): 'low' | 'medium' | 'high' | 'critical' {
        if (score >= 75) return 'critical';
        if (score >= 50) return 'high';
        if (score >= 25) return 'medium';
        return 'low';
    }
}
