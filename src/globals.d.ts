declare const __APP_VERSION__: string;
interface InvictusBridge {
  isElectron: true;
  secretGet(name: string): Promise<string | null>;
  secretSet(name: string, value: string | null): Promise<boolean>;
  secretAvailable(): Promise<boolean>;
  /** HTTP request executed in the main process. `{{SECRET:name}}` placeholders in headers/url are filled in main. */
  request(req: { id: string; url: string; method: string; headers: Record<string, string>; body?: string; bodyB64?: string; stream?: boolean }): Promise<{ status: number; text: string }>;
  onChunk(cb: (id: string, chunk: string) => void): () => void;
  savePdf(name: string): Promise<boolean>;
}
interface Window { invictus?: InvictusBridge; webkitSpeechRecognition?: any; SpeechRecognition?: any }
