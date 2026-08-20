export interface PutObjectInput {
  key: string;
  contentType: string;
  body: Buffer;
}

export interface StorageProvider {
  putObject(input: PutObjectInput): Promise<{ key: string; path: string }>;
}
