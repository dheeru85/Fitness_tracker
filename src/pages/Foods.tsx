import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { 
  Apple, 
  Beef, 
  Wheat, 
  Heart, 
  Leaf, 
  Loader2,
  Sparkles
} from 'lucide-react';

interface FoodRecommendation {
  name: string;
  description: string;
  category: string;
  nutritionalHighlights: string[];
}

const Foods = () => {
  const [recommendations, setRecommendations] = useState<FoodRecommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  const categories = [
    { id: 'protein', label: 'High Protein', icon: Beef, color: 'bg-red-50 text-red-700 border-red-200' },
    { id: 'carbs', label: 'Healthy Carbs', icon: Wheat, color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
    { id: 'vitamins', label: 'Vitamin Rich', icon: Apple, color: 'bg-green-50 text-green-700 border-green-200' },
    { id: 'fiber', label: 'High Fiber', icon: Leaf, color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { id: 'healthy_fats', label: 'Healthy Fats', icon: Heart, color: 'bg-purple-50 text-purple-700 border-purple-200' }
  ];

  const getRecommendations = async (nutritionFocus: string) => {
    setLoading(true);
    setSelectedCategory(nutritionFocus);
    
    try {
      const { data, error } = await supabase.functions.invoke('recommend-foods', {
        body: {
          nutritionFocus,
          userGoals: 'General health and fitness'
        }
      });

      if (error) throw error;

      setRecommendations(data.recommendations || []);
      toast({
        title: "Recommendations loaded!",
        description: `Found ${data.recommendations?.length || 0} food suggestions for ${nutritionFocus}.`
      });
    } catch (error) {
      console.error('Error getting recommendations:', error);
      toast({
        title: "Failed to get recommendations",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    const categoryData = categories.find(cat => cat.id === category);
    if (categoryData) {
      const Icon = categoryData.icon;
      return <Icon className="h-4 w-4" />;
    }
    return <Apple className="h-4 w-4" />;
  };

  const getCategoryColor = (category: string) => {
    const categoryData = categories.find(cat => cat.id === category);
    return categoryData?.color || 'bg-gray-50 text-gray-700 border-gray-200';
  };

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Food Recommendations</h1>
        <p className="text-muted-foreground">Get AI-powered suggestions for foods high in specific nutrients</p>
      </div>

      {/* Category Selection */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <span>Choose Your Nutritional Focus</span>
          </CardTitle>
          <CardDescription>Select a category to get personalized food recommendations</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((category) => {
              const Icon = category.icon;
              return (
                <Button
                  key={category.id}
                  variant={selectedCategory === category.id ? "default" : "outline"}
                  className="flex flex-col items-center space-y-2 h-auto py-4"
                  onClick={() => getRecommendations(category.id)}
                  disabled={loading}
                >
                  <Icon className="h-6 w-6" />
                  <span>{category.label}</span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <Card className="shadow-soft">
          <CardContent className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            <span>Getting personalized recommendations...</span>
          </CardContent>
        </Card>
      )}

      {/* Recommendations */}
      {recommendations.length > 0 && !loading && (
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold">
            Recommended Foods for {categories.find(c => c.id === selectedCategory)?.label}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((food, index) => (
              <Card key={index} className="shadow-soft hover:shadow-md transition-shadow">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center space-x-2">
                      {getCategoryIcon(food.category)}
                      <span>{food.name}</span>
                    </span>
                    <Badge className={getCategoryColor(food.category)}>
                      {categories.find(c => c.id === food.category)?.label || 'Nutritious'}
                    </Badge>
                  </CardTitle>
                  <CardDescription>{food.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <h4 className="font-medium text-sm">Key Nutrients:</h4>
                    <div className="flex flex-wrap gap-1">
                      {food.nutritionalHighlights.map((nutrient, idx) => (
                        <Badge key={idx} variant="secondary" className="text-xs">
                          {nutrient}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {recommendations.length === 0 && !loading && selectedCategory && (
        <Card className="shadow-soft">
          <CardContent className="text-center py-8">
            <Apple className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No recommendations found. Try selecting a different category.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Foods;