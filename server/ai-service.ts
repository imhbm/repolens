import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

// Check if AI credentials are configured
const openaiApiKey = process.env.OPENAI_API_KEY;
const openaiBaseUrl = process.env.OPENAI_BASE_URL;
const anthropicApiKey = process.env.ANTHROPIC_API_KEY;

const hasOpenAI = Boolean(openaiApiKey);
const hasAnthropic = Boolean(anthropicApiKey);

let openai: OpenAI | null = null;
let anthropic: Anthropic | null = null;
let aiProvider: 'openai' | 'anthropic' | null = null;

if (hasOpenAI) {
  openai = new OpenAI({
    apiKey: openaiApiKey,
    baseURL: openaiBaseUrl,
  });
  aiProvider = 'openai';
  console.log("✓ OpenAI client initialized successfully");
} else if (hasAnthropic) {
  anthropic = new Anthropic({
    apiKey: anthropicApiKey,
  });
  aiProvider = 'anthropic';
  console.log("✓ Anthropic client initialized successfully");
} else {
  console.warn("⚠ AI service not configured. Set OPENAI_API_KEY or ANTHROPIC_API_KEY in .env file to enable AI features.");
}

interface FileContent {
  path: string;
  content: string;
}

interface GenerateDocsOptions {
  repoName: string;
  files: FileContent[];
  languages: string[];
}

interface GenerateFeatureDocsOptions {
  repoName: string;
  files: FileContent[];
  targets: string[];
}

interface GenerateTestOptions {
  filePath: string;
  fileContent: string;
  language: string;
  framework?: string;
}

interface GenerateDiagramOptions {
  files: FileContent[];
  languages: string[];
}

interface ChatOptions {
  repoName: string;
  files: FileContent[];
  languages: string[];
  question: string;
  conversationHistory?: Array<{ role: "user" | "assistant"; content: string }>;
}

// Helper function to call AI with either provider
async function callAI(prompt: string, systemPrompt?: string, maxTokens: number = 2000, temperature: number = 0.3): Promise<string> {
  console.log(`🤖 callAI invoked with provider: ${aiProvider}, maxTokens: ${maxTokens}`);
  if (!aiProvider) {
    throw new Error("AI service not configured. Please set up OpenAI or Anthropic API keys.");
  }

  try {
    if (aiProvider === 'openai' && openai) {
      console.log("📡 Calling OpenAI API...");
      const messages: OpenAI.Chat.ChatCompletionMessageParam[] = systemPrompt 
        ? [
            { role: "system", content: systemPrompt },
            { role: "user", content: prompt }
          ]
        : [{ role: "user", content: prompt }];

      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages,
        temperature,
        max_tokens: maxTokens,
      });

      console.log("✅ OpenAI API call successful");
      return response.choices[0].message.content || "";
    } else if (aiProvider === 'anthropic' && anthropic) {
      console.log("📡 Calling Anthropic API...");
      const response = await anthropic.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: maxTokens,
        temperature,
        system: systemPrompt,
        messages: [{ role: "user", content: prompt }],
      });

      const content = response.content[0];
      console.log("✅ Anthropic API call successful");
      return content.type === 'text' ? content.text : "";
    }

    throw new Error("No AI provider available");
  } catch (error: any) {
    console.error("❌ AI API call failed:", error.message);
    throw error;
  }
}

export async function generateProjectDocumentation(
  options: GenerateDocsOptions
): Promise<string> {
  if (!aiProvider) {
    throw new Error("AI service not configured. Please set up OpenAI or Anthropic API keys.");
  }
  
  const { repoName, files, languages } = options;

  // Prepare file listing
  const fileList = files.map((f) => f.path).join("\n");
  const sampleFiles = files.slice(0, 10).map((f) => ({
    path: f.path,
    preview: f.content.slice(0, 500),
  }));

  const prompt = `You are a technical documentation expert. Analyze this code repository and create comprehensive project documentation.

Repository: ${repoName}
Languages: ${languages.join(", ")}

File Structure:
${fileList}

Sample File Contents:
${sampleFiles.map((f) => `\n### ${f.path}\n\`\`\`\n${f.preview}\n...\n\`\`\``).join("\n")}

Create a comprehensive README.md that includes:
1. Project Overview - What does this project do?
2. Architecture - How is the code organized?
3. Key Features - What are the main capabilities?
4. Technology Stack - What languages/frameworks are used?
5. Getting Started - How to run/build the project
6. File Structure - Brief explanation of main directories/files

Write in clear, concise Markdown. Be specific and accurate based on the actual code.`;

  const result = await callAI(prompt, undefined, 2000, 0.3);
  return result || "# Documentation\n\nFailed to generate documentation.";
}

export async function generateFeatureDocumentation(
  options: GenerateFeatureDocsOptions
): Promise<string> {
  if (!aiProvider) {
    throw new Error("AI service not configured. Please set up OpenAI or Anthropic API keys.");
  }
  
  const { repoName, files, targets } = options;

  // Filter files matching target paths
  const targetFiles = files.filter((f) =>
    targets.some((t) => f.path.includes(t))
  );

  const prompt = `You are a technical documentation expert. Create detailed feature documentation for specific parts of this codebase.

Repository: ${repoName}
Target Features: ${targets.join(", ")}

Relevant Files:
${targetFiles.map((f) => `\n### ${f.path}\n\`\`\`\n${f.content}\n\`\`\``).join("\n")}

Create detailed feature documentation that includes:
1. Feature Overview - What does this feature do?
2. Implementation Details - How is it implemented?
3. Key Classes/Functions - Main components and their responsibilities
4. Usage Examples - How to use this feature
5. Dependencies - What other parts of the code does it rely on?

Write in clear Markdown with code examples where relevant.`;

  const result = await callAI(prompt, undefined, 2000, 0.3);
  return result || "# Feature Documentation\n\nFailed to generate documentation.";
}

export async function generateUnitTests(
  options: GenerateTestOptions
): Promise<string> {
  if (!aiProvider) {
    throw new Error("AI service not configured. Please set up OpenAI or Anthropic API keys.");
  }
  
  const { filePath, fileContent, language, framework } = options;

  // Auto-detect framework if not provided
  let testFramework = framework;
  if (!testFramework) {
    if (language === "python") {
      testFramework = "pytest";
    } else if (language === "javascript" || language === "typescript") {
      testFramework = "jest";
    } else if (language === "java") {
      testFramework = "junit";
    } else {
      testFramework = "unittest";
    }
  }

  const prompt = `You are an expert test engineer. Generate comprehensive unit tests for this code file.

File: ${filePath}
Language: ${language}
Test Framework: ${testFramework}

Code:
\`\`\`
${fileContent}
\`\`\`

Generate unit tests that:
1. Test all public functions/methods
2. Cover edge cases and error conditions
3. Use proper assertions and mocking where needed
4. Follow ${testFramework} best practices
5. Include descriptive test names

Return ONLY the test code, no explanations. Use the appropriate file extension and naming convention for ${testFramework}.`;

  const result = await callAI(prompt, undefined, 2000, 0.2);
  return result || `# Test generation failed for ${filePath}`;
}

export async function generateClassDiagram(
  options: GenerateDiagramOptions
): Promise<string> {
  console.log("🎨🎨🎨 DIAGRAM GENERATION STARTED 🎨🎨🎨");
  console.log("Options received:", JSON.stringify(options, null, 2));
  
  if (!aiProvider) {
    const error = "AI service not configured. Please set up OpenAI or Anthropic API keys.";
    console.error("❌ AI Provider Error:", error);
    throw new Error(error);
  }
  
  const { files, languages } = options;
  console.log(`📊 Processing ${files.length} files in languages: ${languages.join(", ")}`);

  // Focus on class definitions
  const classFiles = files.filter((f) => {
    const content = f.content.toLowerCase();
    return (
      content.includes("class ") ||
      content.includes("interface ") ||
      content.includes("def ") ||
      content.includes("function ")
    );
  });

  const sampleFiles = classFiles.slice(0, 15);

  const prompt = `You are a software architect. Analyze this codebase and create a VALID Mermaid class diagram showing the main classes and their relationships.

Languages: ${languages.join(", ")}

Code Files:
${sampleFiles.map((f) => `\n### ${f.path}\n\`\`\`\n${f.content.slice(0, 1000)}\n\`\`\``).join("\n")}

Create a Mermaid class diagram that shows:
1. Main classes/interfaces
2. Key attributes and methods (only the most important ones)
3. Relationships (inheritance, associations, dependencies)
4. Keep it focused - include only the 5-10 most important classes

IMPORTANT - Use ONLY valid Mermaid syntax:
- Class definition: "class ClassName"
- Interface: Use "<<interface>>" stereotype
- Attributes: "+publicAttr" or "-privateAttr"
- Methods: "+publicMethod()" or "-privateMethod()"
- Inheritance: "Parent <|-- Child"
- Association: "Class1 --> Class2"
- Composition: "Class1 *-- Class2"
- Aggregation: "Class1 o-- Class2"
- DO NOT use angle brackets like <interface> or </interface>

Example of valid syntax:
classDiagram
    class User {
        +string name
        +string email
        +login()
    }
    class Admin {
        +manageUsers()
    }
    User <|-- Admin

Return ONLY the Mermaid diagram code starting with "classDiagram". No explanations or markdown code blocks.`;

  // Use 4096 tokens for diagram generation to avoid truncation
  const result = await callAI(prompt, undefined, 4096, 0.3);
  let diagram = result || "classDiagram\n  class Error {\n    +message: string\n  }";
  
  // Clean up the response - remove markdown code blocks if present
  diagram = diagram.replace(/```mermaid\n?/g, "").replace(/```\n?/g, "").trim();
  
  console.log(`📋 Original diagram (${diagram.length} chars):`, diagram);
  
  // ONLY fix single angle brackets (invalid) to double angle brackets (valid)
  // Do NOT touch already-correct double angle brackets
  // This regex looks for <word> that is NOT preceded or followed by another </>
  diagram = diagram.replace(/(?<!<)<(interface|abstract|service|entity|enumeration)>(?!>)/gi, "<<$1>>");
  diagram = diagram.replace(/<\/(interface|abstract|service|entity|enumeration)>/gi, "");
  
  // Fix triple or more angle brackets to double (in case AI messed up)
  diagram = diagram.replace(/<<<+/g, "<<");
  diagram = diagram.replace(/>>>+/g, ">>");
  
  // Decode HTML entities that might have been generated by AI
  diagram = diagram.replace(/&lt;/g, "<");
  diagram = diagram.replace(/&gt;/g, ">");
  diagram = diagram.replace(/&amp;/g, "&");
  diagram = diagram.replace(/&quot;/g, '"');
  
  // Ensure it starts with classDiagram
  if (!diagram.startsWith("classDiagram")) {
    diagram = "classDiagram\n" + diagram;
  }
  
  // Check if diagram seems incomplete (ends with partial line or word)
  const lastLine = diagram.trim().split('\n').pop() || '';
  if (lastLine && !lastLine.match(/^[\s}]*$/) && lastLine.length < 50 && !lastLine.includes('-->') && !lastLine.includes('<|--')) {
    console.warn("⚠️ Diagram may be truncated. Last line:", lastLine);
  }

  console.log("✅ Final diagram:", diagram);
  return diagram;
}

// Chat with code - answer questions about the repository
export async function chatWithCode(options: ChatOptions): Promise<string> {
  if (!aiProvider) {
    throw new Error("AI service not configured. Please set up OpenAI or Anthropic API keys.");
  }

  const { repoName, files, languages, question, conversationHistory = [] } = options;

  // Create a summary of the codebase
  const codeContext = files.slice(0, 20).map(f => 
    `File: ${f.path}\n${f.content.slice(0, 2000)}`
  ).join('\n\n---\n\n');

  const systemPrompt = `You are a friendly code analysis assistant helping developers understand the "${repoName}" repository.

Repository Info:
- Languages: ${languages.join(", ")}
- Total files: ${files.length}

Context (showing first 20 files):
${codeContext}

IMPORTANT: Format your responses using this exact structure:

1. Start with a brief overview paragraph (2-3 sentences) explaining the main concept.

2. Break down the topic into numbered sections (1., 2., 3., etc.) for main topics.

3. Under each section:
   - Add a brief intro sentence
   - Use subsection headings (like "Method Name (methodName)")
   - Write simple, clear sentences - each point on its own line
   - Add blank lines between different points for readability

4. End with a "Summary" section that lists the key points as simple bullet points.

5. Use "In short" at the very end to provide a one-sentence conclusion.

Rules:
- ABSOLUTELY NO markdown symbols of any kind: no #, ##, ###, **, ***, *, \`\`\`, \`, -, etc.
- Use plain text ONLY
- Keep sentences simple and clear
- Reference code/file names naturally in sentences
- Add plenty of white space between sections
- Be friendly and conversational
- Do not use any formatting symbols at all - just regular text`;

  if (aiProvider === 'openai' && openai) {
    // Build conversation messages
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...conversationHistory.map(msg => ({
        role: msg.role,
        content: msg.content
      } as OpenAI.Chat.ChatCompletionMessageParam)),
      { role: "user", content: question }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      temperature: 0.7,
      max_tokens: 2000,
    });

    return response.choices[0].message.content || "I apologize, but I couldn't generate a response. Please try rephrasing your question.";
  } else if (aiProvider === 'anthropic' && anthropic) {
    // Convert conversation history to Anthropic format
    const anthropicMessages = [
      ...conversationHistory.map(msg => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content
      })),
      { role: 'user' as const, content: question }
    ];

    const response = await anthropic.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 2000,
      temperature: 0.7,
      system: systemPrompt,
      messages: anthropicMessages,
    });

    const content = response.content[0];
    return content.type === 'text' ? content.text : "I apologize, but I couldn't generate a response. Please try rephrasing your question.";
  }

  return "I apologize, but I couldn't generate a response. Please try rephrasing your question.";
}

// Helper function to detect language from file extension
export function detectLanguage(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() || "";
  const languageMap: Record<string, string> = {
    py: "python",
    js: "javascript",
    mjs: "javascript",
    cjs: "javascript",
    ts: "typescript",
    tsx: "typescript",
    java: "java",
    rb: "ruby",
    php: "php",
    go: "go",
    rs: "rust",
    c: "c",
    cpp: "cpp",
    cs: "csharp",
  };
  return languageMap[ext] || "unknown";
}
