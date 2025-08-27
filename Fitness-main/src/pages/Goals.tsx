import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { Save, Target } from 'lucide-react';

interface UserProfile {
  daily_calorie_goal: number;
  protein_goal: number;
  carbs_goal: number;
  fat_goal: number;
  height_cm?: number;
  weight_kg?: number;
  age?: number;
  gender?: string;
  activity_level: string;
  weight_goal: string; // 'lose', 'maintain', 'gain'
  weight_change_rate: number; // kg per week
}

const Goals = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile>({
    daily_calorie_goal: 2000,
    protein_goal: 150,
    carbs_goal: 250,
    fat_goal: 65,
    height_cm: 170,
    weight_kg: 70,
    age: 30,
    gender: 'male',
    activity_level: 'sedentary',
    weight_goal: 'maintain',
    weight_change_rate: 0.25
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (data && !error) {
      setProfile({
        daily_calorie_goal: data.daily_calorie_goal || 2000,
        protein_goal: data.protein_goal || 150,
        carbs_goal: data.carbs_goal || 250,
        fat_goal: data.fat_goal || 65,
        height_cm: data.height_cm || 170,
        weight_kg: data.weight_kg || 70,
        age: data.age || 30,
        gender: data.gender || 'male',
        activity_level: data.activity_level || 'sedentary',
        weight_goal: data.weight_goal || 'maintain',
        weight_change_rate: data.weight_change_rate || 0.25
      });
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!user) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          daily_calorie_goal: profile.daily_calorie_goal,
          protein_goal: profile.protein_goal,
          carbs_goal: profile.carbs_goal,
          fat_goal: profile.fat_goal,
          height_cm: profile.height_cm,
          weight_kg: profile.weight_kg,
          age: profile.age,
          gender: profile.gender,
          activity_level: profile.activity_level,
          weight_goal: profile.weight_goal,
          weight_change_rate: profile.weight_change_rate
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      toast({
        title: "Goals updated successfully!",
        description: "Your nutrition goals have been saved."
      });
    } catch (error) {
      toast({
        title: "Failed to update goals",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const calculateRecommendedCalories = () => {
    if (!profile.height_cm || !profile.weight_kg || !profile.age) return 2000;
    
    // Mifflin-St Jeor Equation for BMR
    let bmr;
    if (profile.gender === 'male') {
      bmr = 10 * profile.weight_kg + 6.25 * profile.height_cm - 5 * profile.age + 5;
    } else {
      bmr = 10 * profile.weight_kg + 6.25 * profile.height_cm - 5 * profile.age - 161;
    }
    
    const activityMultipliers = {
      sedentary: 1.2,
      lightly_active: 1.375,
      moderately_active: 1.55,
      very_active: 1.725,
      extremely_active: 1.9
    };
    
    const maintenanceCalories = bmr * (activityMultipliers[profile.activity_level as keyof typeof activityMultipliers] || 1.2);
    
    // Adjust for weight goal (1 kg = 7700 calories)
    let calorieAdjustment = 0;
    if (profile.weight_goal === 'lose') {
      calorieAdjustment = -(profile.weight_change_rate * 7700) / 7; // Daily deficit
    } else if (profile.weight_goal === 'gain') {
      calorieAdjustment = (profile.weight_change_rate * 7700) / 7; // Daily surplus
    }
    
    return Math.round(maintenanceCalories + calorieAdjustment);
  };

  const suggestOptimalMacros = () => {
    const calories = calculateRecommendedCalories();
    return {
      protein: Math.round(calories * 0.25 / 4), // 25% of calories, 4 cal/g
      carbs: Math.round(calories * 0.45 / 4),   // 45% of calories, 4 cal/g  
      fat: Math.round(calories * 0.30 / 9)      // 30% of calories, 9 cal/g
    };
  };

  // Automatically update calorie and macro goals when profile changes
  useEffect(() => {
    if (profile.height_cm && profile.weight_kg && profile.age) {
      const recommendedCalories = calculateRecommendedCalories();
      const recommendedMacros = suggestOptimalMacros();
      setProfile(prev => ({ 
        ...prev, 
        daily_calorie_goal: recommendedCalories,
        protein_goal: recommendedMacros.protein,
        carbs_goal: recommendedMacros.carbs,
        fat_goal: recommendedMacros.fat
      }));
    }
  }, [profile.height_cm, profile.weight_kg, profile.age, profile.gender, profile.activity_level, profile.weight_goal, profile.weight_change_rate]);

  const recommended = suggestOptimalMacros();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="text-center">Loading your goals...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Your Goals</h1>
        <p className="text-muted-foreground">Set your daily nutrition targets</p>
      </div>

      {/* Basic Info */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Target className="h-5 w-5" />
            <span>Basic Information</span>
          </CardTitle>
          <CardDescription>Tell us about yourself to get personalized recommendations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="age">Age</Label>
              <Input
                id="age"
                type="number"
                value={profile.age || ''}
                onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) })}
                placeholder="30"
                min="10"
                max="120"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select value={profile.gender} onValueChange={(value) => setProfile({ ...profile, gender: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="height">Height (cm)</Label>
              <Input
                id="height"
                type="number"
                value={profile.height_cm || ''}
                onChange={(e) => setProfile({ ...profile, height_cm: Number(e.target.value) })}
                placeholder="170"
                min="100"
                max="250"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="weight">Current Weight (kg)</Label>
              <Input
                id="weight"
                type="number"
                value={profile.weight_kg || ''}
                onChange={(e) => setProfile({ ...profile, weight_kg: Number(e.target.value) })}
                placeholder="70"
                min="30"
                max="300"
              />
            </div>
            
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="activity">Activity Level</Label>
              <Select value={profile.activity_level} onValueChange={(value) => setProfile({ ...profile, activity_level: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sedentary">Sedentary (office job, no exercise)</SelectItem>
                  <SelectItem value="lightly_active">Lightly Active (light exercise 1-3 days/week)</SelectItem>
                  <SelectItem value="moderately_active">Moderately Active (moderate exercise 3-5 days/week)</SelectItem>
                  <SelectItem value="very_active">Very Active (hard exercise 6-7 days/week)</SelectItem>
                  <SelectItem value="extremely_active">Extremely Active (physical job + exercise)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Weight Goals */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Weight Goals</CardTitle>
          <CardDescription>What's your weight goal and how fast do you want to achieve it?</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="weight-goal">Goal</Label>
              <Select value={profile.weight_goal} onValueChange={(value) => setProfile({ ...profile, weight_goal: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lose">Lose Weight</SelectItem>
                  <SelectItem value="maintain">Maintain Weight</SelectItem>
                  <SelectItem value="gain">Gain Weight</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {profile.weight_goal !== 'maintain' && (
              <div className="space-y-2">
                <Label htmlFor="rate">Rate (kg per week)</Label>
                <Select 
                  value={profile.weight_change_rate.toString()} 
                  onValueChange={(value) => setProfile({ ...profile, weight_change_rate: Number(value) })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0.1">0.1 kg/week (slow)</SelectItem>
                    <SelectItem value="0.25">0.25 kg/week (moderate)</SelectItem>
                    <SelectItem value="0.5">0.5 kg/week (fast)</SelectItem>
                    <SelectItem value="0.75">0.75 kg/week (aggressive)</SelectItem>
                    <SelectItem value="1">1 kg/week (very aggressive)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          
          <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
            <h4 className="font-medium mb-2 text-primary">Your Personalized Plan</h4>
            <div className="text-sm space-y-1">
              <div><strong>Recommended daily calories:</strong> {calculateRecommendedCalories()} cal</div>
              <div className="text-muted-foreground">
                {profile.weight_goal === 'lose' && `${Math.round(profile.weight_change_rate * 7700)} calorie deficit per week`}
                {profile.weight_goal === 'gain' && `${Math.round(profile.weight_change_rate * 7700)} calorie surplus per week`}
                {profile.weight_goal === 'maintain' && 'Maintenance calories to keep current weight'}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Calculated Calorie Goal */}
      <Card className="shadow-soft bg-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center space-x-2 text-primary">
            <Target className="h-5 w-5" />
            <span>Your Daily Calorie Target</span>
          </CardTitle>
          <CardDescription>Automatically calculated based on your goals</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center space-y-4">
            <div className="text-4xl font-bold text-primary">{profile.daily_calorie_goal}</div>
            <div className="text-lg text-muted-foreground">calories per day</div>
            <div className="text-sm space-y-1">
              {profile.weight_goal === 'lose' && profile.weight_change_rate > 0 && (
                <div className="text-destructive">
                  Daily deficit: {Math.round((profile.weight_change_rate * 7700) / 7)} calories
                </div>
              )}
              {profile.weight_goal === 'gain' && profile.weight_change_rate > 0 && (
                <div className="text-green-600">
                  Daily surplus: {Math.round((profile.weight_change_rate * 7700) / 7)} calories
                </div>
              )}
              {profile.weight_goal === 'maintain' && (
                <div className="text-muted-foreground">
                  Maintenance calories to keep current weight
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Macronutrient Goals */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Macronutrient Goals</CardTitle>
          <CardDescription>Set your daily targets for protein, carbs, and fat</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted p-4 rounded-lg">
            <h4 className="font-medium mb-3">Automatically Calculated Macros</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center space-y-1">
                <div className="text-2xl font-bold text-primary">{profile.protein_goal}g</div>
                <div className="text-sm text-muted-foreground">Protein</div>
                <div className="text-xs text-muted-foreground">{Math.round((profile.protein_goal * 4 / profile.daily_calorie_goal) * 100)}% of calories</div>
              </div>
              <div className="text-center space-y-1">
                <div className="text-2xl font-bold text-primary">{profile.carbs_goal}g</div>
                <div className="text-sm text-muted-foreground">Carbohydrates</div>
                <div className="text-xs text-muted-foreground">{Math.round((profile.carbs_goal * 4 / profile.daily_calorie_goal) * 100)}% of calories</div>
              </div>
              <div className="text-center space-y-1">
                <div className="text-2xl font-bold text-primary">{profile.fat_goal}g</div>
                <div className="text-sm text-muted-foreground">Fat</div>
                <div className="text-xs text-muted-foreground">{Math.round((profile.fat_goal * 9 / profile.daily_calorie_goal) * 100)}% of calories</div>
              </div>
            </div>
          </div>
          
          <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
            <h4 className="font-medium mb-2 text-primary">Optimal Macro Distribution</h4>
            <div className="text-sm space-y-1 text-muted-foreground">
              <div>• <strong>Protein (25%):</strong> Essential for muscle maintenance and satiety</div>
              <div>• <strong>Carbohydrates (45%):</strong> Primary energy source for daily activities</div>
              <div>• <strong>Fat (30%):</strong> Important for hormone production and nutrient absorption</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Button onClick={handleSave} disabled={saving} className="w-full">
        {saving ? (
          <>
            <Save className="mr-2 h-4 w-4 animate-spin" />
            Saving...
          </>
        ) : (
          <>
            <Save className="mr-2 h-4 w-4" />
            Save Goals
          </>
        )}
      </Button>
    </div>
  );
};

export default Goals;