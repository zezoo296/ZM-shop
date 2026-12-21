// Inside Docker, the frontend's "localhost" is the frontend container itself.
// Server Components must use the Compose service name from API_URL instead.
const serverApiUrl =
  typeof window === "undefined" ? process.env.API_URL : undefined;

export const API_BASE_URL =
  serverApiUrl ||
  (process.env.NODE_ENV === "production"
    ? `${process.env.NEXT_PUBLIC_API_URL}/api/v1`
    : `${process.env.NEXT_PUBLIC_LOCAL_URL}/api/v1`);

export const IMAGES_BASE_URL =
  process.env.NODE_ENV === "development"
    ? process.env.NEXT_PUBLIC_IMAGES_URL
    : `${process.env.NEXT_PUBLIC_API_URL}/images`;
