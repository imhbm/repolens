# RepoLens - AI-Powered Code Repository Analysis

**RepoLens** is an intelligent code analysis platform that leverages AI to automatically understand, document, and analyze your code repositories. Simply upload your project, and RepoLens will generate comprehensive documentation, unit tests, architecture diagrams, and provide an interactive chat interface to explore your codebase.

## 🎯 What is RepoLens?

RepoLens transforms the way developers understand and document code. Whether you're onboarding to a new project, maintaining legacy code, or need instant documentation, RepoLens uses advanced AI models to:

- **Understand Your Code** - Analyzes project structure, dependencies, and relationships across multiple programming languages
- **Generate Documentation** - Creates detailed README files, API docs, and feature-specific documentation automatically
- **Write Unit Tests** - Generates comprehensive test suites for Python, JavaScript/TypeScript, and Java with proper assertions and mocks
- **Visualize Architecture** - Produces class diagrams and dependency graphs to help you understand code organization
- **Answer Questions** - Chat with your codebase using natural language to get instant insights and explanations

## 🚀 Why RepoLens?

- **Save Time** - Eliminate hours of manual documentation writing
- **Improve Code Quality** - Get instant test coverage for your functions and classes
- **Faster Onboarding** - Help new team members understand the codebase quickly
- **Multi-Language Support** - Works with Python, JavaScript, TypeScript, Java, and more
- **Privacy First** - Run locally on your machine, your code never leaves your environment
- **Real-time Analysis** - Watch as AI generates insights with live progress tracking

## Quick Setup

### Prerequisites
- Node.js 18+ installed
- OpenAI API key (for AI features)

### Installation

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure Environment Variables:**
   
   Edit the `.env` file and add your OpenAI API key:
   ```env
   OPENAI_API_KEY=sk-your-openai-api-key-here
   ```
   
   Get your API key from: https://platform.openai.com/api-keys

3. **Start the development server:**
   ```bash
   npm run dev
   ```

4. **Open in browser:**
   ```
   http://localhost:5000
   ```

## Features

✅ **Upload & Analyze** - Drag and drop code repositories  
✅ **Project Documentation** - AI-generated comprehensive docs  
✅ **Feature Documentation** - Targeted feature analysis  
✅ **Unit Tests** - Automatic test generation (pytest, jest, junit)  
✅ **Class Diagrams** - Mermaid diagrams with PNG export  
✅ **Chat with Code** - Ask questions about your repository  
✅ **Dependency Analysis** - Extract and analyze dependencies  

## Troubleshooting

### AI Features Not Working

If documentation generation, test generation, or diagrams are failing, check:

1. **API Key is set:**  
   Make sure `OPENAI_API_KEY` in `.env` is not empty

2. **API Key is valid:**  
   Test your key at: https://platform.openai.com/playground

3. **Check server logs:**  
   Look for "✓ OpenAI client initialized successfully" in the terminal

4. **Restart the server:**  
   Stop (Ctrl+C) and run `npm run dev` again

### Port Already in Use

If port 5000 is occupied, change it in `.env`:
```env
PORT=3000
```

## Tech Stack

- **Frontend:** React 18 + TypeScript + Vite  
- **UI:** Shadcn/ui components  
- **Backend:** Express.js + Node.js  
- **AI:** OpenAI GPT-4o  
- **Real-time:** WebSocket  
- **Storage:** In-memory (PostgreSQL ready)  

## Development

```bash
# Run development server
npm run dev

# Build for production
npm run build

# Type checking
npm run check

# Database migrations (if using PostgreSQL)
npm run db:push
```

## License

MIT
