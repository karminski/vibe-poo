# Vibe-Poo 🚽

![vibe-poo demo image](./assets/images/vibe-poo-run.png)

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
