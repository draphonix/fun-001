"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Search, FileText, AlertCircle, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";

interface DocumentRetrievalPartProps {
	part: any;
}

export function DocumentRetrievalPart({ part }: DocumentRetrievalPartProps) {
	// The part should have type "tool-retrieve_documents" and state
	const { state, input, output, errorText, type } = part;

	// Debug logging
	console.log("DocumentRetrievalPart received:", { type, state, input, output, errorText });

	const getScoreLabel = (score?: number) => {
		if (typeof score !== "number") return undefined;
		const percent = Math.max(0, Math.min(100, Math.round(score * 100)));
		return `${percent}% match`;
	};

	const getExcerpt = (content?: string) => {
		if (!content) return null;
		const normalized = content.replace(/\s+/g, " ").trim();
		if (!normalized) return null;
		const maxLength = 180;
		return normalized.length > maxLength
			? `${normalized.slice(0, maxLength)}...`
			: normalized;
	};

	const renderContent = () => {
		switch (state) {
			case "input-streaming":
				return (
					<div className="flex items-center space-x-2 text-sm text-muted-foreground">
						<Loader2 className="h-4 w-4 animate-spin" />
						<span>Searching documents...</span>
					</div>
				);

			case "input-available":
				return (
					<div className="space-y-2">
						<div className="flex items-center space-x-2 text-sm text-muted-foreground">
							<Search className="h-4 w-4" />
							<span>Searching for: "{input.query}"</span>
						</div>
						<div className="flex items-center space-x-2 text-xs text-muted-foreground">
							<FileText className="h-3 w-3" />
							<span>Top {input.topK || 5} results</span>
						</div>
					</div>
				);

			case "output-available": {
				const hasResults = Array.isArray(output.results) && output.results.length > 0;
				return (
					<div className="space-y-3">
						<div className="flex items-center space-x-2 text-sm text-green-600">
							<CheckCircle className="h-4 w-4" />
							<span>
								{hasResults
									? `Using ${output.results.length} document${output.results.length > 1 ? "s" : ""} to craft the answer`
									: "No relevant documents were found"}
							</span>
						</div>
						{hasResults && (
							<div className="space-y-2">
								{output.results.map((result: any, index: number) => {
									const excerpt = getExcerpt(result.content);
									const scoreLabel = getScoreLabel(result.score);
									return (
										<Card key={index} className="border-l-4 border-l-blue-500">
											<CardHeader className="pb-2">
												<CardTitle className="text-sm flex items-center justify-between">
													<span className="flex items-center space-x-2">
														<FileText className="h-4 w-4 text-blue-500" />
														<span className="truncate" title={result.documentName}>
															{result.documentName}
														</span>
													</span>
													{scoreLabel && (
														<Badge variant="secondary" className="text-xs whitespace-nowrap">
															{scoreLabel}
														</Badge>
													)}
												</CardTitle>
											</CardHeader>
											<CardContent className="pt-0">
												{excerpt && (
													<div className="text-xs text-muted-foreground">
														{excerpt}
													</div>
												)}
											</CardContent>
										</Card>
									);
								})}
								<p className="text-xs text-muted-foreground">
									The assistant will synthesize these sources into a final answer.
								</p>
							</div>
						)}
					</div>
				);
			}

			case "output-error":
				return (
					<div className="flex items-center space-x-2 text-sm text-red-600">
						<AlertCircle className="h-4 w-4" />
						<span>Error: {errorText || "Failed to retrieve documents"}</span>
					</div>
				);

			default:
				return null;
		}
	};

	return (
		<div
			className={cn(
				"border rounded-lg p-3 bg-muted/50",
				state === "output-available" && "border-green-200 bg-green-50/50",
				state === "output-error" && "border-red-200 bg-red-50/50"
			)}
		>
			<div className="flex items-center space-x-2 mb-2">
				<Badge variant="outline" className="text-xs">
					Document Search
				</Badge>
			</div>
			{renderContent()}
		</div>
	);
}
