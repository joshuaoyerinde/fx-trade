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
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeDto = exports.ConvertCurrencyDto = exports.FundWalletDto = void 0;
const class_validator_1 = require("class-validator");
const swagger_1 = require("@nestjs/swagger");
class FundWalletDto {
}
exports.FundWalletDto = FundWalletDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'NGN', description: 'Currency to fund (e.g. NGN, USD)' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsUppercase)(),
    (0, class_validator_1.Length)(3, 3),
    __metadata("design:type", String)
], FundWalletDto.prototype, "currency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 5000, description: 'Amount to fund' }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], FundWalletDto.prototype, "amount", void 0);
class ConvertCurrencyDto {
}
exports.ConvertCurrencyDto = ConvertCurrencyDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'NGN' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsUppercase)(),
    (0, class_validator_1.Length)(3, 3),
    __metadata("design:type", String)
], ConvertCurrencyDto.prototype, "fromCurrency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'USD' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsUppercase)(),
    (0, class_validator_1.Length)(3, 3),
    __metadata("design:type", String)
], ConvertCurrencyDto.prototype, "toCurrency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1000, description: 'Amount in fromCurrency to convert' }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], ConvertCurrencyDto.prototype, "amount", void 0);
class TradeDto {
}
exports.TradeDto = TradeDto;
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'NGN', description: 'Currency you are selling' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsUppercase)(),
    (0, class_validator_1.Length)(3, 3),
    __metadata("design:type", String)
], TradeDto.prototype, "fromCurrency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 'USD', description: 'Currency you are buying' }),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.IsUppercase)(),
    (0, class_validator_1.Length)(3, 3),
    __metadata("design:type", String)
], TradeDto.prototype, "toCurrency", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ example: 1000, description: 'Amount of fromCurrency to trade' }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], TradeDto.prototype, "amount", void 0);
//# sourceMappingURL=wallet.dto.js.map