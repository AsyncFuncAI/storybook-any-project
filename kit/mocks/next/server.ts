// next/headers, next/cache, next/server: a visitor with nothing in their pockets.
const jar = { get: () => undefined, getAll: () => [], has: () => false, set() {}, delete() {}, toString: () => "" };
export const cookies = async () => jar, headers = async () => new Headers(), draftMode = async () => ({ isEnabled: false });
export const revalidatePath = () => {}, revalidateTag = () => {}, unstable_cache = (f: unknown) => f, unstable_noStore = () => {};
export const NextResponse = { json: (b: unknown) => Response.json(b), redirect: () => new Response(null), next: () => new Response(null) };
