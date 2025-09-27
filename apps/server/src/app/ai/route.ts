import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { streamText, type UIMessage, convertToModelMessages } from "ai";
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
		tools: userId
			? {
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
							headers: req.headers
						});
					},
				},
			  }
			: undefined,
		system: `You are a helpful assistant with access to the user's uploaded documents. 

When the user asks questions that might be answered by their documents, use the retrieve_documents tool to search for relevant information.

When you retrieve information from documents:
1. Cite the document name when using information from it
2. Be specific about what information you found
3. If no relevant information is found, let the user know
4. Always prioritize retrieved document information over general knowledge

The user's documents contain their personal files and data that they've uploaded for reference.`,
		toolChoice: "auto",
	});

	return result.toUIMessageStreamResponse();
}
