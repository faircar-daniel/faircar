export type Powertrain = "EV" | "ICE" | "PHEV";

export type CarModel = {
  id: string;
  brand: string;
  name: string;
  powertrain: Powertrain;
  body: "compact" | "sedan" | "suv";
  evKwhPer100?: number;
  iceLitersPer100?: number;
  maintenanceEurPerMonth: number;
  insuranceEurPerMonth: number;
  taxEurPerMonth: number;
  resaleRetentionAt84m: number;
  fastChargeMinPerStop?: number;
};

export const CATALOG: CarModel[] = [
  {
    id: "tesla-model-3",
    brand: "Tesla",
    name: "Model 3",
    powertrain: "EV",
    body: "sedan",
    evKwhPer100: 15.0,
    maintenanceEurPerMonth: 18,
    insuranceEurPerMonth: 40,
    taxEurPerMonth: 5,
    resaleRetentionAt84m: 0.53,
    fastChargeMinPerStop: 25,
  },
  {
    id: "citroen-c3-ice",
    brand: "Citroën",
    name: "C3 (Gasolina)",
    powertrain: "ICE",
    body: "compact",
    iceLitersPer100: 6.0,
    maintenanceEurPerMonth: 35,
    insuranceEurPerMonth: 40,
    taxEurPerMonth: 15,
    resaleRetentionAt84m: 0.33,
  },
  {
    id: "byd-atto-3",
    brand: "BYD",
    name: "Atto 3",
    powertrain: "EV",
    body: "suv",
    evKwhPer100: 18.5,
    maintenanceEurPerMonth: 22,
    insuranceEurPerMonth: 42,
    taxEurPerMonth: 6,
    resaleRetentionAt84m: 0.43,
    fastChargeMinPerStop: 35,
  }
];
