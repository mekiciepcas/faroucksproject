import ky, { type KyInstance, type Options } from 'ky';

export type TokenProvider = () => string | null | Promise<string | null>;

export interface SdkOptions {
  baseUrl: string;
  getAccessToken?: TokenProvider;
  onUnauthorized?: () => void;
  defaultLocale?: 'fr' | 'en' | 'tr';
}

export class AlumniClient {
  readonly http: KyInstance;
  readonly options: SdkOptions;

  constructor(options: SdkOptions) {
    this.options = options;
    this.http = ky.create({
      prefixUrl: options.baseUrl.replace(/\/+$/, ''),
      timeout: 20_000,
      retry: { limit: 1, methods: ['get'] },
      hooks: {
        beforeRequest: [
          async (request) => {
            const token = await options.getAccessToken?.();
            if (token) request.headers.set('Authorization', `Bearer ${token}`);
            if (options.defaultLocale)
              request.headers.set('Accept-Language', options.defaultLocale);
          },
        ],
        afterResponse: [
          async (_req, _opts, response) => {
            if (response.status === 401) options.onUnauthorized?.();
            return response;
          },
        ],
      },
    });
  }

  request<T>(path: string, init?: Options): Promise<T> {
    return this.http(path.replace(/^\/+/, ''), init).json<T>();
  }
}

export function createClient(options: SdkOptions): AlumniClient {
  return new AlumniClient(options);
}
