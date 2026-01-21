"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { Sparkles, ArrowRight, ArrowLeft, Check } from "lucide-react";

const steps = [
  { id: 1, title: "Welcome", description: "Let's get to know you" },
  { id: 2, title: "Body Stats", description: "Your current measurements" },
  { id: 3, title: "Goals", description: "What do you want to achieve?" },
  { id: 4, title: "Lifestyle", description: "Your daily routine" },
  { id: 5, title: "Preferences", description: "Customize your experience" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    height_cm: "",
    current_weight: "",
    target_weight: "",
    activity_level: "",
    diet_type: "",
    wake_time: "06:00",
    sleep_time: "22:00",
    primary_goal: "",
    motivation: "",
  });

  const updateForm = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const nextStep = () => {
    if (currentStep < steps.length) {
      setCurrentStep((prev) => prev + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          onboarding_completed: 1,
        }),
      });

      if (response.ok) {
        router.push("/");
      }
    } catch (error) {
      console.error("Failed to save profile:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const progress = (currentStep / steps.length) * 100;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-lg">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-purple-600">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl">
            {steps[currentStep - 1].title}
          </CardTitle>
          <CardDescription>
            {steps[currentStep - 1].description}
          </CardDescription>
          <Progress value={progress} className="mt-4" />
          <p className="text-xs text-muted-foreground mt-2">
            Step {currentStep} of {steps.length}
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Step 1: Welcome */}
          {currentStep === 1 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">What should we call you?</Label>
                <Input
                  id="name"
                  placeholder="Enter your name"
                  value={formData.name}
                  onChange={(e) => updateForm("name", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="age">How old are you?</Label>
                <Input
                  id="age"
                  type="number"
                  placeholder="Enter your age"
                  value={formData.age}
                  onChange={(e) => updateForm("age", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>Gender</Label>
                <RadioGroup
                  value={formData.gender}
                  onValueChange={(value) => updateForm("gender", value)}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="male" id="male" />
                    <Label htmlFor="male">Male</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="female" id="female" />
                    <Label htmlFor="female">Female</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="other" id="other" />
                    <Label htmlFor="other">Other</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          )}

          {/* Step 2: Body Stats */}
          {currentStep === 2 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="height">Height (cm)</Label>
                <Input
                  id="height"
                  type="number"
                  placeholder="e.g., 175"
                  value={formData.height_cm}
                  onChange={(e) => updateForm("height_cm", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="current_weight">Current Weight (kg)</Label>
                <Input
                  id="current_weight"
                  type="number"
                  step="0.1"
                  placeholder="e.g., 80"
                  value={formData.current_weight}
                  onChange={(e) => updateForm("current_weight", e.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="target_weight">Target Weight (kg)</Label>
                <Input
                  id="target_weight"
                  type="number"
                  step="0.1"
                  placeholder="e.g., 70"
                  value={formData.target_weight}
                  onChange={(e) => updateForm("target_weight", e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Step 3: Goals */}
          {currentStep === 3 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>What&apos;s your primary goal?</Label>
                <RadioGroup
                  value={formData.primary_goal}
                  onValueChange={(value) => updateForm("primary_goal", value)}
                  className="space-y-2"
                >
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="weight_loss" id="weight_loss" />
                    <Label htmlFor="weight_loss" className="flex-1 cursor-pointer">
                      <span className="font-medium">Weight Loss</span>
                      <p className="text-sm text-muted-foreground">Lose fat and get lean</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="muscle_gain" id="muscle_gain" />
                    <Label htmlFor="muscle_gain" className="flex-1 cursor-pointer">
                      <span className="font-medium">Build Muscle</span>
                      <p className="text-sm text-muted-foreground">Gain strength and muscle mass</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="overall_fitness" id="overall_fitness" />
                    <Label htmlFor="overall_fitness" className="flex-1 cursor-pointer">
                      <span className="font-medium">Overall Fitness</span>
                      <p className="text-sm text-muted-foreground">Improve general health and stamina</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="life_management" id="life_management" />
                    <Label htmlFor="life_management" className="flex-1 cursor-pointer">
                      <span className="font-medium">Life Management</span>
                      <p className="text-sm text-muted-foreground">Organize and optimize all areas of life</p>
                    </Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          )}

          {/* Step 4: Lifestyle */}
          {currentStep === 4 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Activity Level</Label>
                <RadioGroup
                  value={formData.activity_level}
                  onValueChange={(value) => updateForm("activity_level", value)}
                  className="space-y-2"
                >
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="sedentary" id="sedentary" />
                    <Label htmlFor="sedentary" className="flex-1 cursor-pointer">
                      <span className="font-medium">Sedentary</span>
                      <p className="text-sm text-muted-foreground">Desk job, little to no exercise</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="light" id="light" />
                    <Label htmlFor="light" className="flex-1 cursor-pointer">
                      <span className="font-medium">Lightly Active</span>
                      <p className="text-sm text-muted-foreground">Light exercise 1-3 days/week</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="moderate" id="moderate" />
                    <Label htmlFor="moderate" className="flex-1 cursor-pointer">
                      <span className="font-medium">Moderately Active</span>
                      <p className="text-sm text-muted-foreground">Moderate exercise 3-5 days/week</p>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="active" id="active" />
                    <Label htmlFor="active" className="flex-1 cursor-pointer">
                      <span className="font-medium">Very Active</span>
                      <p className="text-sm text-muted-foreground">Hard exercise 6-7 days/week</p>
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="wake_time">Wake Time</Label>
                  <Input
                    id="wake_time"
                    type="time"
                    value={formData.wake_time}
                    onChange={(e) => updateForm("wake_time", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="sleep_time">Sleep Time</Label>
                  <Input
                    id="sleep_time"
                    type="time"
                    value={formData.sleep_time}
                    onChange={(e) => updateForm("sleep_time", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 5: Preferences */}
          {currentStep === 5 && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Diet Preference</Label>
                <RadioGroup
                  value={formData.diet_type}
                  onValueChange={(value) => updateForm("diet_type", value)}
                  className="space-y-2"
                >
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="non_veg" id="non_veg" />
                    <Label htmlFor="non_veg" className="flex-1 cursor-pointer">Non-Vegetarian</Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="veg" id="veg" />
                    <Label htmlFor="veg" className="flex-1 cursor-pointer">Vegetarian</Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="eggetarian" id="eggetarian" />
                    <Label htmlFor="eggetarian" className="flex-1 cursor-pointer">Eggetarian</Label>
                  </div>
                  <div className="flex items-center space-x-2 rounded-lg border p-3 hover:bg-accent">
                    <RadioGroupItem value="vegan" id="vegan" />
                    <Label htmlFor="vegan" className="flex-1 cursor-pointer">Vegan</Label>
                  </div>
                </RadioGroup>
              </div>

              <div className="space-y-2">
                <Label htmlFor="motivation">What motivates you?</Label>
                <Input
                  id="motivation"
                  placeholder="e.g., Better health, confidence, energy"
                  value={formData.motivation}
                  onChange={(e) => updateForm("motivation", e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  This will be your &quot;Why&quot; - we&apos;ll remind you when you need motivation!
                </p>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between pt-4">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>

            {currentStep < steps.length ? (
              <Button onClick={nextStep}>
                Next
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={isSubmitting}>
                {isSubmitting ? (
                  "Saving..."
                ) : (
                  <>
                    Complete Setup
                    <Check className="h-4 w-4 ml-2" />
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
