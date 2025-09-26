import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import { createTanstackQueryUtils } from "@orpc/tanstack-query";
import { QueryCache, QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
// Define client types inline to avoid server dependency during build
// These should match the server-side router types
type AppRouter = {
	healthCheck: {
		input: undefined;
		output: string;
	};
	privateData: {
		input: undefined;
		output: {
			message: string;
			user: {
				id: string;
				email: string;
				name?: string;
			} | null;
		};
	};
	documents: {
		upload: {
			input: {
				file: File;
			};
			output: {
				documentId: string;
				status: string;
			};
		};
		list: {
			input: undefined;
			output: {
				documents: Array<{
					id: string;
					name: string;
					type: string;
					size: string;
					uploadDate: string;
					status: "uploaded" | "processing" | "error";
				}>;
			};
		};
		delete: {
			input: {
				id: string;
			};
			output: {
				success: boolean;
			};
		};
	};
};

// We'll use any for the client type for now to avoid import issues
export type AppRouterClient = any;

export const queryClient = new QueryClient({
	queryCache: new QueryCache({
		onError: (error) => {
			toast.error(`Error: ${error.message}`, {
				action: {
					label: "retry",
					onClick: () => {
						queryClient.invalidateQueries();
					},
				},
			});
		},
	}),
});

export const link = new RPCLink({
	url: `${process.env.NEXT_PUBLIC_SERVER_URL}/rpc`,
	fetch(url, options) {
		return fetch(url, {
			...options,
			credentials: "include",
		});
	},
	headers: async () => {
		if (typeof window !== "undefined") {
			return {};
		}

		const { headers } = await import("next/headers");
		return Object.fromEntries(await headers());
	},
});

export const client: AppRouterClient = createORPCClient(link);

export const orpc = createTanstackQueryUtils(client);
