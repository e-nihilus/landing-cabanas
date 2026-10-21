import { getSeasonalPrice, type Cabin } from "./data";

export interface CustomNightPrice {
  date: string;
  price: number;
}

export const VAT_START_DATE = "2026-12-01";
export const VAT_RATE = 0.10;

export function getNightPrice(cabin: Cabin, date: Date, customPrices: CustomNightPrice[]): number {
  const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const custom = customPrices.find((cp) => cp.date === dateStr);
  if (custom) return custom.price;
  const seasonal = getSeasonalPrice(cabin, date);
  const day = date.getDay();
  return day === 5 || day === 6 ? seasonal.priceWeekend : seasonal.pricePerNight;
}

export function calculateBookingPrice(
  cabin: Cabin,
  checkIn: string,
  checkOut: string,
  guests: number,
  pets: number,
  customPrices: CustomNightPrice[]
) {
  const startDate = new Date(`${checkIn}T12:00:00`);
  const endDate = new Date(`${checkOut}T12:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    throw new Error("Fechas inválidas");
  }

  let base = 0;
  let taxableBase = 0;
  let nights = 0;
  let taxableNights = 0;
  const currentDate = new Date(startDate);
  while (currentDate < endDate && nights <= cabin.maxStay) {
    const nightPrice = getNightPrice(cabin, currentDate, customPrices);
    base += nightPrice;
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(currentDate.getDate()).padStart(2, "0")}`;
    if (dateStr >= VAT_START_DATE) {
      taxableBase += nightPrice;
      taxableNights++;
    }
    nights++;
    currentDate.setDate(currentDate.getDate() + 1);
  }

  if (nights < cabin.minStay || nights > cabin.maxStay || currentDate.getTime() !== endDate.getTime()) {
    throw new Error("Número de noches fuera de rango");
  }

  const extraGuestCount = Math.max(0, guests - 2);
  const extraGuests = extraGuestCount * cabin.extraGuestPrice * nights;
  const taxableExtraGuests = extraGuestCount * cabin.extraGuestPrice * taxableNights;
  const nightlySubtotal = base + extraGuests;
  const discount = nights >= 7 && cabin.weeklyDiscount
    ? Math.round((nightlySubtotal * cabin.weeklyDiscount) / 100)
    : 0;
  const taxableDiscount = nightlySubtotal > 0
    ? discount * (taxableBase + taxableExtraGuests) / nightlySubtotal
    : 0;
  const cleaning = cabin.cleaningFee;
  const petsFee = pets * 5;
  const subtotal = nightlySubtotal - discount + cleaning + petsFee;
  const taxableFees = checkIn >= VAT_START_DATE ? cleaning + petsFee : 0;
  const vat = Math.round((taxableBase + taxableExtraGuests - taxableDiscount + taxableFees) * VAT_RATE * 100) / 100;
  const total = Math.round((subtotal + vat) * 100) / 100;

  return { base, extraGuests, discount, cleaning, petsFee, subtotal, vat, total };
}
