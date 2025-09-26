import { NextRequest, NextResponse } from "next/server";
import { vectorStoreService } from "@/lib/vector-store";
import { auth } from "@/lib/auth";

export async function POST(request: NextRequest) {
	try {
		const session = await auth.api.getSession({ headers: request.headers });
		
		if (!session?.user?.id) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const formData = await request.formData();
		const file = formData.get("file") as File;

		if (!file) {
			return NextResponse.json({ error: "No file provided" }, { status: 400 });
		}

		const allowedTypes = [
			"text/csv",
			"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
			"application/vnd.ms-excel",
			"application/json",
			"text/plain",
			"application/pdf",
			"text/markdown",
		];

		if (!allowedTypes.includes(file.type)) {
			return NextResponse.json(
				{ error: "File type not supported" },
				{ status: 400 }
			);
		}

		const maxSize = 10 * 1024 * 1024; // 10MB
		if (file.size > maxSize) {
			return NextResponse.json(
				{ error: "File size exceeds 10MB limit" },
				{ status: 400 }
			);
		}

		const result = await vectorStoreService.uploadDocumentToVectorStore(
			session.user.id,
			file
		);

		return NextResponse.json(result);
	} catch (error) {
		console.error("Upload error:", error);
		return NextResponse.json(
			{ error: "Failed to upload document" },
			{ status: 500 }
		);
	}
}