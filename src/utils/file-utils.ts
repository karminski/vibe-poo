import * as fs from 'fs';
import * as path from 'path';
import { glob } from 'glob';
import { FileInfo } from '../core/types';

export class FileUtils {
    static async findCodeFiles(directory: string): Promise<string[]> {
        const patterns = [
            '**/*.ts',
            '**/*.js',
            '**/*.tsx',
            '**/*.jsx',
            '**/*.py',
            '**/*.java',
            '**/*.cpp',
            '**/*.c',
            '**/*.cs',
            '**/*.go',
            '**/*.rs',
            '**/*.php'
        ];

        const allFiles: string[] = [];

        for (const pattern of patterns) {
            const files = await glob(pattern, {
                cwd: directory,
                absolute: true,
                ignore: [
                    '**/node_modules/**',
                    '**/dist/**',
                    '**/build/**',
                    '**/.git/**',
                    '**/coverage/**',
                    '**/*.min.js',
                    '**/*.d.ts'
                ]
            });
            allFiles.push(...files);
        }

        // Remove duplicates
        return [...new Set(allFiles)];
    }

    static async readFileInfo(filePath: string): Promise<FileInfo> {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        const lines = content.split('\n').length;
        const language = this.detectLanguage(filePath);

        return {
            path: filePath,
            lines,
            content,
            language
        };
    }

    static detectLanguage(filePath: string): string {
        const ext = path.extname(filePath).toLowerCase();
        const languageMap: Record<string, string> = {
            '.ts': 'typescript',
            '.tsx': 'typescript',
            '.js': 'javascript',
            '.jsx': 'javascript',
            '.py': 'python',
            '.java': 'java',
            '.cpp': 'cpp',
            '.c': 'c',
            '.cs': 'csharp',
            '.go': 'go',
            '.rs': 'rust',
            '.php': 'php'
        };

        return languageMap[ext] || 'unknown';
    }

    static countLines(content: string): number {
        return content.split('\n').length;
    }
}
