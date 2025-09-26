"use client";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { useQuery } from "@tanstack/react-query";
import { orpc } from "@/utils/orpc";

export default function Dashboard({
	session,
}: {
	session: typeof authClient.$Infer.Session;
}) {
	const privateData = useQuery((orpc as any).privateData.queryOptions());

	return (
		<>
			<p>API: {(privateData.data as any)?.message}</p>
		</>
	);
}
