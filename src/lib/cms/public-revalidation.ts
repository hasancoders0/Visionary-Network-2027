import { revalidatePath } from "next/cache";

export function withPublicRevalidation<A extends unknown[]>(handler: (...args: A) => Promise<Response | undefined>) {
  return async (...args: A) => {
    const response = await handler(...args) ?? Response.json({ error: "Request failed." }, { status: 500 });
    if (response.ok) {
      for (const path of ["/", "/services", "/products", "/tools", "/blogs", "/case-studies", "/service-areas", "/team"]) revalidatePath(path);
      for (const path of ["/services/[slug]", "/blogs/[slug]", "/team/[slug]"]) revalidatePath(path, "page");
    }
    return response;
  };
}
