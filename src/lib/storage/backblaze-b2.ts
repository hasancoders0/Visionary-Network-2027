import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

let cachedClient: S3Client | undefined;

function configuration() {
  const endpoint = process.env.B2_ENDPOINT;
  const region = process.env.B2_REGION;
  const bucket = process.env.B2_BUCKET_NAME;
  const accessKeyId = process.env.B2_KEY_ID;
  const secretAccessKey = process.env.B2_APPLICATION_KEY;
  if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) {
    throw new Error("Backblaze B2 is not configured. Add the B2 settings to the app server environment.");
  }
  return { endpoint, region, bucket, accessKeyId, secretAccessKey };
}

function client() {
  if (cachedClient) return cachedClient;
  const { endpoint, region, accessKeyId, secretAccessKey } = configuration();
  cachedClient = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
  });
  return cachedClient;
}

export async function putWorkScreenshot(key: string, body: Uint8Array, contentType: string) {
  const { bucket } = configuration();
  await client().send(new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType,
    CacheControl: "private, max-age=0, no-store",
  }));
}

export async function deleteWorkScreenshot(key: string) {
  const { bucket } = configuration();
  await client().send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}

export async function signWorkScreenshot(key: string) {
  const { bucket } = configuration();
  return getSignedUrl(client(), new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 60 * 60 });
}

