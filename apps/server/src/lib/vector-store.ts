import OpenAI from "openai";
import { db } from "../db";
import { vectorStore, document, user } from "../db/schema";
import { eq, and } from "drizzle-orm";
import { auth } from "../lib/auth";

const openai = new OpenAI({
	apiKey: process.env.OPENAI_API_KEY,
});

export interface VectorStoreService {
	createUserVectorStore(userId: string): Promise<string>;
	getUserVectorStore(userId: string): Promise<string | null>;
	uploadDocumentToVectorStore(
		userId: string,
		file: File
	): Promise<{ documentId: string; status: string }>;
	deleteDocument(documentId: string, userId: string): Promise<void>;
	listUserDocuments(userId: string): Promise<any[]>;
}

export class OpenAIVectorStoreService implements VectorStoreService {
	async createUserVectorStore(userId: string): Promise<string> {
		try {
			const vectorStoreResponse = await openai.vectorStores.create({
				name: `User ${userId} Documents`,
			});

			const [newVectorStore] = await db
				.insert(vectorStore)
				.values({
					id: crypto.randomUUID(),
					openaiVectorStoreId: vectorStoreResponse.id,
					name: vectorStoreResponse.name,
					userId,
					createdAt: new Date(),
					updatedAt: new Date(),
				})
				.returning();

			return newVectorStore.id;
		} catch (error) {
			console.error("Error creating vector store:", error);
			throw new Error("Failed to create vector store");
		}
	}

	async getUserVectorStore(userId: string): Promise<string | null> {
		const userVectorStore = await db
			.select()
			.from(vectorStore)
			.where(eq(vectorStore.userId, userId))
			.limit(1);

		return userVectorStore[0]?.id || null;
	}

	async uploadDocumentToVectorStore(
		userId: string,
		file: File
	): Promise<{ documentId: string; status: string }> {
		try {
			let vectorStoreId = await this.getUserVectorStore(userId);
			
			if (!vectorStoreId) {
				vectorStoreId = await this.createUserVectorStore(userId);
			}

			const openaiFile = await openai.files.create({
				file: file,
				purpose: "assistants",
			});

			const [newDocument] = await db
				.insert(document)
				.values({
					name: file.name,
					type: file.type,
					size: this.formatFileSize(file.size),
					openaiFileId: openaiFile.id,
					status: "processing",
					description: `Uploaded file: ${file.name}`,
					tags: [file.type.split("/")[1] || "unknown"],
					userId,
					vectorStoreId,
					createdAt: new Date(),
					updatedAt: new Date(),
				})
				.returning();

			const vectorStoreData = await db
				.select()
				.from(vectorStore)
				.where(eq(vectorStore.id, vectorStoreId))
				.limit(1);

			if (vectorStoreData.length > 0) {
				await openai.vectorStores.files.create(
					vectorStoreData[0].openaiVectorStoreId,
					{
						file_id: openaiFile.id,
					}
				);
			}

			await db
				.update(document)
				.set({ status: "uploaded", updatedAt: new Date() })
				.where(eq(document.id, newDocument.id));

			return { documentId: newDocument.id, status: "uploaded" };
		} catch (error) {
			console.error("Error uploading document:", error);
			throw new Error("Failed to upload document");
		}
	}

	async deleteDocument(documentId: string, userId: string): Promise<void> {
		try {
			const [docToDelete] = await db
				.select()
				.from(document)
				.where(and(eq(document.id, documentId), eq(document.userId, userId)))
				.limit(1);

			if (!docToDelete) {
				throw new Error("Document not found");
			}

			await openai.files.del(docToDelete.openaiFileId);

			await db
				.delete(document)
				.where(and(eq(document.id, documentId), eq(document.userId, userId)));
		} catch (error) {
			console.error("Error deleting document:", error);
			throw new Error("Failed to delete document");
		}
	}

	async listUserDocuments(userId: string): Promise<any[]> {
		const documents = await db
			.select({
				id: document.id,
				name: document.name,
				type: document.type,
				size: document.size,
				status: document.status,
				description: document.description,
				tags: document.tags,
				uploadDate: document.createdAt,
			})
			.from(document)
			.where(eq(document.userId, userId))
			.orderBy(document.createdAt);

		return documents.map(doc => ({
			...doc,
			uploadDate: doc.uploadDate.toISOString().split("T")[0],
		}));
	}

	private formatFileSize(bytes: number): string {
		if (bytes === 0) return "0 Bytes";
		const k = 1024;
		const sizes = ["Bytes", "KB", "MB", "GB"];
		const i = Math.floor(Math.log(bytes) / Math.log(k));
		return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
	}
}

export const vectorStoreService = new OpenAIVectorStoreService();