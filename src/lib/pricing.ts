import { cabins } from "./data";
import { getCustomPricesForCabin } from "./db";
import { calculateBookingPrice } from "./pricing-core";

interface PriceInput {
  cabinId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  pets?: number;
}

export async function calculateServerPrice(input: PriceInput): Promise<number> {
  const cabin = cabins.find((c) => c.id === input.cabinId);
  if (!cabin) throw new Error("Cabaña no encontrada");
  const customPrices = await getCustomPricesForCabin(input.cabinId);
  return calculateBookingPrice(cabin, input.checkIn, input.checkOut, input.guests, input.pets || 0, customPrices).total;
}
