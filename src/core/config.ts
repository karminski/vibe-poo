import { VibePooConfig } from './types';

export class ConfigManager {
    private config: VibePooConfig;

    constructor() {
        this.config = this.loadDefaultConfig();
        this.loadEnvironmentVariables();
    }

    private loadDefaultConfig(): VibePooConfig {
        return {
            maxFileSize: 800,
            maxFunctionLines: 200,
            enabledDetectors: ['one-big-shit', 'many-splashing-shit', 'clone-shit'], // 添加新检测器
            outputFormat: 'console',
            verbose: false,
            apiModel: 'gpt-3.5-turbo', // 设置默认模型
        };
    }

    private loadEnvironmentVariables(): void {
        if (process.env.VIBE_POO_API_PROXY) {
            this.config.apiEndpoint = process.env.VIBE_POO_API_PROXY;
        }

        if (process.env.VIBE_POO_API_KEY) {
            this.config.apiKey = process.env.VIBE_POO_API_KEY;
        }

        if (process.env.VIBE_POO_API_MODEL) {
            this.config.apiModel = process.env.VIBE_POO_API_MODEL;
        }
    }

    public getConfig(): VibePooConfig {
        return { ...this.config };
    }

    public updateConfig(updates: Partial<VibePooConfig>): void {
        this.config = { ...this.config, ...updates };
    }

    public validateConfig(): { valid: boolean; errors: string[] } {
        const errors: string[] = [];

        // 检查需要AI的检测器
        const aiBasedDetectors = ['one-big-shit', 'many-splashing-shit', 'clone-shit'];
        const needsAI = this.config.enabledDetectors.some(detector => 
            aiBasedDetectors.includes(detector)
        );

        if (needsAI) {
            if (!this.config.apiEndpoint) {
                errors.push('API endpoint is required for AI-based analysis. Set VIBE_POO_API_PROXY environment variable.');
            }
            if (!this.config.apiKey) {
                errors.push('API key is required for AI-based analysis. Set VIBE_POO_API_KEY environment variable.');
            }
        }

        return {
            valid: errors.length === 0,
            errors
        };
    }
}
