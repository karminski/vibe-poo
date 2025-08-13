import { BaseDetector } from './base';
import { DetectionResult, FileInfo, Issue, VibePooConfig } from '../core/types';
import { AIClient } from '../ai/client';

interface UnusedCodeItem {
    name: string;
    type: 'function' | 'variable' | 'class' | 'interface' | 'type';
    declarationLine: number;
    endLine?: number;
    reason: string;
    confidence: 'high' | 'medium' | 'low';
}

interface DuplicateCodeItem {
    name: string;
    type: 'function' | 'class';
    declarationLine: number;
    duplicateOf: string;
    duplicateAtLine: number;
    similarityReason: string;
    confidence: 'high' | 'medium' | 'low';
}

interface CloneAnalysisResult {
    unusedItems: UnusedCodeItem[];
    duplicatedItems: DuplicateCodeItem[];
    suggestions: string[];
    totalUnusedCount: number;
    totalDuplicateCount: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
}

export class CloneShitDetector extends BaseDetector {
    private aiClient?: AIClient;

    constructor(config: VibePooConfig) {
        super(config);
        
        // 只有当配置了API相关信息时才创建AI客户端
        if (config.apiEndpoint && config.apiKey) {
            try {
                this.aiClient = new AIClient(config);
            } catch (error) {
                console.warn(`Failed to initialize AI client: ${error instanceof Error ? error.message : error}`);
            }
        }
    }

    getName(): string {
        return 'clone-shit';
    }

    getDescription(): string {
        return 'Detects unused functions/variables and duplicate code that may be legacy remnants (Clone Shit anti-pattern)';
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

        // 简单的静态分析：检查明显的未使用代码
        const staticAnalysis = this.performStaticAnalysis(fileInfo);
        
        // 如果有AI客户端，使用AI进行深度分析
        if (this.aiClient && staticAnalysis.hasPotentialIssues) {
            try {
                const aiAnalysis = await this.analyzeWithAI(fileInfo);
                this.processAIAnalysisResult(result, aiAnalysis);
            } catch (error) {
                // AI分析失败时，回退到静态分析结果
                console.warn(`AI analysis failed for ${fileInfo.path}: ${error instanceof Error ? error.message : 'Unknown error'}`);
                this.processStaticAnalysisResult(result, staticAnalysis);
            }
        } else {
            // 只使用静态分析结果
            this.processStaticAnalysisResult(result, staticAnalysis);
        }

        return result;
    }

    private performStaticAnalysis(fileInfo: FileInfo): {
        hasPotentialIssues: boolean;
        suspiciousFunctions: string[];
        suspiciousVariables: string[];
        potentialDuplicates: string[];
    } {
        const lines = fileInfo.content.split('\n');
        const suspiciousFunctions: string[] = [];
        const suspiciousVariables: string[] = [];
        const potentialDuplicates: string[] = [];

        const functionDeclarations = new Map<string, number>();
        const variableDeclarations = new Map<string, number>();

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // 检查函数声明
            const functionMatch = line.match(/^(?:function|const|let|var)\s+(\w+)\s*[=\(]/);
            if (functionMatch) {
                const funcName = functionMatch[1];
                if (functionDeclarations.has(funcName)) {
                    potentialDuplicates.push(`Potential duplicate function: ${funcName} at lines ${functionDeclarations.get(funcName)} and ${i + 1}`);
                }
                functionDeclarations.set(funcName, i + 1);
            }

            // 检查变量声明
            const varMatch = line.match(/^(?:const|let|var)\s+(\w+)/);
            if (varMatch) {
                const varName = varMatch[1];
                variableDeclarations.set(varName, i + 1);
            }

            // 检查可疑的函数名模式（通常表示重复或测试代码）
            if (this.hasSuspiciousFunctionPattern(line)) {
                suspiciousFunctions.push(`Line ${i + 1}: ${line}`);
            }
        }

        // 简单检查是否有未被引用的函数（这个检查很基础）
        for (const [funcName, lineNumber] of functionDeclarations) {
            const usage = this.countUsageInContent(fileInfo.content, funcName);
            if (usage <= 1) { // 只有声明，没有调用
                suspiciousFunctions.push(`Potentially unused function: ${funcName} at line ${lineNumber}`);
            }
        }

        return {
            hasPotentialIssues: suspiciousFunctions.length > 0 || suspiciousVariables.length > 0 || potentialDuplicates.length > 0,
            suspiciousFunctions,
            suspiciousVariables,
            potentialDuplicates
        };
    }

    private hasSuspiciousFunctionPattern(line: string): boolean {
        const suspiciousPatterns = [
            /function\s+\w*test\w*/i,      // test functions
            /function\s+\w*temp\w*/i,     // temp functions
            /function\s+\w*old\w*/i,      // old functions
            /function\s+\w*backup\w*/i,   // backup functions
            /function\s+\w*copy\w*/i,     // copy functions
            /function\s+\w*deprecated\w*/i, // deprecated functions
            /\/\/\s*TODO.*remove/i,       // TODO remove comments
            /\/\/\s*FIXME.*delete/i,      // FIXME delete comments
        ];

        return suspiciousPatterns.some(pattern => pattern.test(line));
    }

    private countUsageInContent(content: string, identifier: string): number {
        // 简单的使用计数，不考虑字符串内的匹配
        const regex = new RegExp(`\\b${identifier}\\b`, 'g');
        const matches = content.match(regex);
        return matches ? matches.length : 0;
    }

    private async analyzeWithAI(fileInfo: FileInfo): Promise<CloneAnalysisResult> {
        if (!this.aiClient) {
            throw new Error('AI client not initialized');
        }

        const prompt = this.buildAnalysisPrompt();
        const response = await this.aiClient.analyzeCode(prompt, fileInfo.content);

        if (!response.success) {
            throw new Error(response.error || 'AI analysis failed');
        }

        return this.parseAIResponse(response.content);
    }

    private buildAnalysisPrompt(): string {
        return `You are a code quality analyzer specializing in identifying unused code and duplicated functions/variables. 

Analyze the provided code for the "Clone Shit (我明明刚去过洗手间)" anti-pattern, which includes:

1. **Unused Functions**: Functions that are declared but never called
2. **Unused Variables**: Variables that are declared but never used
3. **Unused Classes/Interfaces**: Classes or interfaces that are defined but never instantiated/implemented
4. **Duplicate Functions**: Multiple functions with similar logic or names
5. **Legacy Code**: Old functions that appear to be remnants from previous implementations
6. **Dead Code**: Code blocks that are unreachable or commented out but still present

ANALYSIS GUIDELINES:
- A function is "unused" if it's only referenced in its own declaration
- Consider export statements - exported items might be used externally
- Look for similar function names (e.g., "processData", "processDataNew", "processDataOld")
- Identify functions with nearly identical logic but different names
- Pay attention to comments like "TODO: remove", "deprecated", "old version"

CONFIDENCE LEVELS:
- **High**: Clearly unused with no external references
- **Medium**: Likely unused but might have external dependencies  
- **Low**: Suspicious but could be legitimately unused

SEVERITY GUIDELINES:
- **Critical**: >10 unused items or >3 duplicate functions with identical logic
- **High**: 6-10 unused items or 2-3 duplicate functions
- **Medium**: 3-5 unused items or 1-2 duplicate functions  
- **Low**: 1-2 unused items, mostly clean code

OUTPUT FORMAT (respond in JSON):
{
  "unusedItems": [
    {
      "name": "unusedFunction",
      "type": "function",
      "declarationLine": 45,
      "endLine": 65,
      "reason": "Function is declared but never called anywhere in the code",
      "confidence": "high"
    },
    {
      "name": "unusedVariable",
      "type": "variable", 
      "declarationLine": 12,
      "reason": "Variable is declared but never used",
      "confidence": "medium"
    }
  ],
  "duplicatedItems": [
    {
      "name": "processDataNew",
      "type": "function",
      "declarationLine": 89,
      "duplicateOf": "processData",
      "duplicateAtLine": 23,
      "similarityReason": "Nearly identical logic with minor parameter differences",
      "confidence": "high"
    }
  ],
  "suggestions": [
    "Remove unused function 'unusedFunction' from line 45",
    "Consider consolidating 'processData' and 'processDataNew' functions",
    "Add proper exports if functions are used externally"
  ],
  "totalUnusedCount": 3,
  "totalDuplicateCount": 1,
  "severity": "medium"
}

If no issues are found, return empty arrays but still provide general suggestions for code maintenance.`;
    }

    private parseAIResponse(content: string): CloneAnalysisResult {
        try {
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in AI response');
            }

            const data = JSON.parse(jsonMatch[0]);

            return {
                unusedItems: Array.isArray(data.unusedItems) ? data.unusedItems : [],
                duplicatedItems: Array.isArray(data.duplicatedItems) ? data.duplicatedItems : [],
                suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
                totalUnusedCount: data.totalUnusedCount || 0,
                totalDuplicateCount: data.totalDuplicateCount || 0,
                severity: data.severity || 'low'
            };
        } catch (error) {
            throw new Error(`Failed to parse AI response: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private processAIAnalysisResult(result: DetectionResult, analysis: CloneAnalysisResult): void {
        // 计算分数
        result.score = this.calculateScore(analysis);
        result.severity = analysis.severity;

        // 处理未使用的代码
        for (const item of analysis.unusedItems) {
            result.issues.push({
                type: 'unused-code',
                description: `Unused ${item.type} '${item.name}': ${item.reason}`,
                line: item.declarationLine,
                details: {
                    itemName: item.name,
                    itemType: item.type,
                    confidence: item.confidence,
                    reason: item.reason,
                    endLine: item.endLine
                }
            });
        }

        // 处理重复代码
        for (const item of analysis.duplicatedItems) {
            result.issues.push({
                type: 'duplicate-code',
                description: `Duplicate ${item.type} '${item.name}' (similar to '${item.duplicateOf}' at line ${item.duplicateAtLine}): ${item.similarityReason}`,
                line: item.declarationLine,
                details: {
                    itemName: item.name,
                    itemType: item.type,
                    duplicateOf: item.duplicateOf,
                    duplicateAtLine: item.duplicateAtLine,
                    similarityReason: item.similarityReason,
                    confidence: item.confidence
                }
            });
        }

        // 添加总结问题
        if (analysis.totalUnusedCount > 5) {
            result.issues.push({
                type: 'excessive-unused-code',
                description: `File contains ${analysis.totalUnusedCount} unused code items, indicating potential code bloat`,
                details: {
                    totalUnusedCount: analysis.totalUnusedCount,
                    recommendedMaximum: 5
                }
            });
        }

        if (analysis.totalDuplicateCount > 0) {
            result.issues.push({
                type: 'code-duplication',
                description: `File contains ${analysis.totalDuplicateCount} sets of duplicate code that should be consolidated`,
                details: {
                    totalDuplicateCount: analysis.totalDuplicateCount
                }
            });
        }

        // 添加建议
        result.suggestions.push(...analysis.suggestions);
        
        if (result.suggestions.length === 0) {
            result.suggestions.push(
                'Regularly review and remove unused functions and variables',
                'Use linting tools to catch unused code automatically',
                'Consider refactoring duplicate logic into shared utilities',
                'Add proper documentation for functions that might appear unused but serve external APIs'
            );
        }
    }

    private processStaticAnalysisResult(result: DetectionResult, analysis: { 
        hasPotentialIssues: boolean; 
        suspiciousFunctions: string[]; 
        suspiciousVariables: string[]; 
        potentialDuplicates: string[] 
    }): void {
        if (!analysis.hasPotentialIssues) {
            return;
        }

        // 基于静态分析计算分数
        const totalIssues = analysis.suspiciousFunctions.length + analysis.suspiciousVariables.length + analysis.potentialDuplicates.length;
        result.score = Math.min(70, totalIssues * 15);
        result.severity = this.getSeverityFromScore(result.score);

        // 处理可疑函数
        for (const issue of analysis.suspiciousFunctions) {
            result.issues.push({
                type: 'suspicious-function',
                description: `Suspicious function pattern detected: ${issue}`,
                details: {
                    pattern: issue
                }
            });
        }

        // 处理可疑变量
        for (const issue of analysis.suspiciousVariables) {
            result.issues.push({
                type: 'suspicious-variable',
                description: `Suspicious variable pattern detected: ${issue}`,
                details: {
                    pattern: issue
                }
            });
        }

        // 处理潜在重复
        for (const issue of analysis.potentialDuplicates) {
            result.issues.push({
                type: 'potential-duplicate',
                description: `Potential code duplication detected: ${issue}`,
                details: {
                    pattern: issue
                }
            });
        }

        result.suggestions.push(
            'Consider using AI analysis (configure API settings) for more detailed unused code detection',
            'Review functions with suspicious names for potential cleanup',
            'Use code coverage tools to identify truly unused code',
            'Implement regular code review processes to catch duplicate implementations'
        );
    }

    private calculateScore(analysis: CloneAnalysisResult): number {
        let score = 0;

        // 未使用代码分数
        score += Math.min(50, analysis.totalUnusedCount * 8);

        // 重复代码分数
        score += Math.min(40, analysis.totalDuplicateCount * 15);

        // 置信度调整
        const highConfidenceItems = analysis.unusedItems.filter(item => item.confidence === 'high').length +
                                  analysis.duplicatedItems.filter(item => item.confidence === 'high').length;
        score += highConfidenceItems * 5;

        // 根据AI评估的严重性调整
        const severityMultiplier = {
            'low': 0.8,
            'medium': 1.0,
            'high': 1.3,
            'critical': 1.5
        };

        score *= severityMultiplier[analysis.severity];

        return Math.min(95, Math.round(score));
    }

    private getSeverityFromScore(score: number): 'low' | 'medium' | 'high' | 'critical' {
        if (score >= 75) return 'critical';
        if (score >= 50) return 'high';
        if (score >= 25) return 'medium';
        return 'low';
    }
}
