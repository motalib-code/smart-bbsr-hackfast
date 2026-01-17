import React, { useState, useMemo } from 'react';
import { Recipe, Ingredient } from '../types';
import RecipeCard from './RecipeCard';
import { ChefHat, Sparkles, Clock, Check, X } from 'lucide-react';

interface RecipeListProps {
    recipes: Recipe[];
    onCook: (recipe: Recipe) => void;
    onReset: () => void;
    ingredients?: Ingredient[];
}

const RecipeList: React.FC<RecipeListProps> = ({ recipes, onCook, onReset, ingredients = [] }) => {
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [showLeftoverPrompt, setShowLeftoverPrompt] = useState(true);
    const [leftoversSaved, setLeftoversSaved] = useState(false);

    const toggleExpand = (id: string) => {
        setExpandedId(prev => (prev === id ? null : id));
    };

    // Calculate leftover ingredients based on recipes and available ingredients
    const leftoverIngredients = useMemo(() => {
        if (!ingredients.length || !recipes.length) return [];

        // Get all ingredients used across all recipes
        const usedIngredients = new Set<string>();
        recipes.forEach(recipe => {
            recipe.ingredientsUsed?.forEach(ing => {
                usedIngredients.add(ing.toLowerCase());
            });
        });

        // Find ingredients that are not fully used
        const leftovers = ingredients
            .filter(ing => ing.selected)
            .filter(ing => !usedIngredients.has(ing.name.toLowerCase()))
            .map(ing => ing.name);

        return leftovers;
    }, [ingredients, recipes]);

    // Save leftovers to localStorage for tomorrow
    const handleSaveLeftovers = () => {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);

        const leftoverData = {
            ingredients: leftoverIngredients,
            savedDate: new Date().toISOString(),
            remindDate: tomorrow.toISOString()
        };

        localStorage.setItem('smartchef-leftovers', JSON.stringify(leftoverData));
        setLeftoversSaved(true);

        setTimeout(() => {
            setShowLeftoverPrompt(false);
        }, 2000);
    };

    const handleDismissLeftovers = () => {
        setShowLeftoverPrompt(false);
    };

    return (
        <div className="w-full h-full flex flex-col pb-20 overflow-y-auto scrollbar-hide px-1">
            <div className="flex justify-between items-center mb-6 mt-2">
                <div>
                    <h2 className="text-2xl font-serif font-bold text-white bg-clip-text text-transparent bg-gradient-to-r from-orange-200 to-amber-100">
                        Chef Suggestions
                    </h2>
                    <p className="text-sm text-slate-400">Found {recipes.length} recipes for you</p>
                </div>
            </div>

            {/* Leftover Ingredients Prompt */}
            {showLeftoverPrompt && leftoverIngredients.length > 0 && (
                <div className="mb-6 p-4 rounded-xl bg-gradient-to-r from-emerald-900/40 to-teal-900/40 border border-emerald-500/30">
                    <div className="flex items-start gap-3">
                        <div className="p-2 bg-emerald-500/20 rounded-lg">
                            <Sparkles size={20} className="text-emerald-400" />
                        </div>
                        <div className="flex-1">
                            {leftoversSaved ? (
                                <div className="flex items-center gap-2 text-emerald-300">
                                    <Check size={16} />
                                    <span className="font-medium">Great! I'll remind you tomorrow with leftover recipes! 🌟</span>
                                </div>
                            ) : (
                                <>
                                    <p className="text-emerald-100 font-medium mb-2">
                                        Based on these ingredients, you can make <span className="text-amber-300">{recipes[0]?.title || 'delicious recipes'}</span>!
                                    </p>
                                    <p className="text-sm text-emerald-200/80 mb-3">
                                        You'll have leftover <span className="text-amber-300 font-medium">{leftoverIngredients.slice(0, 3).join(', ')}</span>
                                        {leftoverIngredients.length > 3 && ` and ${leftoverIngredients.length - 3} more`}.
                                        I can suggest another recipe using those leftovers tomorrow!
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={handleSaveLeftovers}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/30 hover:bg-emerald-500/40 text-emerald-200 text-xs font-medium rounded-lg border border-emerald-500/40 transition-colors"
                                        >
                                            <Clock size={12} />
                                            Yes, remind me tomorrow!
                                        </button>
                                        <button
                                            onClick={handleDismissLeftovers}
                                            className="flex items-center gap-1.5 px-3 py-1.5 text-slate-400 hover:text-slate-300 text-xs transition-colors"
                                        >
                                            <X size={12} />
                                            No thanks
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-6 pb-24">
                {recipes.map((recipe) => (
                    <div key={recipe.id} className="w-full">
                        <RecipeCard
                            recipe={recipe}
                            onCook={onCook}
                            expanded={expandedId === recipe.id}
                            onToggle={() => toggleExpand(recipe.id)}
                        />
                    </div>
                ))}
            </div>

            <button
                onClick={onReset}
                className="mt-auto mx-auto text-slate-400 text-sm hover:text-white flex items-center gap-2 pb-8 mb-8"
            >
                <ChefHat size={14} /> Scan Different Ingredients
            </button>
        </div>
    );
};

export default RecipeList;
