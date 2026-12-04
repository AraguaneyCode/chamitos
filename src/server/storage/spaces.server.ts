import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { assertValidKey, type StorageDriver } from "./types";

export type SpacesConfig = {
  endpoint: string;
  region: string;
  bucket: string;
  key: string;
  secret: string;
  cdnUrl: string;
};

/** Production driver: DigitalOcean Spaces (S3 API), public-read objects behind the CDN. */
export function createSpacesStorage(cfg: SpacesConfig): StorageDriver {
  const client = new S3Client({
    endpoint: cfg.endpoint,
    region: cfg.region,
    forcePathStyle: false,
    credentials: { accessKeyId: cfg.key, secretAccessKey: cfg.secret },
  });
  const publicUrl = (key: string) => `${cfg.cdnUrl.replace(/\/$/, "")}/${key}`;
  return {
    async presignPut(key, contentType) {
      assertValidKey(key);
      const cmd = new PutObjectCommand({
        Bucket: cfg.bucket,
        Key: key,
        ContentType: contentType,
        ACL: "public-read",
      });
      const uploadUrl = await getSignedUrl(client, cmd, { expiresIn: 600 });
      return { uploadUrl, publicUrl: publicUrl(key) };
    },
    async put(key, body, contentType) {
      assertValidKey(key);
      await client.send(
        new PutObjectCommand({
          Bucket: cfg.bucket,
          Key: key,
          Body: body,
          ContentType: contentType,
          ACL: "public-read",
        }),
      );
      return publicUrl(key);
    },
    async delete(key) {
      assertValidKey(key);
      await client.send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
    },
  };
}
