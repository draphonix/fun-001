import { NextRequest, NextResponse } from "next/server";
import { vectorStoreService } from "@/lib/vector-store";
import { auth } from "@/lib/auth";

export async function GET(request: NextRequest) {
	try {
		const session = await auth.api.getSession({ headers: request.headers });
		
		if (!session?.user?.id) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const documents = await vectorStoreService.listUserDocuments(session.user.id);

		return NextResponse.json({ documents });
	} catch (error) {
		console.error("Error fetching documents:", error);
		return NextResponse.json(
			{ error: "Failed to fetch documents" },
			{ status: 500 }
		);
	}
}