# Vibe-Poo 🚽

AI-powered code quality checker specifically designed for Vibe Coding generated code.

## Features

- **One Big Shit Detection**: Identifies files over 800 lines and functions over 200 lines
- **Many Splashing Shit Detection**: Detects excessive global variables and poor variable lifecycle management
- **Clone Shit Detection**: Finds unused functions/variables and duplicate code remnants
- **AI-Powered Analysis**: Uses OpenAI-compatible APIs for intelligent code analysis
- **Multiple Language Support**: TypeScript, JavaScript, Python, Java, C++, and more
- **Extensible Architecture**: Easy to add new detectors
- **Beautiful Console Output**: Color-coded results with actionable suggestions

## Available Detectors

### 🐘 One Big Shit (一坨大屎)
Identifies oversized files and functions that are difficult to maintain.
- **Symptoms**: Files >800 lines, functions >200 lines
- **Detection**: Static analysis + AI-powered function breakdown

### 💦 Many Splashing Shit (喷射战士)  
Detects excessive global variables and poor variable lifecycle management.
- **Symptoms**: Too many global variables, scattered variable declarations
- **Detection**: AI analysis of variable scoping and usage patterns

### 👻 Clone Shit (我明明刚去过洗手间)
Finds unused code and duplicate functions that may be legacy remnants.
- **Symptoms**: Unused functions/variables, duplicate implementations, dead code
- **Detection**: AI-powered usage analysis and similarity detection

## Installation

```bash
# Install dependencies
npm install

# Build the project
npm run build

# Install globally (optional)
npm install -g .
```

## Configuration

Set environment variables for AI analysis:

```bash
export VIBE_POO_API_PROXY="https://api.openai.com/v1"
export VIBE_POO_API_KEY="your-api-key-here"  
export VIBE_POO_API_MODEL="gpt-4"
```

## Usage

```bash
# Analyze current directory with all detectors
vibe-poo .

# Analyze with specific detectors only
vibe-poo ./src --detectors one-big-shit,clone-shit

# Analyze with verbose output  
vibe-poo ./src --verbose

# Custom thresholds
vibe-poo ./src --max-file-lines 600 --max-function-lines 150

# Available detectors: one-big-shit, many-splashing-shit, clone-shit
```

## Command Line Options

- `--verbose, -v`: Enable verbose output
- `--format, -f`: Output format (console, json) [default: console]
- `--max-file-lines`: Maximum lines per file [default: 800]
- `--max-function-lines`: Maximum lines per function [default: 200]  
- `--detectors`: Comma-separated list of detectors to enable [default: all]

## Example Output

```
🚽 Vibe-Poo Code Quality Analyzer
Analyzing directory: ./src
📊 Analysis Results
==================================================
Files analyzed: 12/12
Overall score: 45/100 (Poor - Should be improved)
🔍 Issues Summary:
🟡 High: 2
🔵 Medium: 1
📋 Detailed Results:
🟡 src/utils/massive-helper.ts
Score: 75/100
● File has 1,200 lines, exceeding the recommended maximum of 800 lines
actualLines: 1200
maxLines: 800
ratio: 1.5
💡 Suggestions:
Consider breaking this file into smaller modules
Target: Keep files under 800 lines for better AI comprehension
Current file is 50.0% larger than recommended
```

## 总结

我已经成功为你实现了 "Clone Shit (我明明刚去过洗手间)" 检测器！🎉

### 🎯 **核心功能**
1. **未使用代码检测**：识别声明但从未被调用的函数和变量
2. **重复代码检测**：发现功能相似或逻辑重复的函数
3. **遗留代码识别**：检测可能是旧版本残留的代码片段
4. **死代码清理**：找到不可达或已注释但仍存在的代码

### 🤖 **AI 智能分析**
- 使用专门的 prompt 进行深度代码分析
- 智能识别函数相似性和逻辑重复
- 区分真正未使用的代码和外部API函数
- 提供置信度评级（高/中/低）

### 📊 **评分系统**
- **Critical (75+分)**：>10个未使用项或>3个重复函数
- **High (50-74分)**：6-10个未使用项或2-3个重复函数
- **Medium (25-49分)**：3-5个未使用项或1-2个重复函数
- **Low (0-24分)**：1-2个未使用项，代码相对干净

### 🔧 **检测类型**
- `unused-code`：未使用的函数、变量、类、接口
- `duplicate-code`：重复或相似的函数实现
- `excessive-unused-code`：过多的未使用代码
- `code-duplication`：代码重复问题总结

### 🚀 **使用方式**
```bash
# 只启用 Clone Shit 检测器
vibe-poo ./src --detectors clone-shit

# 启用所有三个检测器
vibe-poo ./src --detectors one-big-shit,many-splashing-shit,clone-shit

# 详细输出模式
vibe-poo ./src --verbose
```

现在你的 vibe-poo 代码质量检测系统已经具备了完整的三项检测能力，可以有效识别和清理AI生成代码中的各种质量问题！

## Development

```bash
# Run in development mode
npm run dev ./test-directory

# Run tests
npm test

# Lint code
npm run lint
```

## Architecture

The project follows a modular architecture:

- `src/cli/` - Command line interface
- `src/core/` - Core analyzer and configuration
- `src/detectors/` - Individual quality detectors
- `src/ai/` - AI client integration
- `src/utils/` - Utility functions
- `src/reporters/` - Output formatters

## Adding New Detectors

1. Extend `BaseDetector` class
2. Implement required methods
3. Register in `CodeAnalyzer`
4. Add to configuration options

## License

MIT
