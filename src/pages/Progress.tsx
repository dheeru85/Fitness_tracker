import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { format, subDays, startOfDay } from 'date-fns';

interface DailyData {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const Progress = () => {
  const { user } = useAuth();
  const [weeklyData, setWeeklyData] = useState<DailyData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchWeeklyData();
    }
  }, [user]);

  const fetchWeeklyData = async () => {
    if (!user) return;

    const endDate = new Date();
    const startDate = subDays(endDate, 6); // Last 7 days

    const { data, error } = await supabase
      .from('food_entries')
      .select('logged_date, calories, protein, carbs, fat')
      .eq('user_id', user.id)
      .gte('logged_date', format(startDate, 'yyyy-MM-dd'))
      .lte('logged_date', format(endDate, 'yyyy-MM-dd'))
      .order('logged_date');

    if (error) {
      console.error('Error fetching weekly data:', error);
      setLoading(false);
      return;
    }

    // Group by date and sum nutrients
    const groupedData: { [key: string]: DailyData } = {};
    
    // Initialize all days with 0 values
    for (let i = 0; i < 7; i++) {
      const date = format(subDays(endDate, 6 - i), 'yyyy-MM-dd');
      groupedData[date] = {
        date: format(subDays(endDate, 6 - i), 'MMM dd'),
        calories: 0,
        protein: 0,
        carbs: 0,
        fat: 0
      };
    }

    // Sum up the actual data
    data.forEach(entry => {
      const dateKey = entry.logged_date;
      if (groupedData[dateKey]) {
        groupedData[dateKey].calories += Number(entry.calories) || 0;
        groupedData[dateKey].protein += Number(entry.protein) || 0;
        groupedData[dateKey].carbs += Number(entry.carbs) || 0;
        groupedData[dateKey].fat += Number(entry.fat) || 0;
      }
    });

    setWeeklyData(Object.values(groupedData));
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-4">
        <div className="text-center">Loading your progress...</div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 space-y-6">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">Your Progress</h1>
        <p className="text-muted-foreground">Track your nutrition trends over time</p>
      </div>

      {/* Weekly Calories Chart */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Weekly Calorie Intake</CardTitle>
          <CardDescription>Your calorie consumption over the last 7 days</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip 
                  formatter={(value: any) => [`${Math.round(value)} cal`, 'Calories']}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Line 
                  type="monotone" 
                  dataKey="calories" 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={3}
                  dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Macronutrients Chart */}
      <Card className="shadow-soft">
        <CardHeader>
          <CardTitle>Macronutrient Breakdown</CardTitle>
          <CardDescription>Protein, carbs, and fat intake over the week</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip 
                  formatter={(value: any, name: string) => [
                    `${Math.round(value)}g`, 
                    name.charAt(0).toUpperCase() + name.slice(1)
                  ]}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px'
                  }}
                />
                <Bar dataKey="protein" fill="hsl(var(--secondary))" />
                <Bar dataKey="carbs" fill="hsl(var(--accent))" />
                <Bar dataKey="fat" fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Weekly Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="shadow-soft">
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-primary">
              {Math.round(weeklyData.reduce((sum, day) => sum + day.calories, 0) / 7)}
            </div>
            <div className="text-sm text-muted-foreground">Avg Calories/Day</div>
          </CardContent>
        </Card>
        
        <Card className="shadow-soft">
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-secondary">
              {Math.round(weeklyData.reduce((sum, day) => sum + day.protein, 0) / 7)}g
            </div>
            <div className="text-sm text-muted-foreground">Avg Protein/Day</div>
          </CardContent>
        </Card>
        
        <Card className="shadow-soft">
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-accent">
              {Math.round(weeklyData.reduce((sum, day) => sum + day.carbs, 0) / 7)}g
            </div>
            <div className="text-sm text-muted-foreground">Avg Carbs/Day</div>
          </CardContent>
        </Card>
        
        <Card className="shadow-soft">
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-primary">
              {Math.round(weeklyData.reduce((sum, day) => sum + day.fat, 0) / 7)}g
            </div>
            <div className="text-sm text-muted-foreground">Avg Fat/Day</div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Progress;