import OpenAI from 'openai';
import { VibePooConfig, TokenUsage } from '../core/types';
import { TokenTracker } from '../core/token-tracker';

export interface AIResponse {
    success: boolean;
    content: string;
    error?: string;
    tokenUsage?: TokenUsage;
}

export class AIClient {
    private client: OpenAI;
    private model: string;
    private tokenTracker: TokenTracker;

    constructor(config: VibePooConfig) {
        // 从config中获取model，如果没有则使用默认值
        this.model = config.apiModel || 'gpt-3.5-turbo';
        this.tokenTracker = TokenTracker.getInstance();
        this.tokenTracker.setModel(this.model);
        
        // 确保必要的配置存在
        if (!config.apiEndpoint) {
            throw new Error('API endpoint is required. Set VIBE_POO_API_PROXY environment variable.');
        }
        if (!config.apiKey) {
            throw new Error('API key is required. Set VIBE_POO_API_KEY environment variable.');
        }
        
        this.client = new OpenAI({
            apiKey: config.apiKey,
            baseURL: config.apiEndpoint, // 使用config中的apiEndpoint作为baseURL
            timeout: 30000, // 30 seconds timeout
        });
    }

    async analyzeCode(prompt: string, code: string): Promise<AIResponse> {
        try {
            const completion = await this.client.chat.completions.create({
                model: this.model,
                messages: [
                    {
                        role: 'system',
                        content: prompt
                    },
                    {
                        role: 'user',
                        content: code
                    }
                ],
                temperature: 0.1, // Low temperature for consistent analysis
                max_tokens: 1000,
            });

            const content = completion.choices[0]?.message?.content;
            if (!content) {
                return {
                    success: false,
                    content: '',
                    error: 'No response content from AI'
                };
            }

            // 记录token使用情况
            const usage = completion.usage;
            if (usage) {
                const tokenUsage: TokenUsage = {
                    promptTokens: usage.prompt_tokens,
                    completionTokens: usage.completion_tokens,
                    totalTokens: usage.total_tokens
                };
                
                this.tokenTracker.recordTokenUsage(tokenUsage);

                return {
                    success: true,
                    content: content.trim(),
                    tokenUsage
                };
            }

            return {
                success: true,
                content: content.trim()
            };
        } catch (error: unknown) {
            // OpenAI SDK provides detailed error information
            let errorMessage = 'Unknown AI API error';
            
            if (error instanceof OpenAI.APIError) {
                errorMessage = `OpenAI API Error (${error.status}): ${error.message}`;
            } else if (error instanceof OpenAI.APIConnectionError) {
                errorMessage = `OpenAI Connection Error: ${error.message}`;
            } else if (error instanceof OpenAI.RateLimitError) {
                errorMessage = `OpenAI Rate Limit Error: ${error.message}`;
            } else if (error instanceof Error) {
                errorMessage = error.message;
            } else if (typeof error === 'string') {
                errorMessage = error;
            } else {
                errorMessage = 'Unknown error occurred';
            }

            return {
                success: false,
                content: '',
                error: errorMessage
            };
        }
    }

    // 添加其他有用的方法
    async streamAnalyzeCode(prompt: string, code: string): Promise<AsyncIterable<string>> {
        const stream = await this.client.chat.completions.create({
            model: this.model,
            messages: [
                {
                    role: 'system',
                    content: prompt
                },
                {
                    role: 'user',
                    content: code
                }
            ],
            temperature: 0.1,
            max_tokens: 1000,
            stream: true,
        });

        async function* generateContent() {
            for await (const chunk of stream) {
                const content = chunk.choices[0]?.delta?.content;
                if (content) {
                    yield content;
                }
            }
        }

        return generateContent();
    }

    // 获取当前使用的模型
    getModel(): string {
        return this.model;
    }

    // 动态设置模型
    setModel(model: string): void {
        this.model = model;
        this.tokenTracker.setModel(model);
    }

    // 获取客户端信息（用于调试）
    getClientInfo(): { baseURL: string | undefined, model: string } {
        return {
            baseURL: this.client.baseURL,
            model: this.model
        };
    }

    // 获取token统计
    getTokenStatistics() {
        return this.tokenTracker.getStatistics();
    }
}
