
import React, { useState, useEffect, useCallback } from 'react';
import { analyzeFridgeImage, generateRecipes, speakStep } from './geminiService';
import { Recipe, AppState, Difficulty } from './types';

// Components
const Navbar: React.FC<{ setView: (v: any) => void, activeView: string }> = ({ setView, activeView }) => (
  <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-4 z-50 md:top-0 md:bottom-auto md:bg-white/80 md:backdrop-blur-md">
    <button onClick={() => setView('landing')} className={`flex flex-col items-center ${activeView === 'landing' ? 'text-emerald-600' : 'text-slate-400'}`}>
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
      <span className="text-xs mt-1">Home</span>
    </button>
    <button onClick={() => setView('results')} className={`flex flex-col items-center ${activeView === 'results' ? 'text-emerald-600' : 'text-slate-400'}`}>
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
      <span className="text-xs mt-1">Recipes</span>
    </button>
    <button onClick={() => setView('shopping')} className={`flex flex-col items-center ${activeView === 'shopping' ? 'text-emerald-600' : 'text-slate-400'}`}>
      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
      <span className="text-xs mt-1">Cart</span>
    </button>
  </nav>
);

const RecipeCard: React.FC<{ recipe: Recipe, onSelect: (r: Recipe) => void }> = ({ recipe, onSelect }) => (
  <div 
    onClick={() => onSelect(recipe)}
    className="bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow cursor-pointer border border-slate-100 group"
  >
    <div className="relative h-48 bg-emerald-100 flex items-center justify-center">
      <img src={`https://picsum.photos/seed/${recipe.id}/400/300`} alt={recipe.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur px-2 py-1 rounded-full text-xs font-semibold text-emerald-800">
        {recipe.prepTime}
      </div>
    </div>
    <div className="p-4">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-bold text-lg text-slate-800 leading-tight">{recipe.name}</h3>
        <span className={`px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold ${
          recipe.difficulty === Difficulty.EASY ? 'bg-green-100 text-green-700' :
          recipe.difficulty === Difficulty.MEDIUM ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'
        }`}>
          {recipe.difficulty}
        </span>
      </div>
      <p className="text-sm text-slate-500 line-clamp-2 mb-3">{recipe.description}</p>
      <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
        <span className="flex items-center gap-1">
          <svg className="w-3.5 h-3.5 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
          {recipe.calories} kcal
        </span>
        <span className="flex items-center gap-1">
          <svg className="w-3.5 h-3.5 text-blue-500" fill="currentColor" viewBox="0 0 20 20"><path d="M13 7H7v6h6V7z" /><path fillRule="evenodd" d="M7 2a1 1 0 011 1v1h3V3a1 1 0 112 0v1h1a2 2 0 012 2v11a2 2 0 01-2 2H5a2 2 0 01-2-2V6a2 2 0 012-2h1V3a1 1 0 011-1zm0 5H5v11h10V7H7z" clipRule="evenodd" /></svg>
          {recipe.protein} Protein
        </span>
      </div>
    </div>
  </div>
);

export default function App() {
  const [state, setState] = useState<AppState>({
    view: 'landing',
    identifiedIngredients: [],
    recipes: [],
    shoppingList: [],
    activeRecipe: null,
    currentStep: 0,
    filters: {
      dietary: []
    }
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsAnalyzing(true);
    setState(prev => ({ ...prev, view: 'scanning' }));

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(',')[1];
      const ingredients = await analyzeFridgeImage(base64);
      const recipes = await generateRecipes(ingredients, state.filters.dietary);
      
      setState(prev => ({
        ...prev,
        identifiedIngredients: ingredients,
        recipes: recipes,
        view: 'results'
      }));
      setIsAnalyzing(false);
    };
    reader.readAsDataURL(file);
  };

  const toggleDietaryFilter = (tag: string) => {
    setState(prev => {
      const isSet = prev.filters.dietary.includes(tag);
      return {
        ...prev,
        filters: {
          ...prev.filters,
          dietary: isSet ? prev.filters.dietary.filter(t => t !== tag) : [...prev.filters.dietary, tag]
        }
      };
    });
  };

  const addToShoppingList = (ingredient: string) => {
    setState(prev => ({
      ...prev,
      shoppingList: Array.from(new Set([...prev.shoppingList, ingredient]))
    }));
  };

  const startCooking = (recipe: Recipe) => {
    setState(prev => ({ ...prev, activeRecipe: recipe, currentStep: 0, view: 'cooking' }));
    speakStep(recipe.steps[0]);
  };

  const nextStep = () => {
    if (state.activeRecipe && state.currentStep < state.activeRecipe.steps.length - 1) {
      const nextIdx = state.currentStep + 1;
      setState(prev => ({ ...prev, currentStep: nextIdx }));
      speakStep(state.activeRecipe.steps[nextIdx]);
    }
  };

  const prevStep = () => {
    if (state.currentStep > 0) {
      const prevIdx = state.currentStep - 1;
      setState(prev => ({ ...prev, currentStep: prevIdx }));
      speakStep(state.activeRecipe!.steps[prevIdx]);
    }
  };

  return (
    <div className="min-h-screen pb-24 md:pb-0 md:pt-20">
      <Navbar setView={(v) => setState(prev => ({ ...prev, view: v }))} activeView={state.view} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {state.view === 'landing' && (
          <div className="text-center py-12 flex flex-col items-center">
            <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 mb-6">
              What's in your <span className="text-emerald-600">fridge?</span>
            </h1>
            <p className="text-lg text-slate-600 mb-10 max-w-xl">
              Snap a photo and let CulinaryVision AI suggest the perfect meal based on what you already have.
            </p>
            <label className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-4 px-8 rounded-2xl shadow-lg cursor-pointer transition-all hover:-translate-y-1 active:translate-y-0 flex items-center gap-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Scan My Fridge
              <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileUpload} />
            </label>
            <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-left w-full">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>
                </div>
                <h3 className="font-bold mb-2">Smart Analysis</h3>
                <p className="text-sm text-slate-500">Computer vision identifies dozens of ingredients in seconds.</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                </div>
                <h3 className="font-bold mb-2">Hands-Free Mode</h3>
                <p className="text-sm text-slate-500">Read-aloud voice guidance lets you focus on the cooking.</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-lg flex items-center justify-center mb-4">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                </div>
                <h3 className="font-bold mb-2">Shopping Lists</h3>
                <p className="text-sm text-slate-500">Missing an essential item? Add it to your list with one tap.</p>
              </div>
            </div>
          </div>
        )}

        {state.view === 'scanning' && (
          <div className="flex flex-col items-center justify-center py-24 space-y-6">
            <div className="relative">
              <div className="w-24 h-24 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <svg className="w-8 h-8 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /></svg>
              </div>
            </div>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-800">Analyzing Fridge...</h2>
              <p className="text-slate-500 mt-2">Our AI is peering through the shelves to find your ingredients.</p>
            </div>
          </div>
        )}

        {state.view === 'results' && (
          <div className="flex flex-col md:flex-row gap-8">
            {/* Sidebar Filter */}
            <aside className="w-full md:w-64 space-y-8">
              <div>
                <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                  Dietary Restrictions
                </h4>
                <div className="space-y-2">
                  {['Vegetarian', 'Keto', 'Vegan', 'Gluten-Free', 'Dairy-Free', 'Paleo'].map(tag => (
                    <label key={tag} className="flex items-center gap-3 group cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={state.filters.dietary.includes(tag)} 
                        onChange={() => toggleDietaryFilter(tag)}
                        className="w-5 h-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" 
                      />
                      <span className={`text-sm ${state.filters.dietary.includes(tag) ? 'text-emerald-700 font-medium' : 'text-slate-600'}`}>{tag}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                <h4 className="font-bold text-emerald-900 mb-3 text-sm">Identified Items</h4>
                <div className="flex flex-wrap gap-2">
                  {state.identifiedIngredients.map((item, i) => (
                    <span key={i} className="bg-white px-2 py-1 rounded-md text-xs text-emerald-700 border border-emerald-200">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            </aside>

            {/* Recipe Grid */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-extrabold text-slate-900">Suggested Recipes</h2>
                <span className="text-slate-400 text-sm">{state.recipes.length} matches found</span>
              </div>
              
              {state.recipes.length === 0 ? (
                <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-slate-200">
                  <p className="text-slate-500 mb-4">No recipes yet. Scan your fridge to get started!</p>
                  <button onClick={() => setState(prev => ({ ...prev, view: 'landing' }))} className="text-emerald-600 font-bold">Return to Scanner</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                  {state.recipes.map(recipe => (
                    <RecipeCard key={recipe.id} recipe={recipe} onSelect={startCooking} />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {state.view === 'cooking' && state.activeRecipe && (
          <div className="max-w-4xl mx-auto">
            <button 
              onClick={() => setState(prev => ({ ...prev, view: 'results', activeRecipe: null }))}
              className="mb-6 flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Back to Recipes
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Left Column: Ingredients List */}
              <div className="lg:col-span-1 space-y-6">
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
                  <h3 className="font-bold text-xl mb-4">Ingredients</h3>
                  <ul className="space-y-4">
                    {state.activeRecipe.ingredients.map((ing, i) => (
                      <li key={i} className="flex items-start justify-between group">
                        <div className="flex gap-3">
                          <div className={`mt-1 w-2 h-2 rounded-full ${ing.isMissing ? 'bg-orange-400' : 'bg-emerald-400'}`}></div>
                          <div>
                            <p className={`text-sm font-medium ${ing.isMissing ? 'text-slate-400' : 'text-slate-700'}`}>{ing.name}</p>
                            <p className="text-xs text-slate-500">{ing.amount}</p>
                          </div>
                        </div>
                        {ing.isMissing && !state.shoppingList.includes(ing.name) && (
                          <button 
                            onClick={() => addToShoppingList(ing.name)}
                            className="text-xs text-orange-600 font-bold bg-orange-50 px-2 py-1 rounded hover:bg-orange-100 transition-colors"
                          >
                            + Cart
                          </button>
                        )}
                        {ing.isMissing && state.shoppingList.includes(ing.name) && (
                          <span className="text-xs text-emerald-600 font-bold px-2 py-1">In Cart</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Right Column: Step by Step */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white p-8 md:p-12 rounded-3xl shadow-lg border border-slate-100 min-h-[400px] flex flex-col">
                  <div className="flex items-center justify-between mb-8">
                    <span className="text-emerald-600 font-bold tracking-widest uppercase text-sm">Step {state.currentStep + 1} of {state.activeRecipe.steps.length}</span>
                    <button 
                      onClick={() => speakStep(state.activeRecipe!.steps[state.currentStep])}
                      className="p-3 bg-emerald-100 text-emerald-600 rounded-full hover:bg-emerald-200 transition-colors"
                    >
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.983 5.983 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.984 3.984 0 00-1.172-2.828a1 1 0 010-1.415z" clipRule="evenodd" /></svg>
                    </button>
                  </div>
                  
                  <h2 className="text-3xl md:text-4xl font-bold text-slate-900 leading-tight flex-1">
                    {state.activeRecipe.steps[state.currentStep]}
                  </h2>

                  <div className="flex gap-4 mt-12">
                    <button 
                      onClick={prevStep}
                      disabled={state.currentStep === 0}
                      className="flex-1 py-4 px-6 rounded-2xl bg-slate-100 text-slate-800 font-bold hover:bg-slate-200 disabled:opacity-50 transition-all text-xl"
                    >
                      Previous
                    </button>
                    <button 
                      onClick={nextStep}
                      disabled={state.currentStep === state.activeRecipe.steps.length - 1}
                      className="flex-1 py-4 px-6 rounded-2xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 disabled:bg-emerald-200 transition-all text-xl"
                    >
                      {state.currentStep === state.activeRecipe.steps.length - 1 ? 'Finish' : 'Next Step'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {state.view === 'shopping' && (
          <div className="max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-3xl font-extrabold text-slate-900">Shopping List</h2>
              <button 
                onClick={() => setState(prev => ({ ...prev, shoppingList: [] }))}
                className="text-sm font-medium text-red-500 hover:text-red-700"
              >
                Clear All
              </button>
            </div>
            
            {state.shoppingList.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-slate-200">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" /></svg>
                </div>
                <p className="text-slate-500 mb-2">Your shopping list is empty.</p>
                <p className="text-sm text-slate-400">Add missing ingredients from recipes to see them here.</p>
              </div>
            ) : (
              <div className="bg-white rounded-3xl shadow-sm border border-slate-100 divide-y divide-slate-100">
                {state.shoppingList.map((item, i) => (
                  <div key={i} className="p-5 flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <div className="w-6 h-6 rounded-full border-2 border-emerald-500 flex items-center justify-center">
                        <div className="w-3 h-3 bg-emerald-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                      </div>
                      <span className="text-lg font-medium text-slate-700 capitalize">{item}</span>
                    </div>
                    <button 
                      onClick={() => setState(prev => ({ ...prev, shoppingList: prev.shoppingList.filter(s => s !== item) }))}
                      className="text-slate-300 hover:text-red-500 transition-colors"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}
            
            <button 
              onClick={() => setState(prev => ({ ...prev, view: 'landing' }))}
              className="mt-8 w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg hover:bg-emerald-700 transition-all"
            >
              Back to Kitchen
            </button>
          </div>
        )}

      </main>
    </div>
  );
}
