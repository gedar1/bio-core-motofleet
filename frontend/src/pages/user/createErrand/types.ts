import type { QuoteErrandRequest } from "../../../types/api";

export type CreateErrandForm = {
  type: QuoteErrandRequest["type"];
  description: string;
  passenger_phone: string;
  payment_method: "cash" | "transfer";
};
