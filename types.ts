
export enum Difficulty {
  EASY = 'Easy',
  MEDIUM = 'Medium',
  HARD = 'Hard'
}

export interface Ingredient {
  name: string;
  amount: string;
  isMissing?: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  difficulty: Difficulty;
  prepTime: string;
  protein: string;
  calories: number;
  ingredients: Ingredient[];
  steps: string[];
  dietaryTags: string[];
}

export interface AppState {
  view: 'landing' | 'scanning' | 'results' | 'cooking' | 'shopping';
  identifiedIngredients: string[];
  recipes: Recipe[];
  shoppingList: string[];
  activeRecipe: Recipe | null;
  currentStep: number;
  filters: {
    dietary: string[];
  };
}
