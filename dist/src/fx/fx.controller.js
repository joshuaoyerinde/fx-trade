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
Object.defineProperty(exports, "__esModule", { value: true });
exports.FxController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const fx_service_1 = require("./fx.service");
const jwt_auth_guard_1 = require("../common/guards/jwt-auth.guard");
let FxController = class FxController {
    constructor(fxService) {
        this.fxService = fxService;
    }
    async getRates(base = 'NGN') {
        const rates = await this.fxService.getAllRates(base.toUpperCase());
        return {
            base: base.toUpperCase(),
            rates,
            source: 'live (cached up to 10 minutes)',
        };
    }
    async getPair(from, to) {
        const rate = await this.fxService.getRate(from.toUpperCase(), to.toUpperCase());
        return {
            from: from.toUpperCase(),
            to: to.toUpperCase(),
            rate,
        };
    }
    getSupportedCurrencies() {
        return { currencies: this.fxService.getSupportedCurrencies() };
    }
};
exports.FxController = FxController;
__decorate([
    (0, common_1.Get)('rates'),
    (0, swagger_1.ApiOperation)({ summary: 'Get current FX rates for all supported currencies' }),
    (0, swagger_1.ApiQuery)({ name: 'base', required: false, example: 'NGN', description: 'Base currency (default: NGN)' }),
    __param(0, (0, common_1.Query)('base')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], FxController.prototype, "getRates", null);
__decorate([
    (0, common_1.Get)('pair'),
    (0, swagger_1.ApiOperation)({ summary: 'Get rate for a specific currency pair' }),
    (0, swagger_1.ApiQuery)({ name: 'from', example: 'NGN' }),
    (0, swagger_1.ApiQuery)({ name: 'to', example: 'USD' }),
    __param(0, (0, common_1.Query)('from')),
    __param(1, (0, common_1.Query)('to')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", Promise)
], FxController.prototype, "getPair", null);
__decorate([
    (0, common_1.Get)('currencies'),
    (0, swagger_1.ApiOperation)({ summary: 'List all supported currencies' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], FxController.prototype, "getSupportedCurrencies", null);
exports.FxController = FxController = __decorate([
    (0, swagger_1.ApiTags)('FX Rates'),
    (0, swagger_1.ApiBearerAuth)(),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard),
    (0, common_1.Controller)('fx'),
    __metadata("design:paramtypes", [fx_service_1.FxService])
], FxController);
//# sourceMappingURL=fx.controller.js.map