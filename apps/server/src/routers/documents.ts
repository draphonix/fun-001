import { protectedProcedure } from "../lib/orpc";
import { vectorStoreService } from "@/lib/vector-store";
import * as z from "zod";

export const documentsRouter = {
	upload: protectedProcedure
		.input(
			z.object({
				file: z.instanceof(File).refine(
					(file) => [
						"text/csv",
						"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
						"application/vnd.ms-excel",
						"application/json",
						"text/plain",
						"application/pdf",
						"text/markdown",
					].includes(file.type),
					{
						message: "Invalid file type. Supported types: CSV, Excel, JSON, TXT, PDF, Markdown",
					}
				),
			})
		)
		.output(
			z.object({
				documentId: z.string(),
				status: z.string(),
			})
		)
		.handler(async ({ input, context }) => {
			const result = await vectorStoreService.uploadDocumentToVectorStore(
				context.session.user.id,
				input.file
			);
			return result;
		}),

	list: protectedProcedure
		.output(
			z.object({
				documents: z.array(
					z.object({
						id: z.string(),
						name: z.string(),
						type: z.string(),
						size: z.string(),
						uploadDate: z.string(),
						status: z.enum(["uploaded", "processing", "error"]),
					})
				),
			})
		)
		.handler(async ({ context }) => {
			const documents = await vectorStoreService.listUserDocuments(
				context.session.user.id
			);
			return { documents };
		}),

	delete: protectedProcedure
		.input(
			z.object({
				id: z.string(),
			})
		)
		.handler(async ({ input, context }) => {
			await vectorStoreService.deleteDocument(
				input.id,
				context.session.user.id
			);
			return { success: true };
		}),
};