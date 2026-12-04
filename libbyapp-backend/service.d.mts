export declare const enum placeholder {}
declare interface SecretBoxLike {
  expose(): string;
}
declare interface ComposerService {
  load(): { db: { url: string; connection: unknown; client: any; clientWith(options?: any): any } };
  input(): { frontendOrigin: string; jwtAccessSecret: SecretBoxLike };
  port(): number;
  run(address: string, boot: () => Promise<unknown>, inputDocument?: unknown): Promise<unknown>;
}
declare const service: ComposerService;
export default service;
