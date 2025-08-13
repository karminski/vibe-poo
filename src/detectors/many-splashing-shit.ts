import { BaseDetector } from './base';
import { DetectionResult, FileInfo, Issue, VibePooConfig } from '../core/types';
import { AIClient } from '../ai/client';

interface GlobalVariableInfo {
    name: string;
    declarationLine: number;
    scope: 'global' | 'module' | 'file';
    usageCount: number;
    usageLines: number[];
    type: 'var' | 'let' | 'const' | 'function' | 'class';
    reason: string;
}

interface VariableAnalysisResult {
    problematicGlobals: GlobalVariableInfo[];
    suspiciousVariables: GlobalVariableInfo[];
    suggestions: string[];
    globalVariableCount: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
}

export class ManySplashingShitDetector extends BaseDetector {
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
        return 'many-splashing-shit';
    }

    getDescription(): string {
        return 'Detects excessive use of global variables and poor variable lifecycle management (Many Splashing Shit anti-pattern)';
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

        // 简单的静态分析：检查明显的全局变量
        const staticAnalysis = this.performStaticAnalysis(fileInfo);
        
        // 如果有AI客户端，使用AI进行深度分析
        if (this.aiClient && staticAnalysis.hasGlobalVariables) {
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
        hasGlobalVariables: boolean;
        globalVarCount: number;
        suspiciousPatterns: string[];
    } {
        const lines = fileInfo.content.split('\n');
        let globalVarCount = 0;
        const suspiciousPatterns: string[] = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            
            // 检查全局变量声明模式
            if (this.isGlobalVariableDeclaration(line, i, lines)) {
                globalVarCount++;
            }

            // 检查可疑的全局模式
            if (this.hasSuspiciousGlobalPattern(line)) {
                suspiciousPatterns.push(`Line ${i + 1}: ${line}`);
            }
        }

        return {
            hasGlobalVariables: globalVarCount > 0 || suspiciousPatterns.length > 0,
            globalVarCount,
            suspiciousPatterns
        };
    }

    private isGlobalVariableDeclaration(line: string, lineIndex: number, allLines: string[]): boolean {
        // 简单的全局变量检测逻辑
        // 检查是否在函数或类外部声明变量
        if (!line.match(/^(var|let|const)\s+\w+/)) {
            return false;
        }

        // 检查前面几行是否在函数或类内部
        for (let i = Math.max(0, lineIndex - 10); i < lineIndex; i++) {
            const prevLine = allLines[i].trim();
            if (prevLine.match(/^(function|class|\w+\s*\(.*\)\s*{|{)/)) {
                return false; // 在函数或类内部
            }
        }

        return true;
    }

    private hasSuspiciousGlobalPattern(line: string): boolean {
        const suspiciousPatterns = [
            /window\.\w+\s*=/,  // window.someVar = 
            /global\.\w+\s*=/,  // global.someVar = 
            /^\s*\w+\s*=\s*\w+/, // 可能的隐式全局变量
        ];

        return suspiciousPatterns.some(pattern => pattern.test(line));
    }

    private async analyzeWithAI(fileInfo: FileInfo): Promise<VariableAnalysisResult> {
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
        return `You are a code quality analyzer specializing in identifying poor variable lifecycle management and excessive global variable usage. 

Analyze the provided code for the "Many Splashing Shit (喷射战士)" anti-pattern, which includes:

1. **Excessive Global Variables**: Too many variables declared in global scope
2. **Poor Variable Lifecycle**: Variables declared far from where they're used
3. **Implicit Globals**: Variables used without proper declaration
4. **Scope Pollution**: Variables that should be local but are global
5. **Variable Scattering**: Related variables declared in different scopes

FOCUS ON:
- Global variables (var, let, const at module/global level)
- Variables declared with 'var' (function-scoped, can cause issues)
- Variables declared but used much later or in different contexts
- Window/global object property assignments
- Variables that could be better encapsulated

SEVERITY GUIDELINES:
- **Critical**: >10 global variables, multiple implicit globals, severe scope pollution
- **High**: 6-10 global variables, some implicit globals, poor variable organization  
- **Medium**: 3-5 global variables, minor scope issues
- **Low**: 1-2 global variables, mostly well-organized

OUTPUT FORMAT (respond in JSON):
{
  "problematicGlobals": [
    {
      "name": "variableName",
      "declarationLine": 15,
      "scope": "global",
      "usageCount": 5,
      "usageLines": [23, 45, 67, 89, 102],
      "type": "var",
      "reason": "Global variable used across multiple functions, should be encapsulated"
    }
  ],
  "suspiciousVariables": [
    {
      "name": "anotherVar", 
      "declarationLine": 8,
      "scope": "module",
      "usageCount": 2,
      "usageLines": [25, 40],
      "type": "let",
      "reason": "Could be moved to smaller scope"
    }
  ],
  "suggestions": [
    "Encapsulate global variables in a namespace or module",
    "Move variable declarations closer to their usage",
    "Use const instead of let where possible"
  ],
  "globalVariableCount": 7,
  "severity": "high"
}

If no problematic variables are found, return empty arrays but still provide suggestions for good practices.`;
    }

    private parseAIResponse(content: string): VariableAnalysisResult {
        try {
            const jsonMatch = content.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No JSON found in AI response');
            }

            const data = JSON.parse(jsonMatch[0]);

            return {
                problematicGlobals: Array.isArray(data.problematicGlobals) ? data.problematicGlobals : [],
                suspiciousVariables: Array.isArray(data.suspiciousVariables) ? data.suspiciousVariables : [],
                suggestions: Array.isArray(data.suggestions) ? data.suggestions : [],
                globalVariableCount: data.globalVariableCount || 0,
                severity: data.severity || 'low'
            };
        } catch (error) {
            throw new Error(`Failed to parse AI response: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    private processAIAnalysisResult(result: DetectionResult, analysis: VariableAnalysisResult): void {
        // 计算分数
        result.score = this.calculateScore(analysis);
        result.severity = analysis.severity;

        // 处理问题变量
        for (const variable of analysis.problematicGlobals) {
            result.issues.push({
                type: 'problematic-global-variable',
                description: `Global variable '${variable.name}' (${variable.type}): ${variable.reason}`,
                line: variable.declarationLine,
                details: {
                    variableName: variable.name,
                    variableType: variable.type,
                    scope: variable.scope,
                    usageCount: variable.usageCount,
                    usageLines: variable.usageLines,
                    reason: variable.reason
                }
            });
        }

        // 处理可疑变量
        for (const variable of analysis.suspiciousVariables) {
            result.issues.push({
                type: 'suspicious-variable',
                description: `Suspicious variable '${variable.name}' (${variable.type}): ${variable.reason}`,
                line: variable.declarationLine,
                details: {
                    variableName: variable.name,
                    variableType: variable.type,
                    scope: variable.scope,
                    usageCount: variable.usageCount,
                    usageLines: variable.usageLines,
                    reason: variable.reason
                }
            });
        }

        // 添加总结问题
        if (analysis.globalVariableCount > 5) {
            result.issues.push({
                type: 'excessive-global-variables',
                description: `File contains ${analysis.globalVariableCount} global variables, which may indicate poor variable lifecycle management`,
                details: {
                    globalVariableCount: analysis.globalVariableCount,
                    recommendedMaximum: 5
                }
            });
        }

        // 添加建议
        result.suggestions.push(...analysis.suggestions);
        
        if (result.suggestions.length === 0) {
            result.suggestions.push(
                'Consider encapsulating global variables in namespaces or modules',
                'Move variable declarations closer to their usage',
                'Use appropriate scoping (const > let > var) for your variables'
            );
        }
    }

    private processStaticAnalysisResult(result: DetectionResult, analysis: { hasGlobalVariables: boolean; globalVarCount: number; suspiciousPatterns: string[] }): void {
        if (!analysis.hasGlobalVariables) {
            return;
        }

        // 基于静态分析计算分数
        result.score = Math.min(75, analysis.globalVarCount * 10 + analysis.suspiciousPatterns.length * 5);
        result.severity = this.getSeverityFromScore(result.score);

        if (analysis.globalVarCount > 0) {
            result.issues.push({
                type: 'detected-global-variables',
                description: `Detected ${analysis.globalVarCount} potential global variable declarations`,
                details: {
                    globalVariableCount: analysis.globalVarCount
                }
            });
        }

        for (const pattern of analysis.suspiciousPatterns) {
            result.issues.push({
                type: 'suspicious-global-pattern',
                description: `Suspicious global variable pattern: ${pattern}`,
                details: {
                    pattern: pattern
                }
            });
        }

        result.suggestions.push(
            'Consider using AI analysis (configure API settings) for more detailed variable analysis',
            'Encapsulate global variables in modules or namespaces',
            'Use const and let instead of var when possible',
            'Keep variable declarations close to their usage'
        );
    }

    private calculateScore(analysis: VariableAnalysisResult): number {
        let score = 0;

        // 基础分数：全局变量数量
        score += Math.min(40, analysis.globalVariableCount * 4);

        // 问题变量分数
        score += Math.min(30, analysis.problematicGlobals.length * 10);

        // 可疑变量分数
        score += Math.min(20, analysis.suspiciousVariables.length * 5);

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
