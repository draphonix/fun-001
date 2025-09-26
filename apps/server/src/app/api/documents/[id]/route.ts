import { NextRequest, NextResponse } from "next/server";
import { vectorStoreService } from "@/lib/vector-store";
import { auth } from "@/lib/auth";

export async function DELETE(
	request: NextRequest,
	{ params }: { params: Promise<{ id: string }> }
) {
	try {
		const session = await auth.api.getSession({ headers: request.headers });
		
		if (!session?.user?.id) {
			return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
		}

		const { id: documentId } = await params;

		await vectorStoreService.deleteDocument(documentId, session.user.id);

		return NextResponse.json({ success: true });
	} catch (error) {
		console.error("Delete error:", error);
		return NextResponse.json(
			{ error: "Failed to delete document" },
			{ status: 500 }
		);
	}
}