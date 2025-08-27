import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { UserCheck, ArrowRight } from 'lucide-react';

interface WelcomeSetupModalProps {
  open: boolean;
  onClose: () => void;
}

interface ProfileData {
  age?: number;
  gender?: string;
  height_cm?: number;
  weight_kg?: number;
  activity_level: string;
  weight_goal: string;
  weight_change_rate: number;
}

export const WelcomeSetupModal = ({ open, onClose }: WelcomeSetupModalProps) => {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<ProfileData>({
    age: undefined,
    gender: undefined,
    height_cm: undefined,
    weight_kg: undefined,
    activity_level: 'sedentary',
    weight_goal: 'maintain',
    weight_change_rate: 0.25
  });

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
    
    // Adjust for weight goal
    let calorieAdjustment = 0;
    if (profile.weight_goal === 'lose') {
      calorieAdjustment = -(profile.weight_change_rate * 7700) / 7;
    } else if (profile.weight_goal === 'gain') {
      calorieAdjustment = (profile.weight_change_rate * 7700) / 7;
    }
    
    return Math.round(maintenanceCalories + calorieAdjustment);
  };

  const suggestOptimalMacros = () => {
    const calories = calculateRecommendedCalories();
    return {
      protein: Math.round(calories * 0.25 / 4),
      carbs: Math.round(calories * 0.45 / 4),
      fat: Math.round(calories * 0.30 / 9)
    };
  };

  const handleSave = async () => {
    if (!user) return;

    setLoading(true);
    try {
      const recommendedCalories = calculateRecommendedCalories();
      const recommendedMacros = suggestOptimalMacros();

      const { error } = await supabase
        .from('profiles')
        .upsert({
          user_id: user.id,
          age: profile.age,
          gender: profile.gender,
          height_cm: profile.height_cm,
          weight_kg: profile.weight_kg,
          activity_level: profile.activity_level,
          weight_goal: profile.weight_goal,
          weight_change_rate: profile.weight_change_rate,
          daily_calorie_goal: recommendedCalories,
          protein_goal: recommendedMacros.protein,
          carbs_goal: recommendedMacros.carbs,
          fat_goal: recommendedMacros.fat
        }, {
          onConflict: 'user_id'
        });

      if (error) throw error;

      toast({
        title: "Welcome to FitTracker!",
        description: "Your profile has been set up successfully."
      });
      
      onClose();
    } catch (error) {
      toast({
        title: "Failed to save profile",
        description: "Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const isStep1Valid = profile.age && profile.gender && profile.height_cm && profile.weight_kg;
  const isStep2Valid = profile.activity_level && profile.weight_goal;

  return (
    <Dialog open={open} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <UserCheck className="h-5 w-5 text-primary" />
            <span>Welcome to FitTracker!</span>
          </DialogTitle>
          <DialogDescription>
            Let's set up your profile to get personalized calorie tracking
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="font-semibold">Tell us about yourself</h3>
              
              <div className="grid grid-cols-2 gap-4">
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
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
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
                  <Label htmlFor="weight">Weight (kg)</Label>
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
              </div>

              <Button 
                onClick={() => setStep(2)} 
                disabled={!isStep1Valid}
                className="w-full"
              >
                Next <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3 className="font-semibold">Your goals and activity</h3>
              
              <div className="space-y-2">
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

              <div className="space-y-2">
                <Label htmlFor="weight-goal">Weight Goal</Label>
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

              {isStep1Valid && (
                <div className="bg-primary/5 border border-primary/20 p-4 rounded-lg">
                  <h4 className="font-medium mb-2 text-primary">Your Daily Target</h4>
                  <div className="text-2xl font-bold text-primary">{calculateRecommendedCalories()} calories</div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Calculated based on your profile and goals
                  </div>
                </div>
              )}

              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => setStep(1)} className="w-full">
                  Back
                </Button>
                <Button 
                  onClick={handleSave} 
                  disabled={!isStep2Valid || loading}
                  className="w-full"
                >
                  {loading ? "Setting up..." : "Complete Setup"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};