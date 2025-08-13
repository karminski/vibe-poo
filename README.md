# Vibe-Poo 🚽

AI-powered code quality checker specifically designed for Vibe Coding generated code.

## Features

- **One Big Shit Detection**: Identifies files over 800 lines and functions over 200 lines
- **AI-Powered Analysis**: Uses OpenAI-compatible APIs for intelligent function analysis
- **Multiple Language Support**: TypeScript, JavaScript, Python, Java, C++, and more
- **Extensible Architecture**: Easy to add new detectors
- **Beautiful Console Output**: Color-coded results with actionable suggestions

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
# Analyze current directory
vibe-poo .

# Analyze specific directory with verbose output
vibe-poo ./src --verbose

# Custom thresholds
vibe-poo ./src --max-file-lines 600 --max-function-lines 150
```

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
