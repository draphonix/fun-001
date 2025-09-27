import OpenAI from "openai";
import { db } from "../db";
import { vectorStore, document } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { auth } from "../lib/auth";
import { vectorStoreService } from "./vector-store";

const openai = new OpenAI({
	apiKey: process.env.OPENAI_API_KEY,
});

export interface RetrievalToolResult {
	type: "retrieval_result";
	results: Array<{
		content: string;
		documentName: string;
		documentId: string;
		score?: number;
	}>;
}

export interface RetrievalToolParams {
	query: string;
	topK?: number;
	userId: string;
}

export class RetrievalToolService {
	async searchUserDocuments(
		userId: string,
		query: string,
		topK: number = 5
	): Promise<RetrievalToolResult> {
		try {
			console.log("🔍 SEARCH USER DOCUMENTS called with userId:", userId, "query:", query, "topK:", topK);
			// Get user's vector store
			const userVectorStore = await db
				.select()
				.from(vectorStore)
				.where(eq(vectorStore.userId, userId))
				.limit(1);

			if (userVectorStore.length === 0) {
				console.log("❌ NO VECTOR STORE FOUND for userId:", userId);
				return {
					type: "retrieval_result",
					results: [],
				};
			}

			const openaiVectorStoreId = userVectorStore[0].openaiVectorStoreId;
			console.log("openaiVectorStoreId", openaiVectorStoreId)
			// Perform search using OpenAI's vector store
			const searchResults = await openai.vectorStores.search(openaiVectorStoreId, {
				query,
			});

			// Get document details for each result
			const results = [];
			for (const result of searchResults.data) {
				const documentRecord = await db
					.select()
					.from(document)
					.where(
						and(
							eq(document.openaiFileId, result.file_id),
							eq(document.userId, userId)
						)
					)
					.limit(1);

				if (documentRecord.length > 0) {
					results.push({
						content: Array.isArray(result.content) 
							? result.content.map(c => c.text || c).join(" ") 
							: (result.content || ""),
						documentName: documentRecord[0].name,
						documentId: documentRecord[0].id,
						score: result.score,
					});
				}
			}

			return {
				type: "retrieval_result",
				results,
			};
		} catch (error) {
			console.error("Error searching user documents:", error);
			return {
				type: "retrieval_result",
				results: [],
			};
		}
	}

	async getDocumentDetails(documentId: string, userId: string) {
		const [documentRecord] = await db
			.select()
			.from(document)
			.where(
				and(eq(document.id, documentId), eq(document.userId, userId))
			)
			.limit(1);

		return documentRecord;
	}

	async validateUserAccess(userId: string, headers: Headers): Promise<boolean> {
		try {
			const session = await auth.api.getSession({
				headers
			});

			return session?.user?.id === userId;
		} catch (error) {
			console.error("Error validating user access:", error);
			return false;
		}
	}

	// Tool definition for AI SDK
	getToolDefinition() {
		return {
			name: "retrieve_documents",
			description: "Search through user's uploaded documents to find relevant information based on their query",
			parameters: {
				type: "object" as const,
				properties: {
					query: {
						type: "string" as const,
						description: "The search query to find relevant information in documents",
					},
					topK: {
						type: "number" as const,
						description: "Maximum number of results to return (default: 5)",
						default: 5,
					},
				},
				required: ["query"] as const,
			},
		};
	}

	// Tool execution function
	async executeTool(
		params: RetrievalToolParams & { userId: string, headers: Headers }
	): Promise<RetrievalToolResult> {
		const { query, topK = 5, userId, headers } = params;

		// Validate user access
		const hasAccess = await this.validateUserAccess(userId, headers);
		if (!hasAccess) {
			throw new Error("Unauthorized access to documents");
		}

		return await this.searchUserDocuments(userId, query, topK);
	}
}

export const retrievalToolService = new RetrievalToolService();