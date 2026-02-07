import { CarModel } from "./models";

export type UsageInput = {
  city: string;
  kmPerMonth: number;
  hasHomeCharger: boolean;
  pctCity: number;
  pctRoad: number;
  pctLong: number;
  longTripsPerYearKm: number;
};

export type FinanceInput = {
  priceEur: number;
  months: number;
  tinPct: number;
  monthlyPaymentEur?: number;
  openingFeeEur?: number;
  lifeInsuranceMonthlyEur?: number;
};

export type AutoPlusInput = {
  enabled: boolean;
  netAidEur: number;
};

export type CarInput = {
  model: CarModel;
  condition: "NEW" | "KM0" | "USED";
  currentKm?: number;
  finance: FinanceInput;
  autoPlus: AutoPlusInput;
  maintenanceEurPerMonth?: number;
  insuranceEurPerMonth?: number;
  taxEurPerMonth?: number;
  resaleEurOverride?: number;
};

export type Breakdown = {
  monthlyPayment: number;
  openingFeeMonthly: number;
  lifeInsuranceMonthly: number;
  energyMonthly: number;
  maintenanceMonthly: number;
  insuranceMonthly: number;
  taxMonthly: number;
  resaleCreditMonthly: number;
  autoPlusCreditMonthly: number;
  totalPaidMonthly: number;
  realCostMonthly: number;
  resaleEur: number;
  totalPaidOverTerm: number;
};

function clamp01(x:number){ return Math.min(1, Math.max(0, x)); }
function round2(x:number){ return Math.round(x*100)/100; }

export function annuityPayment(principal:number, tinPct:number, months:number){
  const r = (tinPct/100)/12;
  if (months <= 0) return 0;
  if (r === 0) return principal / months;
  return principal * r / (1 - Math.pow(1 + r, -months));
}

export function estimateResaleEur(model:CarModel, priceEur:number, months:number){
  const baseMonths = 84;
  const baseRetention = clamp01(model.resaleRetentionAt84m);
  const scale = Math.pow(0.985, Math.max(0, months - baseMonths));
  const retention = clamp01(baseRetention * scale);
  return Math.round(priceEur * retention);
}

export function energyCostMonthlyEur(model:CarModel, usage:UsageInput){
  const km = usage.kmPerMonth;
  const homeRate = 0.18;
  const publicRate = 0.45;
  const kwhRate = usage.hasHomeCharger ? homeRate : publicRate;
  const fuelPrice = 1.60;

  const cityFactor = 1.00;
  const roadFactor = 1.10;
  const longFactor = 1.15;

  const blendedFactor =
    (usage.pctCity/100)*cityFactor +
    (usage.pctRoad/100)*roadFactor +
    (usage.pctLong/100)*longFactor;

  if (model.powertrain === "EV") {
    const kwhPer100 = (model.evKwhPer100 ?? 18) * blendedFactor;
    return Math.round((km/100) * kwhPer100 * kwhRate);
  }
  if (model.powertrain === "ICE") {
    const lPer100 = (model.iceLitersPer100 ?? 6.5) * blendedFactor;
    return Math.round((km/100) * lPer100 * fuelPrice);
  }
  const evShareCity = usage.hasHomeCharger ? 0.60 : 0.30;
  const evShare = (usage.pctCity/100)*evShareCity + (usage.pctRoad/100)*0.20 + (usage.pctLong/100)*0.10;
  const kwhPer100 = (model.evKwhPer100 ?? 18) * blendedFactor;
  const lPer100 = (model.iceLitersPer100 ?? 6.5) * blendedFactor;
  const evCost = (km/100) * kwhPer100 * kwhRate * evShare;
  const fuelCost = (km/100) * lPer100 * fuelPrice * (1-evShare);
  return Math.round(evCost + fuelCost);
}

export function computeFairCar(usage:UsageInput, car:CarInput): Breakdown {
  const f = car.finance;
  const months = f.months;

  const monthlyPayment = f.monthlyPaymentEur ?? annuityPayment(f.priceEur, f.tinPct, months);
  const openingFee = f.openingFeeEur ?? 0;
  const openingFeeMonthly = openingFee > 0 ? (openingFee / months) : 0;
  const lifeInsuranceMonthly = f.lifeInsuranceMonthlyEur ?? 0;

  const maintenanceMonthly = car.maintenanceEurPerMonth ?? car.model.maintenanceEurPerMonth;
  const insuranceMonthly = car.insuranceEurPerMonth ?? car.model.insuranceEurPerMonth;
  const taxMonthly = car.taxEurPerMonth ?? car.model.taxEurPerMonth;

  const energyMonthly = energyCostMonthlyEur(car.model, usage);

  const autoPlusCreditMonthly = car.autoPlus.enabled ? (car.autoPlus.netAidEur / months) : 0;

  const resaleEur = car.resaleEurOverride ?? estimateResaleEur(car.model, f.priceEur, months);
  const resaleCreditMonthly = resaleEur / months;

  const totalPaidMonthly =
    monthlyPayment + openingFeeMonthly + lifeInsuranceMonthly +
    energyMonthly + maintenanceMonthly + insuranceMonthly + taxMonthly;

  const realCostMonthly = totalPaidMonthly - resaleCreditMonthly - autoPlusCreditMonthly;
  const totalPaidOverTerm = totalPaidMonthly * months;

  return {
    monthlyPayment: round2(monthlyPayment),
    openingFeeMonthly: round2(openingFeeMonthly),
    lifeInsuranceMonthly: round2(lifeInsuranceMonthly),
    energyMonthly: round2(energyMonthly),
    maintenanceMonthly: round2(maintenanceMonthly),
    insuranceMonthly: round2(insuranceMonthly),
    taxMonthly: round2(taxMonthly),
    resaleCreditMonthly: round2(resaleCreditMonthly),
    autoPlusCreditMonthly: round2(autoPlusCreditMonthly),
    totalPaidMonthly: round2(totalPaidMonthly),
    realCostMonthly: round2(realCostMonthly),
    resaleEur: Math.round(resaleEur),
    totalPaidOverTerm: round2(totalPaidOverTerm),
  };
}
