import { Injectable, Logger, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject } from '@nestjs/common';
import { Cache } from 'cache-manager';
import axios from 'axios';

const SUPPORTED_CURRENCIES = ['NGN', 'USD', 'EUR', 'GBP', 'CAD', 'AUD', 'JPY', 'CHF', 'CNY', 'ZAR'];

@Injectable()
export class FxService {
  private readonly logger = new Logger(FxService.name);

  constructor(
    private readonly config: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async getRate(from: string, to: string): Promise<number> {
    const cacheKey = `fx_rate:${from}:${to}`;
    const cached = await this.cache.get<number>(cacheKey);
    if (cached) {
      this.logger.debug(`Cache hit for ${from}→${to}: ${cached}`);
      return cached;
    }

    const rate = await this.fetchRateFromApi(from, to);

    const ttl = this.config.get<number>('FX_CACHE_TTL', 600); // 10 min default
    await this.cache.set(cacheKey, rate, ttl * 1000);

    return rate;
  }

  private async fetchRateFromApi(from: string, to: string): Promise<number> {
    const apiKey = this.config.get<string>('FX_API_KEY');
    const baseUrl = this.config.get<string>('FX_API_URL', 'https://v6.exchangerate-api.com/v6');

    try {
      const url = `${baseUrl}/${apiKey}/pair/${from}/${to}`;
      const response = await axios.get(url, { timeout: 5000 });

      if (response.data?.result === 'success') {
        const rate = response.data.conversion_rate;
        this.logger.log(`Fetched live rate ${from}→${to}: ${rate}`);
        return rate;
      }

      throw new Error(`API error: ${response.data?.['error-type']}`);
    } catch (error) {
      this.logger.warn(`FX API failed for ${from}→${to}: ${error.message}. Using fallback.`);
      return this.getFallbackRate(from, to);
    }
  }

  /**
   * Fallback rates in case the FX API is unavailable.
   * These are approximate and should NOT be used in production without a real API key.
   */
  private getFallbackRate(from: string, to: string): number {
    const fallbackRatesInUSD: Record<string, number> = {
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
      throw new InternalServerErrorException(`Unsupported currency pair: ${from}/${to}`);
    }

    return toRate / fromRate;
  }

  async getAllRates(base = 'NGN'): Promise<Record<string, number>> {
    const cacheKey = `fx_all_rates:${base}`;
    const cached = await this.cache.get<Record<string, number>>(cacheKey);
    if (cached) return cached;

    const apiKey = this.config.get<string>('FX_API_KEY');
    const baseUrl = this.config.get<string>('FX_API_URL', 'https://v6.exchangerate-api.com/v6');

    try {
      const url = `${baseUrl}/${apiKey}/latest/${base}`;
      const response = await axios.get(url, { timeout: 5000 });

      if (response.data?.result === 'success') {
        const allRates = response.data.conversion_rates;
        const filtered: Record<string, number> = {};

        for (const currency of SUPPORTED_CURRENCIES) {
          if (allRates[currency]) filtered[currency] = allRates[currency];
        }

        const ttl = this.config.get<number>('FX_CACHE_TTL', 600);
        await this.cache.set(cacheKey, filtered, ttl * 1000);
        return filtered;
      }

      throw new Error(`API error: ${response.data?.['error-type']}`);
    } catch (error) {
      this.logger.warn(`getAllRates failed: ${error.message}. Using fallback.`);
      const result: Record<string, number> = {};
      for (const currency of SUPPORTED_CURRENCIES) {
        result[currency] = this.getFallbackRate(base, currency);
      }
      return result;
    }
  }

  getSupportedCurrencies(): string[] {
    return SUPPORTED_CURRENCIES;
  }
}
