import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadObjectCommand, ListObjectsV2Command } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { env } from './env';

/**
 * Initialize the S3 client for Cloudflare R2
 * All credentials are loaded from environment variables (KERNEL constraint)
 */
const r2Client = new S3Client({
    region: 'auto',
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
    },
});

export function getR2Client() {
    return r2Client;
}

/**
 * Generate a presigned URL for uploading a file to R2
 * @param key - The R2 object key (path)
 * @param contentType - MIME type of the file
 * @param expiresIn - URL expiration time in seconds (default: 15 minutes)
 */
export async function generateUploadPresignedUrl(
    key: string,
    contentType: string,
    expiresIn: number = 900
): Promise<string> {
    const command = new PutObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
        ContentType: contentType,
    });

    const url = await getSignedUrl(r2Client, command, { expiresIn });
    return url;
}

/**
 * Generate a presigned URL for downloading a file from R2
 * @param key - The R2 object key (path)
 * @param expiresIn - URL expiration time in seconds (default: 1 hour)
 */
export async function generateDownloadPresignedUrl(
    key: string,
    expiresIn: number = 3600
): Promise<string> {
    const command = new GetObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
    });

    const url = await getSignedUrl(r2Client, command, { expiresIn });
    return url;
}

/**
 * Delete a file from R2
 * @param key - The R2 object key (path)
 */
export async function deleteFile(key: string): Promise<void> {
    const command = new DeleteObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
    });

    await r2Client.send(command);
}

/**
 * Get metadata about an object in R2
 * @param key - The R2 object key (path)
 * @returns Object metadata including size and content type
 */
export async function getObjectMetadata(key: string) {
    const command = new HeadObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
    });

    const response = await r2Client.send(command);

    return {
        size: response.ContentLength || 0,
        contentType: response.ContentType || 'application/octet-stream',
        lastModified: response.LastModified,
    };
}

/**
 * Generate a unique R2 key for a file
 * Format: workspaces/{workspaceId}/files/{uuid}-{filename}
 */
export function generateR2Key(workspaceId: string | null, filename: string, userId: string): string {
    const uuid = crypto.randomUUID();
    // Sanitize filename to prevent path traversal
    const sanitizedFilename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');

    if (!workspaceId) {
        return `users/${userId}/files/${uuid}-${sanitizedFilename}`;
    }

    return `workspaces/${workspaceId}/files/${uuid}-${sanitizedFilename}`;
}

/**
 * List all keys in the R2 bucket
 * WARNING: This can be expensive for very large buckets. Use with caution.
 */
export async function listKeys(prefix?: string): Promise<string[]> {
    const keys: string[] = [];
    let continuationToken: string | undefined;

    do {
        const command = new ListObjectsV2Command({
            Bucket: env.R2_BUCKET_NAME,
            Prefix: prefix,
            ContinuationToken: continuationToken,
        });

        const response = await r2Client.send(command);

        if (response.Contents) {
            response.Contents.forEach((item) => {
                if (item.Key) {
                    keys.push(item.Key);
                }
            });
        }

        continuationToken = response.NextContinuationToken;
    } while (continuationToken);

    return keys;
}
