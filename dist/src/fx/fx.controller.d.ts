import { FxService } from './fx.service';
export declare class FxController {
    private readonly fxService;
    constructor(fxService: FxService);
    getRates(base?: string): Promise<{
        base: string;
        rates: Record<string, number>;
        source: string;
    }>;
    getPair(from: string, to: string): Promise<{
        from: string;
        to: string;
        rate: number;
    }>;
    getSupportedCurrencies(): {
        currencies: string[];
    };
}
