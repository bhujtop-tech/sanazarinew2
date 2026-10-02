
/**
 * SANAZARI PRICING ENGINE - CORE LOGIC
 */

export interface PricingInput {
  pax: number;
  days: number;
  nights: number;
  destination: string;
  hotelCategory: 'budget' | 'deluxe' | 'premium';
  mealPlan: 'cp' | 'map' | 'ap' | 'none';
  cabType: string; // id from config
  totalKm: number;
  transportAddon: number; // Manual flight/train cost
  adjustment: number; // Manual +/-
  selectedSeason: string; // peak, shoulder, off
}

const cleanNum = (val: any) => {
    if (val === undefined || val === null) return 0;
    const cleaned = String(val).replace(/,/g, '');
    const num = Number(cleaned);
    return isNaN(num) ? 0 : num;
};

export function calculateFinalPrice(input: PricingInput, config: any) {
  if (!config) return { perPerson: 0, totalSellingPrice: 0, breakdown: {} };

  const { 
    pax = 2, days = 1, nights = 0, hotelCategory = 'budget', mealPlan = 'none', 
    cabType, totalKm = 0, transportAddon = 0, adjustment = 0, selectedSeason = 'Peak' 
  } = input;

  // 1. Hotel Cost
  const hotelRate = config.hotels?.find((h: any) => h.location.toLowerCase() === input.destination?.toLowerCase()) || config.hotels?.[0] || {};
  const hotelNightPrice = cleanNum(hotelRate[hotelCategory?.toLowerCase()]);
  const totalHotelCost = hotelNightPrice * nights * (pax / 2);

  // 2. Cab Cost
  const cabRate = config.cabs?.find((c: any) => String(c.id).toLowerCase() === String(cabType).toLowerCase()) || config.cabs?.[0] || {};
  const minKm = cleanNum(cabRate.minKmPerDay) * days;
  const actualKm = Math.max(totalKm, minKm);
  const totalCabCost = (actualKm * cleanNum(cabRate.costPerKm)) + (days * cleanNum(cabRate.driverAllowance));

  // 3. Food Cost
  const normalizedMealPlan = String(mealPlan).toLowerCase();
  const foodPlans = config.foodPlans || {};
  const planKey = Object.keys(foodPlans).find(k => k.toLowerCase() === normalizedMealPlan);
  const foodPricePerDay = planKey ? cleanNum(foodPlans[planKey]) : 0;
  const totalFoodCost = foodPricePerDay * days * pax;

  // 4. Subtotal (Base Cost)
  const subtotal = totalHotelCost + totalCabCost + totalFoodCost;

  // 5. Apply Season Multiplier
  const season = config.seasons?.find((s: any) => s.name.toLowerCase() === selectedSeason.toLowerCase()) || { multiplier: 1 };
  const costAfterSeason = subtotal * cleanNum(season.multiplier || 1);

  // 6. Automatic Margin
  const margins = config.margins || { twoPax: 0, fourPax: 0, sixPlusPax: 0 };
  let marginAmount = 0;
  if (pax <= 2) marginAmount = cleanNum(margins.twoPax) * pax;
  else if (pax <= 4) marginAmount = cleanNum(margins.fourPax) * pax;
  else marginAmount = cleanNum(margins.sixPlusPax) * pax;

  // 7. Final Group Total
  const groupTotal = costAfterSeason + marginAmount + cleanNum(transportAddon) + cleanNum(adjustment);

  // 8. Result Per Person
  const finalPerPerson = pax > 0 ? Math.ceil(groupTotal / pax) : 0;
  
  return {
      perPerson: finalPerPerson,
      totalSellingPrice: Math.ceil(groupTotal),
      internalCost: Math.ceil(costAfterSeason),
      breakdown: {
          hotel: Math.ceil(totalHotelCost || 0),
          cab: Math.ceil(totalCabCost || 0),
          food: Math.ceil(totalFoodCost || 0),
          transport: cleanNum(transportAddon),
          margin: marginAmount
      }
  };
}
