
/**
 * SANAZARI PRICING ENGINE V2 - HIERARCHICAL & ITEM-SPECIFIC SEASONAL
 */

export interface PricingInputV2 {
  locationId: string;
  month: number; // 1-12
  pax: number;
  nights: number;
  days: number;
  hotelCategory: 'Budget' | 'Deluxe' | 'Premium';
  hotelId?: string;
  cabType: string; // e.g. "Sedan"
  cabId?: string;
  extraBeds?: number;
  numRooms?: number;
  mealPlan: string; // e.g. "MAP"
  trainRate?: number;
  busRate?: number;
  marginPerPax?: number;
  otwBfRate?: number;
  otwBfQty?: number;
  otwLnRate?: number;
  otwLnQty?: number;
  otwDnRate?: number;
  otwDnQty?: number;
}

export function calculateFinalPriceV2(input: PricingInputV2, location: any, hotels: any[], cabs: any[], meals: any[]) {
  if (!location) return { perPerson: 0, total: 0, isSeason: false };

  const { month, pax, nights, days, hotelCategory, cabType, mealPlan } = input;

  // 1. Find Components
  const hotel = input.hotelId 
    ? hotels.find(h => h.id === input.hotelId) 
    : (hotels.find(h => h.category === hotelCategory) || hotels[0]);
    
  const cab = input.cabId 
    ? cabs.find(c => c.id === input.cabId)
    : (cabs.find(c => c.type === cabType) || cabs[0]);
    
  const meal = meals.find(m => m.name === mealPlan) || meals[0];

  // 2. Multi-point Seasonal Checks (Hotel, Cab, Meals follow Location Season)
  const isHotelSeason = location?.seasonMonths?.includes(month) || false;
  const isCabSeason = location?.seasonMonths?.includes(month) || false;
  const isMealSeason = location?.seasonMonths?.includes(month) || false;

  // 3. Extract Rates with Smart Meal Intelligence (Anti-Double Counting)
  let hRate = 0;
  let mRateValue = 0;
  
  if (hotel) {
    const isSeason = isHotelSeason;
    
    // Choose specific hotel plan if available
    if (mealPlan === 'EP') {
        hRate = isSeason ? (hotel.epSeason || hotel.ourPriceSeason || 0) : (hotel.epOffSeason || hotel.ourPriceOffSeason || 0);
        // EP never includes meals, so we take them from the separate folder
        mRateValue = meal ? (isMealSeason ? (meal.ourPriceSeason || 0) : (meal.ourPriceOffSeason || 0)) : 0;
    } else if (mealPlan === 'CP') {
        const specificCp = isSeason ? hotel.cpSeason : hotel.cpOffSeason;
        if (specificCp && specificCp > 0) {
            hRate = specificCp;
            mRateValue = 0; // Already included in hotel price
        } else {
            // Fallback to EP + separate Meal cost
            hRate = isSeason ? (hotel.epSeason || hotel.ourPriceSeason || 0) : (hotel.epOffSeason || hotel.ourPriceOffSeason || 0);
            mRateValue = meal ? (isMealSeason ? (meal.ourPriceSeason || 0) : (meal.ourPriceOffSeason || 0)) : 0;
        }
    } else if (mealPlan === 'MAP') {
        const specificMap = isSeason ? hotel.mapSeason : hotel.mapOffSeason;
        if (specificMap && specificMap > 0) {
            hRate = specificMap;
            mRateValue = 0; // Already included
        } else {
            hRate = isSeason ? (hotel.epSeason || hotel.ourPriceSeason || 0) : (hotel.epOffSeason || hotel.ourPriceOffSeason || 0);
            mRateValue = meal ? (isMealSeason ? (meal.ourPriceSeason || 0) : (meal.ourPriceOffSeason || 0)) : 0;
        }
    } else {
        // Default / Raw Fallback
        hRate = isSeason ? (hotel.ourPriceSeason || 0) : (hotel.ourPriceOffSeason || 0);
        mRateValue = meal ? (isMealSeason ? (meal.ourPriceSeason || 0) : (meal.ourPriceOffSeason || 0)) : 0;
    }
  }

  const ebRate = hotel ? (isHotelSeason ? (hotel.extraBedSeason || 0) : (hotel.extraBedOffSeason || 0)) : 0;
  const cRate = cab ? (isCabSeason ? (cab.ourPriceSeason || 0) : (cab.ourPriceOffSeason || 0)) : 0;

  // 4. Calculations (Triple Sharing Logic)
  // If agent provides manual rooms, use it. Otherwise calculate automatically.
  const numRooms = input.numRooms || (pax === 1 ? 1 : Math.floor(pax / 2)); 
  const autoExtraBed = (!input.numRooms && pax > 1 && pax % 2 !== 0) ? 1 : 0;
  const manualExtraBeds = input.extraBeds || 0;
  const totalExtraBedsToCharge = autoExtraBed + manualExtraBeds;

  const totalHotel = (hRate || 0) * nights * numRooms; 
  const totalExtraBed = (ebRate || 0) * totalExtraBedsToCharge * nights;
  const totalCab = (cRate || 0) * days; 
  const totalMeal = (mRateValue || 0) * nights * pax;

  // 5. New Components (Tickets & Margin)
  const totalTrain = (input.trainRate || 0) * pax; 
  const totalBus = (input.busRate || 0) * pax;
  const totalMargin = (input.marginPerPax || 0) * pax;
  
  const otwBfTotal = (input.otwBfRate || 0) * pax * (input.otwBfQty || 0);
  const otwLnTotal = (input.otwLnRate || 0) * pax * (input.otwLnQty || 0);
  const otwDnTotal = (input.otwDnRate || 0) * pax * (input.otwDnQty || 0);
  const otwTotal = otwBfTotal + otwLnTotal + otwDnTotal;
  
  const grandTotal = totalHotel + totalExtraBed + totalCab + totalMeal + totalTrain + totalBus + totalMargin + otwTotal;
  const perPerson = pax > 0 ? Math.ceil(grandTotal / pax) : 0;
  
  return {
    perPerson,
    total: grandTotal,
    isSeason: isHotelSeason || isCabSeason || isMealSeason, // UI flag
    breakdown: {
      hotel: totalHotel,
      extraBed: totalExtraBed,
      cab: totalCab,
      meal: totalMeal + otwTotal, // Combine for UI
      train: totalTrain,
      bus: totalBus,
      margin: totalMargin
    }
  };
}
