import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// Free food recommendations database
const foodDatabase = {
  protein: [
    { name: "Greek Yogurt", description: "High in protein and probiotics, perfect for muscle building", category: "protein", nutritionalHighlights: ["20g protein per cup", "probiotics", "calcium"] },
    { name: "Chicken Breast", description: "Lean protein source with complete amino acids", category: "protein", nutritionalHighlights: ["lean protein", "vitamin B6", "niacin"] },
    { name: "Lentils", description: "Plant-based protein with fiber and folate", category: "protein", nutritionalHighlights: ["18g protein per cup", "fiber", "folate"] },
    { name: "Eggs", description: "Complete protein with essential amino acids", category: "protein", nutritionalHighlights: ["complete protein", "choline", "vitamin D"] },
    { name: "Quinoa", description: "Complete plant protein with all amino acids", category: "protein", nutritionalHighlights: ["complete protein", "fiber", "magnesium"] },
    { name: "Salmon", description: "High-quality protein with omega-3 fatty acids", category: "protein", nutritionalHighlights: ["omega-3", "vitamin D", "selenium"] },
  ],
  carbs: [
    { name: "Sweet Potatoes", description: "Complex carbs with beta-carotene and fiber", category: "carbs", nutritionalHighlights: ["complex carbs", "beta-carotene", "potassium"] },
    { name: "Oats", description: "Slow-release energy with beta-glucan fiber", category: "carbs", nutritionalHighlights: ["beta-glucan", "manganese", "phosphorus"] },
    { name: "Brown Rice", description: "Whole grain with sustained energy release", category: "carbs", nutritionalHighlights: ["complex carbs", "manganese", "selenium"] },
    { name: "Bananas", description: "Quick energy with potassium and vitamin B6", category: "carbs", nutritionalHighlights: ["potassium", "vitamin B6", "quick energy"] },
    { name: "Whole Wheat Pasta", description: "Complex carbs with B vitamins and fiber", category: "carbs", nutritionalHighlights: ["B vitamins", "fiber", "iron"] },
    { name: "Dates", description: "Natural sugars with fiber and antioxidants", category: "carbs", nutritionalHighlights: ["natural sugars", "fiber", "potassium"] },
  ],
  vitamins: [
    { name: "Spinach", description: "Loaded with vitamins A, C, K and folate", category: "vitamins", nutritionalHighlights: ["vitamin A", "vitamin C", "folate"] },
    { name: "Citrus Fruits", description: "High in vitamin C and flavonoids", category: "vitamins", nutritionalHighlights: ["vitamin C", "flavonoids", "folate"] },
    { name: "Bell Peppers", description: "Excellent source of vitamin C and antioxidants", category: "vitamins", nutritionalHighlights: ["vitamin C", "vitamin A", "antioxidants"] },
    { name: "Broccoli", description: "Rich in vitamins C, K and folate", category: "vitamins", nutritionalHighlights: ["vitamin C", "vitamin K", "folate"] },
    { name: "Carrots", description: "High in beta-carotene and vitamin A", category: "vitamins", nutritionalHighlights: ["beta-carotene", "vitamin A", "fiber"] },
    { name: "Berries", description: "Packed with antioxidants and vitamin C", category: "vitamins", nutritionalHighlights: ["antioxidants", "vitamin C", "anthocyanins"] },
  ],
  fiber: [
    { name: "Chia Seeds", description: "High fiber content with omega-3 fatty acids", category: "fiber", nutritionalHighlights: ["soluble fiber", "omega-3", "protein"] },
    { name: "Black Beans", description: "High fiber legume with plant protein", category: "fiber", nutritionalHighlights: ["fiber", "protein", "folate"] },
    { name: "Artichokes", description: "One of the highest fiber vegetables", category: "fiber", nutritionalHighlights: ["high fiber", "antioxidants", "potassium"] },
    { name: "Raspberries", description: "High fiber fruit with antioxidants", category: "fiber", nutritionalHighlights: ["fiber", "vitamin C", "antioxidants"] },
    { name: "Brussels Sprouts", description: "High fiber cruciferous vegetable", category: "fiber", nutritionalHighlights: ["fiber", "vitamin C", "vitamin K"] },
    { name: "Avocado", description: "High fiber fruit with healthy fats", category: "fiber", nutritionalHighlights: ["fiber", "healthy fats", "potassium"] },
  ],
  healthy_fats: [
    { name: "Avocados", description: "Rich in monounsaturated fats and fiber", category: "healthy_fats", nutritionalHighlights: ["monounsaturated fats", "fiber", "potassium"] },
    { name: "Nuts and Seeds", description: "Healthy fats with protein and vitamin E", category: "healthy_fats", nutritionalHighlights: ["healthy fats", "vitamin E", "magnesium"] },
    { name: "Olive Oil", description: "Monounsaturated fats with antioxidants", category: "healthy_fats", nutritionalHighlights: ["monounsaturated fats", "antioxidants", "vitamin E"] },
    { name: "Fatty Fish", description: "Omega-3 fatty acids with high-quality protein", category: "healthy_fats", nutritionalHighlights: ["omega-3", "protein", "vitamin D"] },
    { name: "Coconut", description: "Medium-chain triglycerides and fiber", category: "healthy_fats", nutritionalHighlights: ["MCTs", "fiber", "manganese"] },
    { name: "Dark Chocolate", description: "Healthy fats with antioxidants and minerals", category: "healthy_fats", nutritionalHighlights: ["antioxidants", "magnesium", "iron"] },
  ]
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { nutritionFocus, userGoals } = await req.json();

    // Get recommendations from local database
    const categoryRecommendations = foodDatabase[nutritionFocus as keyof typeof foodDatabase] || [];
    
    // Shuffle and select 6 recommendations
    const shuffled = [...categoryRecommendations].sort(() => 0.5 - Math.random());
    const selectedRecommendations = shuffled.slice(0, 6);

    const recommendations = {
      recommendations: selectedRecommendations
    };

    return new Response(JSON.stringify(recommendations), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in recommend-foods function:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});