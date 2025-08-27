import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { searchFoods, extractNutritionData, FoodItem } from '@/services/foodApi';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { Search, Plus, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import MealProgress from '@/components/MealProgress';

const LogFood = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FoodItem[]>([]);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(null);
  const [quantity, setQuantity] = useState('100');
  const [mealType, setMealType] = useState<string>('breakfast');
  const [isSearching, setIsSearching] = useState(false);
  const [isLogging, setIsLogging] = useState(false);
  const [showDialog, setShowDialog] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    setIsSearching(true);
    try {
      const results = await searchFoods(searchQuery);
      setSearchResults(results);
    } catch (error) {
      toast({
        title: "Search failed",
        description: "Could not search foods. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsSearching(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const selectFood = (food: FoodItem) => {
    setSelectedFood(food);
    setShowDialog(true);
  };

  const logFood = async () => {
    if (!selectedFood || !user) return;
    
    setIsLogging(true);
    try {
      const nutritionData = extractNutritionData(selectedFood);
      const quantityMultiplier = Number(quantity) / 100; // USDA data is per 100g
      
      const { error } = await supabase.from('food_entries').insert({
        user_id: user.id,
        food_description: selectedFood.description,
        meal_type: mealType,
        quantity_grams: Number(quantity),
        calories: nutritionData.calories * quantityMultiplier,
        protein: nutritionData.protein * quantityMultiplier,
        carbs: nutritionData.carbs * quantityMultiplier,
        fat: nutritionData.fat * quantityMultiplier,
        logged_date: format(new Date(), 'yyyy-MM-dd')
      });
      
      if (error) throw error;
      
      toast({
        title: "Food logged successfully!",
        description: `Added ${selectedFood.description} to ${mealType}`
      });
      
      setShowDialog(false);
      setSelectedFood(null);
      setQuantity('100');
      setSearchQuery('');
      setSearchResults([]);
      
      // Refresh the page to update meal progress
      window.location.reload();
    } catch (error) {
      toast({
        title: "Failed to log food",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLogging(false);
    }
  };

  const getNutritionPreview = () => {
    if (!selectedFood) return null;
    
    const nutritionData = extractNutritionData(selectedFood);
    const quantityMultiplier = Number(quantity) / 100;
    
    return {
      calories: Math.round(nutritionData.calories * quantityMultiplier),
      protein: Math.round(nutritionData.protein * quantityMultiplier * 10) / 10,
      carbs: Math.round(nutritionData.carbs * quantityMultiplier * 10) / 10,
      fat: Math.round(nutritionData.fat * quantityMultiplier * 10) / 10
    };
  };

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Log Your Food</h1>
        <p className="text-muted-foreground">Search and add foods to track your nutrition</p>
      </div>

      {/* Meal Progress */}
      <MealProgress />

      {/* Search Section */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Search Foods</CardTitle>
          <CardDescription>Search from the USDA food database</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Meal Selection */}
          <div className="space-y-2">
            <Label htmlFor="meal-select">Logging for:</Label>
            <Select value={mealType} onValueChange={setMealType}>
              <SelectTrigger id="meal-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="breakfast">Breakfast</SelectItem>
                <SelectItem value="lunch">Lunch</SelectItem>
                <SelectItem value="dinner">Dinner</SelectItem>
                <SelectItem value="snacks">Snacks</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Search Input */}
          <div className="flex space-x-2">
            <div className="flex-1">
              <Input
                placeholder="e.g., chicken breast, apple, quinoa..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
              />
            </div>
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Search className="h-4 w-4" />
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {searchResults.length > 0 && (
        <Card className="shadow-soft">
          <CardHeader>
            <CardTitle>Search Results</CardTitle>
            <CardDescription>Select a food to log</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {searchResults.map((food) => (
                <div
                  key={food.fdcId}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted cursor-pointer transition-colors"
                  onClick={() => selectFood(food)}
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{food.description}</h4>
                    {food.brandName && (
                      <Badge variant="secondary" className="mt-1">
                        {food.brandName}
                      </Badge>
                    )}
                  </div>
                  <Plus className="h-5 w-5 text-primary" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Food Logging Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Log Food</DialogTitle>
            <DialogDescription>
              Add this food to your daily log
            </DialogDescription>
          </DialogHeader>
          
          {selectedFood && (
            <div className="space-y-4">
              <div>
                <h4 className="font-medium">{selectedFood.description}</h4>
                {selectedFood.brandName && (
                  <Badge variant="secondary" className="mt-1">
                    {selectedFood.brandName}
                  </Badge>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity (grams)</Label>
                <Input
                  id="quantity"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  min="1"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="meal">Meal</Label>
                <Select value={mealType} onValueChange={setMealType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="breakfast">Breakfast</SelectItem>
                    <SelectItem value="lunch">Lunch</SelectItem>
                    <SelectItem value="dinner">Dinner</SelectItem>
                    <SelectItem value="snacks">Snacks</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Nutrition Preview */}
              {(() => {
                const nutrition = getNutritionPreview();
                return nutrition ? (
                  <div className="bg-muted p-3 rounded-lg">
                    <h5 className="font-medium mb-2">Nutrition Preview</h5>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>Calories: {nutrition.calories}</div>
                      <div>Protein: {nutrition.protein}g</div>
                      <div>Carbs: {nutrition.carbs}g</div>
                      <div>Fat: {nutrition.fat}g</div>
                    </div>
                  </div>
                ) : null;
              })()}

              <Button onClick={logFood} disabled={isLogging} className="w-full">
                {isLogging ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Logging...
                  </>
                ) : (
                  'Log Food'
                )}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default LogFood;