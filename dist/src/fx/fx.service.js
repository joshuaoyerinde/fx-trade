"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var FxService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.FxService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const cache_manager_1 = require("@nestjs/cache-manager");
const common_2 = require("@nestjs/common");
const axios_1 = require("axios");
const SUPPORTED_CURRENCIES = ['NGN', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'CNY', 'ZAR'];
let FxService = FxService_1 = class FxService {
    constructor(config, cache) {
        this.config = config;
        this.cache = cache;
        this.logger = new common_1.Logger(FxService_1.name);
    }
    async getRate(from, to) {
        const cacheKey = `fx_rate:${from}:${to}`;
        const cached = await this.cache.get(cacheKey);
        if (cached) {
            this.logger.debug(`Cache hit for ${from}→${to}: ${cached}`);
            return cached;
        }
        const rate = await this.fetchRateFromApi(from, to);
        const ttl = this.config.get('FX_CACHE_TTL', 600);
        await this.cache.set(cacheKey, rate, ttl * 1000);
        return rate;
    }
    async fetchRateFromApi(from, to) {
        const apiKey = this.config.get('FX_API_KEY');
        const baseUrl = this.config.get('FX_API_URL', 'https://v6.exchangerate-api.com/v6');
        try {
            const url = `${baseUrl}/${apiKey}/pair/${from}/${to}`;
            const response = await axios_1.default.get(url, { timeout: 5000 });
            if (response.data?.result === 'success') {
                const rate = response.data.conversion_rate;
                this.logger.log(`Fetched live rate ${from}→${to}: ${rate}`);
                return rate;
            }
            throw new Error(`API error: ${response.data?.['error-type']}`);
        }
        catch (error) {
            this.logger.warn(`FX API failed for ${from}→${to}: ${error.message}. Using fallback.`);
            return this.getFallbackRate(from, to);
        }
    }
    getFallbackRate(from, to) {
        const fallbackRatesInUSD = {
            USD: 1,
            NGN: 1600,
            EUR: 0.92,
            GBP: 0.79,
            CAD: 1.36,
            AUD: 1.53,
            JPY: 149.5,
            CHF: 0.90,
            CNY: 7.24,
            ZAR: 18.6,
        };
        const fromRate = fallbackRatesInUSD[from];
        const toRate = fallbackRatesInUSD[to];
        if (!fromRate || !toRate) {
            throw new common_1.InternalServerErrorException(`Unsupported currency pair: ${from}/${to}`);
        }
        return toRate / fromRate;
    }
    async getAllRates(base = 'NGN') {
        const cacheKey = `fx_all_rates:${base}`;
        const cached = await this.cache.get(cacheKey);
        if (cached)
            return cached;
        const apiKey = this.config.get('FX_API_KEY');
        const baseUrl = this.config.get('FX_API_URL', 'https://v6.exchangerate-api.com/v6');
        try {
            const url = `${baseUrl}/${apiKey}/latest/${base}`;
            const response = await axios_1.default.get(url, { timeout: 5000 });
            if (response.data?.result === 'success') {
                const allRates = response.data.conversion_rates;
                const filtered = {};
                for (const currency of SUPPORTED_CURRENCIES) {
                    if (allRates[currency])
                        filtered[currency] = allRates[currency];
                }
                const ttl = this.config.get('FX_CACHE_TTL', 600);
                await this.cache.set(cacheKey, filtered, ttl * 1000);
                return filtered;
            }
            throw new Error(`API error: ${response.data?.['error-type']}`);
        }
        catch (error) {
            this.logger.warn(`getAllRates failed: ${error.message}. Using fallback.`);
            const result = {};
            for (const currency of SUPPORTED_CURRENCIES) {
                result[currency] = this.getFallbackRate(base, currency);
            }
            return result;
        }
    }
    getSupportedCurrencies() {
        return SUPPORTED_CURRENCIES;
    }
};
exports.FxService = FxService;
exports.FxService = FxService = FxService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_2.Inject)(cache_manager_1.CACHE_MANAGER)),
    __metadata("design:paramtypes", [config_1.ConfigService, Object])
], FxService);
//# sourceMappingURL=fx.service.js.map