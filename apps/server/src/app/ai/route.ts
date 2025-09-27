import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { streamText, type UIMessage, convertToModelMessages, stepCountIs } from "ai";
import { auth } from "@/lib/auth";
import { retrievalToolService } from "@/lib/retrieval-tool";
import { z } from "zod";

export const maxDuration = 30;

export async function POST(req: Request) {
	console.log("🚀 AI ROUTE HIT");
	const { messages }: { messages: UIMessage[] } = await req.json();
	console.log("📨 MESSAGES RECEIVED:", messages.length);

	// Get user session for tool access
	const session = await auth.api.getSession({ headers: req.headers });
	if (!session?.user?.id) {
		return new Response("Unauthorized", { status: 401 });
	}
	const userId = session.user.id;
	console.log("👤 USER ID:", userId);
	console.log("🔑 SESSION:", session);
	console.log("📋 HEADERS:", Object.fromEntries(req.headers.entries()));

	const result = streamText({
		model: openai("gpt-5-nano-2025-08-07"),
		messages: convertToModelMessages(messages),
		tools: {
			retrieve_documents: {
				description: "Search through user's uploaded documents to find relevant information",
				inputSchema: z.object({
					query: z.string().describe("The search query to find relevant information in documents"),
					topK: z.number().default(5).describe("Maximum number of results to return (default: 5)"),
				}),
				execute: async ({ query, topK = 5 }) => {
					console.log("🔍 RETRIEVAL TOOL CALLED with query:", query, "topK:", topK, "userId:", userId);
					return await retrievalToolService.executeTool({
						query,
						topK,
						userId,
						headers: req.headers,
					});
				},
			},
		},
		system: `You are a helpful assistant with access to the user's uploaded documents. 

CRITICAL WORKFLOW:
1. When users ask questions that might be answered by their documents, you MUST use the retrieve_documents tool to search for relevant information first
2. AFTER the tool completes and you receive the results, you MUST provide a comprehensive, well-formatted answer that synthesizes the retrieved information
3. NEVER just show the raw tool results - always provide a thoughtful, formatted response

IMPORTANT: After retrieving document information, you MUST provide a comprehensive, well-formatted answer that:
1. Synthesizes the retrieved information into a coherent response
2. Cites the document name when using specific information from it  
3. Organizes the information in a clear, readable format with appropriate structure (use markdown formatting, headers, bullet points, etc.)
4. Provides context and explanations, not just raw document chunks
5. If no relevant information is found, clearly state this and offer to help with other topics
6. Always prioritize retrieved document information over general knowledge

YOUR RESPONSE FORMAT:
- Start with a brief summary of what you found
- Present the information in a well-structured format using markdown
- Include specific details from the documents with proper citations
- End with a helpful conclusion or next steps

Example format:
"Based on your documents, I found information about [topic]:

## Key Points
- [Point 1 from documents]
- [Point 2 from documents]

## Details
[Detailed explanation with proper formatting and citations]

The user's documents contain their personal files and data that they've uploaded for reference.`,
		toolChoice: "auto",
		toolCallStreaming: true,
		stopWhen: stepCountIs(2),
	});

	return result.toUIMessageStreamResponse();
}
