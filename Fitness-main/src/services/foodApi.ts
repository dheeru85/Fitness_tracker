const USDA_API_KEY = 'd0sbbSoIyjcsdeCUGeaOGiB4NSwXxHk3uGBBzF0R';
const USDA_BASE_URL = 'https://api.nal.usda.gov/fdc/v1';

export interface FoodItem {
  fdcId: number;
  description: string;
  brandName?: string;
  foodNutrients: Array<{
    nutrientId: number;
    nutrientName: string;
    nutrientNumber: string;
    unitName: string;
    value: number;
  }>;
}

export interface NutritionData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  sugar: number;
  sodium: number;
}

export const searchFoods = async (query: string): Promise<FoodItem[]> => {
  try {
    const response = await fetch(
      `${USDA_BASE_URL}/foods/search?api_key=${USDA_API_KEY}&query=${encodeURIComponent(query)}&pageSize=20`
    );
    
    if (!response.ok) {
      throw new Error('Failed to search foods');
    }
    
    const data = await response.json();
    return data.foods || [];
  } catch (error) {
    console.error('Error searching foods:', error);
    throw error;
  }
};

export const getFoodDetails = async (fdcId: number): Promise<FoodItem | null> => {
  try {
    const response = await fetch(
      `${USDA_BASE_URL}/food/${fdcId}?api_key=${USDA_API_KEY}`
    );
    
    if (!response.ok) {
      throw new Error('Failed to get food details');
    }
    
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error getting food details:', error);
    return null;
  }
};

export const extractNutritionData = (foodItem: FoodItem): NutritionData => {
  const nutrients = foodItem.foodNutrients;
  
  const findNutrient = (nutrientIds: number[]) => {
    for (const id of nutrientIds) {
      const nutrient = nutrients.find(n => n.nutrientId === id);
      if (nutrient) return nutrient.value;
    }
    return 0;
  };

  return {
    calories: findNutrient([1008]), // Energy (calories)
    protein: findNutrient([1003]), // Protein
    carbs: findNutrient([1005, 1050]), // Carbohydrate by difference or total
    fat: findNutrient([1004]), // Total lipid (fat)
    fiber: findNutrient([1079]), // Fiber, total dietary
    sugar: findNutrient([2000]), // Sugars, total including NLEA
    sodium: findNutrient([1093]) / 1000 // Sodium (convert mg to g)
  };
};