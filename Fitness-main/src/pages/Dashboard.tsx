import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Link } from 'react-router-dom';
import { PlusCircle, Target, TrendingUp, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { WelcomeSetupModal } from '@/components/WelcomeSetupModal';

interface DailySummary {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface Goals {
  daily_calorie_goal: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
}

const Dashboard = () => {
  const { user } = useAuth();
  const [dailySummary, setDailySummary] = useState<DailySummary>({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0
  });
  const [goals, setGoals] = useState<Goals>({
    daily_calorie_goal: 2000,
    protein_goal: 150,
    carbs_goal: 250,
    fat_goal: 65
  });
  const [loading, setLoading] = useState(true);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);

  useEffect(() => {
    if (user) {
      fetchDailySummary();
      fetchUserGoals();
      checkForProfileSetup();
    }
  }, [user]);

  const checkForProfileSetup = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('profiles')
      .select('age, height_cm, weight_kg, gender')
      .eq('user_id', user.id)
      .single();
    
    // Show welcome modal if user doesn't have basic profile info
    if (!data || !data.age || !data.height_cm || !data.weight_kg || !data.gender) {
      setShowWelcomeModal(true);
    }
  };

  const fetchDailySummary = async () => {
    if (!user) return;
    
    const today = format(new Date(), 'yyyy-MM-dd');
    
    const { data, error } = await supabase
      .from('food_entries')
      .select('calories, protein, carbs, fat')
      .eq('user_id', user.id)
      .eq('logged_date', today);
    
    if (error) {
      console.error('Error fetching daily summary:', error);
      return;
    }
    
    const summary = data.reduce(
      (acc, entry) => ({
        calories: acc.calories + (Number(entry.calories) || 0),
        protein: acc.protein + (Number(entry.protein) || 0),
        carbs: acc.carbs + (Number(entry.carbs) || 0),
        fat: acc.fat + (Number(entry.fat) || 0)
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    
    setDailySummary(summary);
    setLoading(false);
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

  const getProgressColor = (current: number, goal: number) => {
    const percentage = (current / goal) * 100;
    if (percentage >= 100) return 'bg-success';
    if (percentage >= 80) return 'bg-warning';
    return 'bg-primary';
  };

  const today = format(new Date(), 'EEEE, MMMM do, yyyy');

  return (
    <>
      <WelcomeSetupModal 
        open={showWelcomeModal} 
        onClose={() => {
          setShowWelcomeModal(false);
          // Refresh goals after setup
          fetchUserGoals();
        }} 
      />
      
      <div className="max-w-6xl mx-auto p-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Good morning! 👋</h1>
        <p className="text-muted-foreground">{today}</p>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link to="/log-food">
          <Card className="hover:shadow-soft transition-shadow cursor-pointer">
            <CardContent className="flex flex-col items-center p-6">
              <PlusCircle className="h-8 w-8 text-primary mb-2" />
              <span className="text-sm font-medium">Log Food</span>
            </CardContent>
          </Card>
        </Link>
        
        <Link to="/goals">
          <Card className="hover:shadow-soft transition-shadow cursor-pointer">
            <CardContent className="flex flex-col items-center p-6">
              <Target className="h-8 w-8 text-secondary mb-2" />
              <span className="text-sm font-medium">Goals</span>
            </CardContent>
          </Card>
        </Link>
        
        <Link to="/progress">
          <Card className="hover:shadow-soft transition-shadow cursor-pointer">
            <CardContent className="flex flex-col items-center p-6">
              <TrendingUp className="h-8 w-8 text-accent mb-2" />
              <span className="text-sm font-medium">Progress</span>
            </CardContent>
          </Card>
        </Link>
        
        <Link to="/profile">
          <Card className="hover:shadow-soft transition-shadow cursor-pointer">
            <CardContent className="flex flex-col items-center p-6">
              <Calendar className="h-8 w-8 text-primary mb-2" />
              <span className="text-sm font-medium">Profile</span>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Today's Summary */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Today's Nutrition</CardTitle>
          <CardDescription>Track your daily intake and goals</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Calories */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="font-medium">Calories</span>
              <span className="text-sm text-muted-foreground">
                {Math.round(dailySummary.calories)} / {goals.daily_calorie_goal}
              </span>
            </div>
            <Progress 
              value={(dailySummary.calories / goals.daily_calorie_goal) * 100} 
              className="h-3"
            />
          </div>

          {/* Macros Grid */}
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-secondary">Protein</span>
                <span className="text-xs text-muted-foreground">
                  {Math.round(dailySummary.protein)}g / {goals.protein_goal}g
                </span>
              </div>
              <Progress 
                value={(dailySummary.protein / goals.protein_goal) * 100} 
                className="h-2"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-accent">Carbs</span>
                <span className="text-xs text-muted-foreground">
                  {Math.round(dailySummary.carbs)}g / {goals.carbs_goal}g
                </span>
              </div>
              <Progress 
                value={(dailySummary.carbs / goals.carbs_goal) * 100} 
                className="h-2"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-primary">Fat</span>
                <span className="text-xs text-muted-foreground">
                  {Math.round(dailySummary.fat)}g / {goals.fat_goal}g
                </span>
              </div>
              <Progress 
                value={(dailySummary.fat / goals.fat_goal) * 100} 
                className="h-2"
              />
            </div>
          </div>

          <div className="pt-4">
            <Link to="/log-food">
              <Button className="w-full">
                <PlusCircle className="mr-2 h-4 w-4" />
                Log Your Next Meal
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Recent Activity */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Quick Stats</CardTitle>
          <CardDescription>Your fitness journey at a glance</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {Math.round(dailySummary.calories)}
              </div>
              <div className="text-sm text-muted-foreground">Calories Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-secondary">
                {Math.round(dailySummary.protein)}g
              </div>
              <div className="text-sm text-muted-foreground">Protein Today</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-accent">
                {Math.round((dailySummary.calories / goals.daily_calorie_goal) * 100)}%
              </div>
              <div className="text-sm text-muted-foreground">Daily Goal</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                {goals.daily_calorie_goal - Math.round(dailySummary.calories)}
              </div>
              <div className="text-sm text-muted-foreground">Remaining</div>
            </div>
          </div>
        </CardContent>
      </Card>
      </div>
    </>
  );
};

export default Dashboard;