"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { Send } from "lucide-react";
import { Response } from "@/components/response";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DocumentRetrievalPart } from "@/components/document-retrieval-part";

export default function AIPage() {
	const [input, setInput] = useState("");
	const { messages, sendMessage } = useChat({
		transport: new DefaultChatTransport({
			api: `${process.env.NEXT_PUBLIC_SERVER_URL}/ai`,
			credentials: "include", // ensure Better Auth session cookie is forwarded
		}),
		onToolCall: ({ toolCall }) => {
			console.log("🔧 Tool call received:", toolCall);
		},
		onFinish: (message) => {
			console.log("✅ Message finished:", message);
		},
		onError: (error) => {
			console.error("❌ Chat error:", error);
		},
	});

	const messagesEndRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		console.log("📝 Messages updated:", messages);
		// Log detailed message part information
		messages.forEach((message, index) => {
			console.log(`📨 Message ${index} (role: ${message.role}):`, message);
			if (message.parts) {
				message.parts.forEach((part, partIndex) => {
					console.log(`  🧩 Part ${partIndex}:`, {
						type: part.type,
						state: (part as any).state,
						text: part.type === 'text' ? part.text : undefined,
						toolName: (part as any).toolName,
						hasOutput: !!(part as any).output,
						hasInput: !!(part as any).input
					});
				});
			}
		});
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	}, [messages]);

	const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault();
		const text = input.trim();
		if (!text) return;
		sendMessage({ text });
		setInput("");
	};

	return (
		<div className="grid grid-rows-[1fr_auto] overflow-hidden w-full mx-auto p-4">
			<div className="overflow-y-auto space-y-4 pb-4">
				{messages.length === 0 ? (
					<div className="text-center text-muted-foreground mt-8">
						Ask me anything to get started!
					</div>
				) : (
					messages.map((message) => (
						<div
							key={message.id}
							className={`p-3 rounded-lg ${
								message.role === "user"
									? "bg-primary/10 ml-8"
									: "bg-secondary/20 mr-8"
							}`}
						>
							<p className="text-sm font-semibold mb-1">
								{message.role === "user" ? "You" : "AI Assistant"}
							</p>
							{message.parts?.map((part, index) => {
								console.log("🧩 Part type:", part.type, "Part:", part);
								
								// Handle text parts
								if (part.type === "text") {
									return <Response key={index}>{part.text}</Response>;
								}
								
								// Handle tool call parts - use the specific tool type pattern
								if (part.type === "tool-retrieve_documents") {
									console.log("🛠️ Document retrieval tool part detected:", part);
									return <DocumentRetrievalPart key={index} part={part} />;
								}
								
								return null;
							})}
						</div>
					))
				)}
				<div ref={messagesEndRef} />
			</div>

			<form
				onSubmit={handleSubmit}
				className="w-full flex items-center space-x-2 pt-2 border-t"
			>
				<Input
					name="prompt"
					value={input}
					onChange={(e) => setInput(e.target.value)}
					placeholder="Type your message..."
					className="flex-1"
					autoComplete="off"
					autoFocus
				/>
				<Button type="submit" size="icon">
					<Send size={18} />
				</Button>
			</form>
		</div>
	);
}
