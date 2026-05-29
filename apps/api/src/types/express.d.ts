declare module 'express' {
  export interface Request {
    headers: Record<string, string | string[] | undefined>;
  }

  export interface Response {
    status(code: number): this;
    json(body: unknown): this;
  }
}
