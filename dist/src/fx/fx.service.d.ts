import { ConfigService } from '@nestjs/config';
import { Cache } from 'cache-manager';
export declare class FxService {
    private readonly config;
    private readonly cache;
    private readonly logger;
    constructor(config: ConfigService, cache: Cache);
    getRate(from: string, to: string): Promise<number>;
    private fetchRateFromApi;
    private getFallbackRate;
    getAllRates(base?: string): Promise<Record<string, number>>;
    getSupportedCurrencies(): string[];
}
