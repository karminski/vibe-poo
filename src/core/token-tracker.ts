import { TokenUsage, TokenStatistics } from './types';

export class TokenTracker {
    private static instance: TokenTracker;
    private totalCalls: number = 0;
    private totalPromptTokens: number = 0;
    private totalCompletionTokens: number = 0;
    private model: string = '';

    private constructor() { }

    static getInstance(): TokenTracker {
        if (!TokenTracker.instance) {
            TokenTracker.instance = new TokenTracker();
        }
        return TokenTracker.instance;
    }

    setModel(model: string): void {
        this.model = model;
    }

    recordTokenUsage(usage: TokenUsage): void {
        this.totalCalls++;
        this.totalPromptTokens += usage.promptTokens;
        this.totalCompletionTokens += usage.completionTokens;
    }

    getStatistics(): TokenStatistics {
        return {
            totalCalls: this.totalCalls,
            totalPromptTokens: this.totalPromptTokens,
            totalCompletionTokens: this.totalCompletionTokens,
            totalTokens: this.totalPromptTokens + this.totalCompletionTokens,
            model: this.model,
            estimatedCost: this.calculateEstimatedCost()
        };
    }

    reset(): void {
        this.totalCalls = 0;
        this.totalPromptTokens = 0;
        this.totalCompletionTokens = 0;
        this.model = '';
    }

    private calculateEstimatedCost(): number {
        // 基于常见的模型定价计算估算成本（USD）
        const pricing = this.getModelPricing(this.model);

        const promptCost = (this.totalPromptTokens / 1000) * pricing.promptPer1k;
        const completionCost = (this.totalCompletionTokens / 1000) * pricing.completionPer1k;

        return Math.round((promptCost + completionCost) * 100000) / 100000; // 5位小数
    }

    private getModelPricing(model: string): { promptPer1k: number; completionPer1k: number } {
        // 常见模型的定价（USD per 1K tokens）
        // 价格可能会变化，这里仅作参考
        const pricing: { [key: string]: { promptPer1k: number; completionPer1k: number } } = {
            'gpt-4': { promptPer1k: 0.03, completionPer1k: 0.06 },
            'gpt-4-turbo': { promptPer1k: 0.01, completionPer1k: 0.03 },
            'gpt-3.5-turbo': { promptPer1k: 0.0015, completionPer1k: 0.002 },
            'gpt-3.5-turbo-16k': { promptPer1k: 0.003, completionPer1k: 0.004 },
        };

        return pricing[model] || { promptPer1k: 0.001, completionPer1k: 0.002 }; // 默认价格
    }
}
