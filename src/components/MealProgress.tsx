import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { format } from 'date-fns';
import { Utensils, Coffee, Sun, Moon } from 'lucide-react';

interface MealData {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface MealProgress {
  breakfast: MealData;
  lunch: MealData;
  dinner: MealData;
  snacks: MealData;
}

interface Goals {
  daily_calorie_goal: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
}

const MealProgress = () => {
  const { user } = useAuth();
  const [mealProgress, setMealProgress] = useState<MealProgress>({
    breakfast: { calories: 0, protein: 0, carbs: 0, fat: 0 },
    lunch: { calories: 0, protein: 0, carbs: 0, fat: 0 },
    dinner: { calories: 0, protein: 0, carbs: 0, fat: 0 },
    snacks: { calories: 0, protein: 0, carbs: 0, fat: 0 }
  });
  const [goals, setGoals] = useState<Goals>({
    daily_calorie_goal: 2000,
    protein_goal: 150,
    carbs_goal: 250,
    fat_goal: 65
  });

  // Meal calorie distribution (percentages of daily goal)
  const mealDistribution = {
    breakfast: 0.25, // 25%
    lunch: 0.35,     // 35%
    dinner: 0.30,    // 30%
    snacks: 0.10     // 10%
  };

  const mealIcons = {
    breakfast: Coffee,
    lunch: Sun,
    dinner: Moon,
    snacks: Utensils
  };

  useEffect(() => {
    if (user) {
      fetchMealProgress();
      fetchUserGoals();
    }
  }, [user]);

  const fetchMealProgress = async () => {
    if (!user) return;
    
    const today = format(new Date(), 'yyyy-MM-dd');
    
    const { data, error } = await supabase
      .from('food_entries')
      .select('meal_type, calories, protein, carbs, fat')
      .eq('user_id', user.id)
      .eq('logged_date', today);
    
    if (error) {
      console.error('Error fetching meal progress:', error);
      return;
    }

    const progress: MealProgress = {
      breakfast: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      lunch: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      dinner: { calories: 0, protein: 0, carbs: 0, fat: 0 },
      snacks: { calories: 0, protein: 0, carbs: 0, fat: 0 }
    };

    data.forEach(entry => {
      const mealType = entry.meal_type as keyof MealProgress;
      if (progress[mealType]) {
        progress[mealType].calories += Number(entry.calories) || 0;
        progress[mealType].protein += Number(entry.protein) || 0;
        progress[mealType].carbs += Number(entry.carbs) || 0;
        progress[mealType].fat += Number(entry.fat) || 0;
      }
    });

    setMealProgress(progress);
  };

  const fetchUserGoals = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('profiles')
      .select('daily_calorie_goal, protein_goal, carbs_goal, fat_goal')
      .eq('user_id', user.id)
      .single();
    
    if (data && !error) {
      setGoals(data);
    }
  };

  const getMealCalorieTarget = (mealType: keyof typeof mealDistribution) => {
    return Math.round(goals.daily_calorie_goal * mealDistribution[mealType]);
  };

  const getProgressStatus = (current: number, target: number) => {
    const percentage = (current / target) * 100;
    if (percentage >= 100) return 'complete';
    if (percentage >= 80) return 'close';
    return 'progress';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'complete': return 'bg-success';
      case 'close': return 'bg-warning';
      default: return 'bg-primary';
    }
  };

  const getMealDisplayName = (mealType: string) => {
    return mealType.charAt(0).toUpperCase() + mealType.slice(1);
  };

  return (
    <Card className="shadow-soft">
      <CardHeader>
        <CardTitle>Today's Meal Progress</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(mealProgress).map(([mealType, data]) => {
            const target = getMealCalorieTarget(mealType as keyof typeof mealDistribution);
            const percentage = Math.min((data.calories / target) * 100, 100);
            const status = getProgressStatus(data.calories, target);
            const Icon = mealIcons[mealType as keyof typeof mealIcons];
            
            return (
              <div key={mealType} className="space-y-3 p-4 border rounded-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="font-medium">{getMealDisplayName(mealType)}</span>
                  </div>
                  <Badge variant={status === 'complete' ? 'default' : 'secondary'}>
                    {Math.round(data.calories)} / {target} cal
                  </Badge>
                </div>
                
                <Progress 
                  value={percentage} 
                  className="h-2"
                />
                
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div>P: {Math.round(data.protein)}g</div>
                  <div>C: {Math.round(data.carbs)}g</div>
                  <div>F: {Math.round(data.fat)}g</div>
                </div>
              </div>
            );
          })}
        </div>
        
        <div className="mt-4 pt-4 border-t">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total calories today:</span>
            <span className="font-medium">
              {Math.round(Object.values(mealProgress).reduce((sum, meal) => sum + meal.calories, 0))} / {goals.daily_calorie_goal}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default MealProgress;