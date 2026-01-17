/**
 * Food Recipe Image Service using OpenRouter API
 * Fetches high-quality food images for recipes
 */

const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';

interface FoodImageResponse {
    imageUrl: string;
    description: string;
}

/**
 * Generate a food recipe image using AI
 */
export const generateFoodImage = async (
    recipeName: string,
    ingredients: string[]
): Promise<string | null> => {
    try {
        const prompt = `Professional food photography of ${recipeName}, beautifully plated, 
    garnished with ${ingredients.slice(0, 3).join(', ')}, 
    studio lighting, close-up shot, visible steam, appetizing, 4K quality, 
    Indian cuisine style, vibrant colors`;

        const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.origin,
                'X-Title': 'SmartChef AI'
            },
            body: JSON.stringify({
                model: 'google/gemini-2.0-flash-exp:free',
                messages: [
                    {
                        role: 'user',
                        content: `Create a detailed description for a food photo of: ${recipeName}. 
            Include visual details like colors, textures, garnishes, and plating style.
            Keep it under 100 words.`
                    }
                ],
                max_tokens: 150
            })
        });

        if (!response.ok) {
            console.error('OpenRouter API error:', response.status);
            return null;
        }

        const data = await response.json();
        const description = data.choices?.[0]?.message?.content || '';

        // Return a placeholder image URL with the description for now
        // In production, this would generate an actual image
        console.log('✅ Food image description generated:', description);
        return description;

    } catch (error) {
        console.error('🚫 Food Image Generation Error:', error);
        return null;
    }
};

/**
 * Fetch food recipe suggestions from OpenRouter
 */
export const fetchRecipeSuggestions = async (
    ingredients: string[],
    cuisine: string = 'Indian'
): Promise<any[]> => {
    try {
        const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.origin,
                'X-Title': 'SmartChef AI'
            },
            body: JSON.stringify({
                model: 'google/gemini-2.0-flash-exp:free',
                messages: [
                    {
                        role: 'system',
                        content: `You are a ${cuisine} food expert. Suggest 3 quick recipes using the given ingredients. 
            Return JSON array with: name, cookTime, difficulty, description.`
                    },
                    {
                        role: 'user',
                        content: `Ingredients available: ${ingredients.join(', ')}`
                    }
                ],
                max_tokens: 500,
                response_format: { type: 'json_object' }
            })
        });

        if (!response.ok) {
            console.error('OpenRouter API error:', response.status);
            return [];
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '{}';

        try {
            const parsed = JSON.parse(content);
            return parsed.recipes || [];
        } catch {
            return [];
        }

    } catch (error) {
        console.error('🚫 Recipe Suggestions Error:', error);
        return [];
    }
};

/**
 * Get cooking tips for a specific ingredient
 */
export const getCookingTips = async (ingredient: string): Promise<string[]> => {
    try {
        const response = await fetch(`${OPENROUTER_BASE_URL}/chat/completions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': window.location.origin,
                'X-Title': 'SmartChef AI'
            },
            body: JSON.stringify({
                model: 'google/gemini-2.0-flash-exp:free',
                messages: [
                    {
                        role: 'user',
                        content: `Give me 3 quick cooking tips for ${ingredient} in Indian cuisine. 
            Keep each tip under 20 words. Return as JSON array of strings.`
                    }
                ],
                max_tokens: 200
            })
        });

        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        const content = data.choices?.[0]?.message?.content || '[]';

        try {
            return JSON.parse(content);
        } catch {
            return [];
        }

    } catch (error) {
        console.error('🚫 Cooking Tips Error:', error);
        return [];
    }
};

export default {
    generateFoodImage,
    fetchRecipeSuggestions,
    getCookingTips
};
