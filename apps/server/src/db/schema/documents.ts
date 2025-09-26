import { pgTable, text, timestamp, boolean, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const vectorStore = pgTable("vector_store", {
	id: text("id").primaryKey(),
	openaiVectorStoreId: text("openai_vector_store_id").notNull().unique(),
	name: text("name").notNull(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
});

export const document = pgTable("document", {
	id: uuid("id").primaryKey().defaultRandom(),
	name: text("name").notNull(),
	type: text("type").notNull(),
	size: text("size").notNull(),
	openaiFileId: text("openai_file_id").notNull().unique(),
	status: text("status").notNull().default("uploading"),
	description: text("description"),
	tags: text("tags").array(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	vectorStoreId: text("vector_store_id")
		.notNull()
		.references(() => vectorStore.id, { onDelete: "cascade" }),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
});