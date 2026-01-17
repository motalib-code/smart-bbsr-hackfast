import { GoogleGenAI, Type } from "@google/genai";
import { Ingredient, Recipe, HealthFilter, ChefPersona, MealType } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Constants for Models
const VISION_MODEL = 'gemini-2.0-flash';  // Latest vision model for better accuracy
const REASONING_MODEL = 'gemini-2.0-flash'; // Latest reasoning model with improved capabilities
const NANO_BANANA_MODEL = 'gemini-2.0-flash-exp-image-generation'; // Image generation/editing model (AI Food Stylist)

// Retry configuration for robust API calls
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

/**
 * Utility function to retry API calls with exponential backoff
 */
async function withRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      if (attempt < retries - 1) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY_MS * Math.pow(2, attempt)));
        console.log(`Retry attempt ${attempt + 1}/${retries - 1}...`);
      }
    }
  }
  throw lastError;
}

/**
 * Analyzes an image to identify ingredients and their freshness.
 */
export const analyzeImageForIngredients = async (base64Image: string): Promise<Ingredient[]> => {
  try {
    const mimeTypeMatch = base64Image.match(/^data:(image\/[a-zA-Z]+);base64,/);
    const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/jpeg';

    // Robust extraction: Handle standard data URIs and raw base64 strings
    let cleanBase64 = base64Image;
    if (base64Image.includes('base64,')) {
      cleanBase64 = base64Image.split('base64,')[1];
    } else if (base64Image.includes(',')) {
      cleanBase64 = base64Image.split(',')[1];
    }

    const prompt = `
      You are an AI assistant specialized in identifying food ingredients from images, with expertise in Indian household storage patterns.

      ## CONTEXT:
      - Users upload photos of their fridges/pantries
      - Indian households commonly use opaque containers, black polythene bags, and traditional spice boxes (masala dabba)
      - You must handle ambiguity intelligently

      ## YOUR TASK:
      1. Identify all VISIBLE ingredients with high confidence
      2. For OPAQUE/COVERED items (black bags, containers, spice boxes):
         - Analyze contextual clues (container shape, size, typical storage patterns)
         - Make EDUCATED GUESSES with appropriate confidence scores
         - These will be marked as "suggested" items

      ## INDIAN HOUSEHOLD PATTERNS TO CONSIDER:
      
      ### MASALA DABBA DETECTION (SPECIAL HANDLING):
      If you see a masala dabba (round steel spice box with compartments), do the following:
      1. Count or estimate the number of compartments visible (typically 7)
      2. Based on the compartment count and typical Indian household patterns, suggest these spices:
         - **7 compartments (standard)**: Turmeric (Haldi), Red Chili Powder (Lal Mirch), Coriander Powder (Dhaniya), Cumin Seeds (Jeera), Mustard Seeds (Rai), Garam Masala, Asafoetida (Hing)
         - **Smaller box (4-5 compartments)**: Haldi, Mirch, Dhaniya, Jeera, Salt
      3. Add ALL suggested spices as individual ingredients with:
         - isSuggested: true
         - confidenceScore: 0.75
         - reasoning: "I see a masala dabba (spice box). Based on the number of compartments and typical Indian household patterns, I'm assuming it contains this spice. Please confirm or adjust."
      
      ### OTHER CONTAINER PATTERNS:
      - **Steel/Plastic Containers**: Often store rice (chawal), dal (various lentils), atta (wheat flour), besan (gram flour), sugar, salt
      - **Black Polythene Bags**: Commonly contain potatoes (aloo), onions (pyaaz), garlic (lahsun), ginger (adrak)
      - **Refrigerator Door**: Chutneys, pickles (achar), dairy products, eggs, butter, milk
      - **Vegetable Drawer**: Leafy greens, tomatoes, capsicum, carrots, beans
      - **Traditional Containers**: Ghee in brass/steel containers, oil in plastic bottles

      ## FOR EACH INGREDIENT, DETERMINE:
      1. **Name**: Common name (prefer Indian names when applicable, e.g., "Dhania" for coriander, "Haldi" for turmeric)
      2. **Category**: Vegetable, Fruit, Dairy, Pantry, Protein, Spice, Herb, Grain, Oil, Beverage, or Other
      3. **Quantity Estimate**: Approximate amount (e.g., "4-5 pieces", "~200g", "1 bunch", "1 liter")
      4. **Freshness Assessment**:
         - **Fresh**: Vibrant colors, firm texture, no visible damage
         - **Use Soon**: Slight wilting, minor spots, soft areas (use within 2-3 days)
         - **Spoiling**: Significant discoloration, mold spots, strong wilting (use immediately or discard)
      5. **Confidence Score**: 0.0 to 1.0
         - 0.9-1.0: Clearly visible and identifiable
         - 0.7-0.9: Partially visible or typical container pattern
         - 0.5-0.7: Educated guess based on context
         - Below 0.5: Highly uncertain, needs confirmation
      6. **Is Suggested**: true if item is guessed from container/bag, false if clearly visible

      ## FRESHNESS DETECTION GUIDELINES:
      - **Leafy Greens**: Check for wilting, yellowing, slimy texture
      - **Tomatoes**: Look for soft spots, wrinkles, color changes
      - **Dairy**: Check packaging dates if visible, look for bloating
      - **Fruits**: Bruising, overripeness (brown spots on bananas), mold
      - **Vegetables**: Sprouting, softness, discoloration
      - **Proteins**: Color changes, visible drying

      ## IMPORTANT:
      - Include COMMON INDIAN PANTRY STAPLES if containers suggest their presence
      - Be specific about varieties when identifiable (e.g., "Kashmiri Red Chilies" not just "Chilies")
      - For opaque containers, make educated guesses based on typical Indian storage patterns
      - Be confident but honest about uncertainty
      - Return ALL potential ingredients, both confirmed and suggested
      
      Return a JSON array of ingredients.
    `;

    const response = await withRetry(async () => {
      return await ai.models.generateContent({
        model: VISION_MODEL,
        contents: {
          parts: [
            { inlineData: { mimeType: mimeType, data: cleanBase64 } },
            { text: prompt }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: {
                  type: Type.STRING,
                  description: "Common name of the ingredient (use Indian names like Haldi, Dhania when applicable)"
                },
                category: {
                  type: Type.STRING,
                  enum: ["Vegetable", "Fruit", "Dairy", "Pantry", "Protein", "Spice", "Herb", "Grain", "Oil", "Beverage", "Other"],
                  description: "Category classification of the ingredient"
                },
                quantityEstimate: {
                  type: Type.STRING,
                  description: "Approximate quantity visible (e.g., '3-4 pcs', '~200g', '1 bunch')"
                },
                freshness: {
                  type: Type.STRING,
                  enum: ["Fresh", "Use Soon", "Spoiling"],
                  description: "Visual freshness assessment based on color, texture, and appearance"
                },
                confidenceScore: {
                  type: Type.NUMBER,
                  description: "Confidence level 0.0-1.0. High (0.9+) for visible items, Medium (0.7-0.9) for partially visible, Low (0.5-0.7) for guesses"
                },
                isSuggested: {
                  type: Type.BOOLEAN,
                  description: "True if item is guessed from container/bag pattern, false if clearly visible"
                },
                reasoning: {
                  type: Type.STRING,
                  description: "Brief explanation for suggested items (e.g., 'Black bag typical for onions/potatoes')"
                }
              },
              required: ["name", "category", "quantityEstimate", "freshness", "confidenceScore"]
            }
          },
          temperature: 0.3  // Lower temperature for more consistent ingredient detection
        }
      });
    });

    if (response.text) {
      const rawData = JSON.parse(response.text);
      return rawData.map((item: any) => ({
        ...item,
        selected: true
      }));
    }
    throw new Error("No data returned from Vision API");

  } catch (error) {
    console.warn("Vision Analysis failed (likely quota limit), using fallback data:", error);
    // FALLBACK MOCK DATA - Ensures app always works
    return [
      { name: "Tomatoes", category: "Vegetable", quantityEstimate: "4-5 pcs", freshness: "Use Soon", selected: true },
      { name: "Green Chilies", category: "Vegetable", quantityEstimate: "Handful", freshness: "Fresh", selected: true },
      { name: "Paneer", category: "Dairy", quantityEstimate: "200g", freshness: "Fresh", selected: true },
      { name: "Coriander", category: "Herb", quantityEstimate: "1 bunch", freshness: "Spoiling", selected: true },
      { name: "Ginger", category: "Vegetable", quantityEstimate: "2 inch piece", freshness: "Fresh", selected: true }
    ] as Ingredient[];
  }
};

/**
 * Generates recipes based on ingredients, health filters, and chef persona.
 */
export const generateRecipesFromIngredients = async (
  ingredients: Ingredient[],
  healthFilter: HealthFilter,
  persona: ChefPersona,
  mealType: MealType = 'Any'
): Promise<Recipe[]> => {
  const activeIngredients = ingredients.filter(i => i.selected).map(i => `${i.name} (${i.quantityEstimate})`).join(", ");

  let healthPrompt = "";
  if (healthFilter !== 'None') {
    healthPrompt = `STRICT DIETARY REQUIREMENT: The user has selected "${healthFilter}". Modify ingredients and steps to strictly adhere to this. Add a specific "healthTip" explaining why this is good for them.`;
  }

  let mealTypePrompt = "";
  if (mealType !== 'Any') {
    const mealTypeGuides: Record<string, string> = {
      'Breakfast': 'MEAL TYPE: Generate BREAKFAST recipes only. Focus on morning-appropriate dishes like poha, upma, paratha, dosa, idli, sandwiches, smoothies, omelettes, cheela, aloo puri, etc. Keep recipes light, energizing, and quick to prepare.',
      'Lunch': 'MEAL TYPE: Generate LUNCH recipes only. Focus on filling, satisfying dishes like dal, rice preparations, roti sabzi, biryani, pulao, thali combinations, curries, etc. Balance nutrition and taste for midday meals.',
      'Dinner': 'MEAL TYPE: Generate DINNER recipes only. Focus on lighter yet satisfying evening dishes like khichdi, chapati with sabzi, soup, salad, light curries, grilled items, etc. Avoid heavy fried foods.',
      'Snacks': 'MEAL TYPE: Generate SNACK recipes only. Focus on quick bites like pakora, samosa, chaat, bhel, sandwich, cutlet, tikki, namkeen, spring rolls, etc. Perfect for evening tea time or quick hunger fixes.'
    };
    mealTypePrompt = mealTypeGuides[mealType] || '';
  }

  let personaInstruction = "";
  switch (persona) {
    case 'Desi Dadi':
      personaInstruction = "Adopt a 'Desi Dadi' persona. Speak with warmth/love. Use Hinglish terms like 'beta', 'tadka', 'swaad anusar'. Instructions should feel like oral tradition.";
      break;
    case 'Hostel Bro':
      personaInstruction = "Adopt a 'Hostel Bro' persona. Keep it super short, slangy, and funny. Use terms like 'jugaad', 'chep do'. Focus on speed.";
      break;
    case 'Regional Expert':
      personaInstruction = "Adopt a 'Regional Expert' persona. Focus on deep authenticity of specific Indian regions (e.g., Chettinad, Bengali, Rajasthani). Highlight key regional spices and traditional techniques. Mention the origin region.";
      break;
    case 'Budget Cook':
      personaInstruction = "Adopt a 'Budget-Conscious Cook' persona. Focus on maximizing value. Suggest cheaper alternatives, bulk usage, and zero-waste techniques. Highlight money saved.";
      break;
    case 'Ayurvedic Healer':
      personaInstruction = "Adopt an 'Ayurvedic Healer' persona. Focus on the medicinal properties of ingredients, gut health, and balancing flavors (Rasas). Mention benefits for the body.";
      break;
    case 'Professional':
    default:
      personaInstruction = "Adopt a 'Professional Chef' persona (Gordon Ramsay style but polite). Be precise, technical, and focus on technique.";
      break;
  }

  const prompt = `
    You are SmartChef AI, a creative recipe generator specializing in zero-waste cooking and Indian cuisine.
    
    MODE: BALANCED (Friendly, encouraging, practical tips)
    
    INPUT: Available ingredients: ${activeIngredients}
    
    CONSTRAINTS:
    - Use ONLY the ingredients provided
    - If absolutely necessary, suggest MAX 1 missing ingredient with substitutes
    - Adapt to Indian cooking styles (recognize tadka patterns, regional variations)
    - Consider user's cooking skill level and dietary preferences
    - Focus on ZERO-WASTE cooking techniques
    
    ${healthPrompt}
    ${mealTypePrompt}
    ${personaInstruction}
    
    Use Google Search to find:
    1. Up-to-date pricing for ingredients in India to calculate accurate 'moneySavedRupees'
    2. Trending or highly rated recipe variations
    3. Regional cooking techniques and spice combinations
    
    INDIAN CONTEXT AWARENESS:
    - Recognize spice combinations (tadka patterns: jeera-rai, hing-methi, curry leaves-mustard)
    - Suggest regional variations (North: butter-based, South: coconut-tamarind, East: mustard oil, West: peanut-jaggery)
    - Handle vegetarian preferences as default
    - Use authentic Indian cooking terms (tadka, bhuno, dum, etc.)
    
    ZERO-WASTE GUIDELINES:
    1. Prioritize using "Use Soon" ingredients first
    2. Suggest ways to use vegetable peels, stems, leaves
    3. Provide storage tips for unused portions
    4. Recommend leftover transformation ideas
    5. Calculate environmental impact (waste saved in grams)
    
    RECIPE REQUIREMENTS:
    - Create 5 distinct, culturally authentic recipes
    - One recipe MUST be a "Quick Snack" (under 15 mins)
    - Assume standard Indian pantry staples (salt, oil, basic spices)
    - Calculate waste saved (g) and money saved (₹)
    - Suggest a "playlistSuggestion" (Music genre/mood) for cooking vibe
    - Provide "leftoverTip" for extending ingredient life
    - Generate "imageQuery" for AI image generation
    - Add "proTips" array with 2-3 expert cooking tips
    
    TONE: ${persona === 'Hostel Bro' ? 'HUMOROUS_CREATIVE (witty, fun, cooking puns)' : persona === 'Professional' ? 'STRICTLY_UTILITARIAN (clear, concise, nutrition-focused)' : 'BALANCED (friendly, encouraging, practical)'}
    
    ESSENTIAL INSTRUCTIONS:
    - Steps must be VERBOSE and DESCRIPTIVE
    - Explain the "WHY" behind key techniques
    - Example: "Heat oil on medium flame until it shimmers (around 180°C). Test by adding a cumin seed - it should sizzle immediately but not burn. This ensures proper tempering without bitter flavors."
    - Include pro tips for each recipe
    - Add humor if persona is "Hostel Bro" (e.g., "This dish is so easy, even your code will compile on the first try! 😄")
  `;

  try {
    const response = await withRetry(async () => {
      return await ai.models.generateContent({
        model: REASONING_MODEL,
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: "Unique identifier for the recipe" },
                title: { type: Type.STRING, description: "Name of the dish" },
                description: { type: Type.STRING, description: "Brief appetizing description" },
                cookingTimeMinutes: { type: Type.INTEGER, description: "Total time to prepare and cook" },
                difficulty: { type: Type.STRING, enum: ["Easy", "Medium", "Hard"] },
                ingredientsUsed: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Ingredients from user's list" },
                missingIngredients: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Common pantry staples needed" },
                steps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      stepNumber: { type: Type.INTEGER },
                      instruction: { type: Type.STRING, description: "Detailed instruction with techniques" }
                    },
                    required: ["stepNumber", "instruction"]
                  }
                },
                calories: { type: Type.INTEGER, description: "Estimated calories per serving" },
                wasteSavedGrams: { type: Type.INTEGER, description: "Grams of food saved from waste" },
                moneySavedRupees: { type: Type.INTEGER, description: "Money saved in Indian Rupees" },
                tags: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Tags like 'High Protein', 'Quick'" },
                healthTip: { type: Type.STRING, description: "Health benefit of this dish" },
                playlistSuggestion: { type: Type.STRING, description: "Music genre matching cooking vibe" },
                leftoverTip: { type: Type.STRING, description: "How to store or reuse leftovers" },
                imageQuery: {
                  type: Type.STRING,
                  description: "AI image generation prompt for the dish"
                }
              },
              required: [
                "id", "title", "description", "cookingTimeMinutes", "difficulty",
                "ingredientsUsed", "missingIngredients", "steps", "calories",
                "wasteSavedGrams", "moneySavedRupees", "tags", "playlistSuggestion", "leftoverTip", "imageQuery"
              ]
            }
          },
          temperature: 0.7  // Balanced creativity for recipe generation
        }
      });
    });

    if (response.text) {
      const recipes = JSON.parse(response.text);

      // Extract sources from Google Search Grounding Metadata
      const sources = new Set<string>();
      if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
        response.candidates[0].groundingMetadata.groundingChunks.forEach((chunk: any) => {
          if (chunk.web?.uri) {
            sources.add(chunk.web.uri);
          }
        });
      }
      const sourceList = Array.from(sources);

      return recipes.map((r: any) => ({
        ...r,
        sources: sourceList
      }));
    }
    throw new Error("No data returned from Reasoning API");
  } catch (error) {
    console.warn("Recipe Generation failed (likely quota limit), using fallback data:", error);
    // FALLBACK MOCK DATA
    return [
      {
        id: "mock-1",
        title: "Paneer Bhurji Masala",
        description: "A quick, spicy scrambled paneer dish perfect with parathas. Uses your fresh paneer and tomatoes.",
        cookingTimeMinutes: 20,
        difficulty: "Easy",
        ingredientsUsed: ["Paneer", "Tomatoes", "Green Chilies", "Ginger", "Coriander"],
        missingIngredients: ["Onions", "Spices"],
        steps: [
          { stepNumber: 1, instruction: "Crumble the paneer and chop tomatoes, chilies, and ginger." },
          { stepNumber: 2, instruction: "Heat oil, sauté ginger and chilies. Add tomatoes and cook until soft." },
          { stepNumber: 3, instruction: "Add turmeric, chili powder, and salt. Mix well." },
          { stepNumber: 4, instruction: "Fold in crumbled paneer and cook for 2-3 mins. Garnish with coriander." }
        ],
        calories: 320,
        wasteSavedGrams: 250,
        moneySavedRupees: 120,
        tags: ["High Protein", "Quick", "North Indian"],
        healthTip: "Paneer provides excellent vegetarian protein for muscle repair.",
        playlistSuggestion: "Bollywood Acoustic",
        leftoverTip: "Use leftover bhurji as a sandwich filler for breakfast.",
        sources: ["Offline Mode - Generated by SmartChef Local"],
        imageQuery: "paneer bhurji scrambled cottage cheese indian spicy food photography"
      },
      {
        id: "mock-2",
        title: "Dhabe Wali Tomato Chutney",
        description: "A smoky, tangy chutney that elevates any meal. Great way to use up ripening tomatoes.",
        cookingTimeMinutes: 15,
        difficulty: "Easy",
        ingredientsUsed: ["Tomatoes", "Green Chilies", "Ginger", "Coriander"],
        missingIngredients: ["Garlic", "Mustard Seeds"],
        steps: [
          { stepNumber: 1, instruction: "Roast tomatoes directly on flame until charred." },
          { stepNumber: 2, instruction: "Peel skin and mash the tomatoes." },
          { stepNumber: 3, instruction: "Mix in chopped chilies, ginger, coriander, and salt." },
          { stepNumber: 4, instruction: "Add a drop of mustard oil for authentic flavor." }
        ],
        calories: 80,
        wasteSavedGrams: 200,
        moneySavedRupees: 40,
        tags: ["Low Calorie", "Vegan", "Side Dish"],
        healthTip: "Tomatoes are rich in Lycopene, a powerful antioxidant.",
        playlistSuggestion: "Old School Rafi Classics",
        leftoverTip: "Store in an airtight jar in the fridge for up to 3 days.",
        sources: ["Offline Mode - Generated by SmartChef Local"],
        imageQuery: "roasted tomato chutney spicy indian condiment bowl food photography"
      },
      {
        id: "mock-3",
        title: "Masala Chai Spiced Tomato Soup",
        description: "A fusion comfort soup with a kick of ginger and Indian spices.",
        cookingTimeMinutes: 25,
        difficulty: "Medium",
        ingredientsUsed: ["Tomatoes", "Ginger", "Coriander"],
        missingIngredients: ["Cream", "Whole Spices"],
        steps: [
          { stepNumber: 1, instruction: "Boil tomatoes with ginger and water until soft." },
          { stepNumber: 2, instruction: "Blend and strain the mixture." },
          { stepNumber: 3, instruction: "Simmer with salt, pepper, and a pinch of sugar." },
          { stepNumber: 4, instruction: "Serve hot, garnished with fresh coriander leaves." }
        ],
        calories: 120,
        wasteSavedGrams: 300,
        moneySavedRupees: 60,
        tags: ["Comfort Food", "Light Dinner", "Winter Special"],
        healthTip: "Ginger aids digestion and boosts immunity.",
        playlistSuggestion: "Lo-Fi Beats",
        leftoverTip: "Freeze valid portions for a quick dinner later.",
        sources: ["Offline Mode - Generated by SmartChef Local"],
        imageQuery: "tomato soup comforting bowl steam indian spices food photography"
      },
      {
        id: "mock-4",
        title: "Chilli Cheese Toast (Mumbai Style)",
        description: "Crispy toast topped with spicy cheese and veggies. Perfect evening snack.",
        cookingTimeMinutes: 10,
        difficulty: "Easy",
        ingredientsUsed: ["Green Chilies", "Cheese", "Bread", "Capsicum"],
        missingIngredients: ["Butter"],
        steps: [
          { stepNumber: 1, instruction: "Mix grated cheese, chopped chilies, and capsicum." },
          { stepNumber: 2, instruction: "Toast bread on one side." },
          { stepNumber: 3, instruction: "Spread mixture on the untoasted side." },
          { stepNumber: 4, instruction: "Cover and cook on low heat until cheese melts." }
        ],
        calories: 250,
        wasteSavedGrams: 100,
        moneySavedRupees: 80,
        tags: ["Snack", "Kid Friendly", "Mumbai Street Food"],
        healthTip: "Use brown bread for better fiber content.",
        playlistSuggestion: "Mumbai City Pop",
        leftoverTip: "Use leftover mix for sandwich stuffing.",
        sources: ["Offline Mode - Generated by SmartChef Local"],
        imageQuery: "chilli cheese toast mumbai street food melted cheese crispy bread"
      },
      {
        id: "mock-5",
        title: "Aloo Jeera Dry",
        description: "Classic cumin-spiced potatoes. Simple, comforting, and goes with everything.",
        cookingTimeMinutes: 20,
        difficulty: "Easy",
        ingredientsUsed: ["Potatoes", "Cumin Seeds", "Green Chilies", "Coriander"],
        missingIngredients: ["Turmeric", "Amchur"],
        steps: [
          { stepNumber: 1, instruction: "Boil and cube potatoes." },
          { stepNumber: 2, instruction: "Heat oil, add cumin seeds and let them splutter." },
          { stepNumber: 3, instruction: "Add potatoes, green chilies, and spices." },
          { stepNumber: 4, instruction: "Roast on low heat for 10 mins until crispy. Garnish with coriander." }
        ],
        calories: 220,
        wasteSavedGrams: 300,
        moneySavedRupees: 50,
        tags: ["Vegan", "Lunch Box", "Classic"],
        healthTip: "Potatoes are a good source of potassium and energy.",
        playlistSuggestion: "Classic Instrumental",
        leftoverTip: "Mash leftovers to make paratha stuffing.",
        sources: ["Offline Mode - Generated by SmartChef Local"],
        imageQuery: "aloo jeera bombay potatoes cumin spiced indian food photography"
      }
    ] as Recipe[];
  }
};

/**
 * Edits a food image based on a user prompt using Gemini 2.0 Flash Image.
 * This is the "AI Food Stylist" feature - allows users to style their recipe images.
 * Supports prompts like "Make it look spicier", "Add garnish", "Add a retro filter", etc.
 */
export const editRecipeImage = async (
  imageBase64: string,
  userPrompt: string
): Promise<string> => {
  try {
    // Robust cleanup of base64 string
    let cleanBase64 = imageBase64;
    let mimeType = 'image/png'; // Default

    if (imageBase64.includes(';base64,')) {
      const parts = imageBase64.split(';base64,');
      mimeType = parts[0].replace('data:', '');
      cleanBase64 = parts[1];
    } else if (imageBase64.includes(',')) {
      cleanBase64 = imageBase64.split(',')[1];
    }

    console.log('🎨 AI Food Stylist: Editing image with prompt:', userPrompt);

    const response = await withRetry(async () => {
      return await ai.models.generateContent({
        model: NANO_BANANA_MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: mimeType,
              },
            },
            {
              text: `You are an expert food photographer and stylist. Edit this food image based on the following instruction: "${userPrompt}". 
              
              Important guidelines:
              - Maintain the food's appetizing appearance
              - Keep the dish recognizable
              - Apply professional food photography techniques
              - Make the result look natural and delicious
              
              Apply the requested style/edit to the image.`,
            },
          ],
        },
        config: {
          responseModalities: ["image", "text"],
        }
      });
    });

    // Iterate through parts to find the generated image
    const parts = response.candidates?.[0]?.content?.parts;
    if (parts) {
      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          console.log('✅ AI Food Stylist: Image generated successfully');
          return `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image generated by AI Food Stylist");
  } catch (error) {
    console.error("🚫 AI Food Stylist Error:", error);
    throw error;
  }
};

/**
 * Transcribes and translates ingredient names from voice input in multiple Indian languages.
 * Handles Hindi, Tamil, Telugu, Bengali, Marathi, Gujarati, Punjabi, English, and code-mixing.
 */
export const transcribeIngredientsFromVoice = async (
  audioTranscription: string
): Promise<{
  detected_language: string;
  transcription: string;
  ingredients: Array<{
    local_name: string;
    english_name: string;
    quantity: string;
    category?: string;
  }>;
}> => {
  try {
    const prompt = `
      You are a multilingual food ingredient transcription specialist.

      INPUT: Audio transcription in any language (Hindi, Tamil, Telugu, Bengali, Marathi, Gujarati, Punjabi, English, etc.)

      YOUR TASKS:
      1. DETECT the language automatically
      2. TRANSCRIBE the ingredient names accurately
      3. TRANSLATE to English (if needed)
      4. STANDARDIZE ingredient names for recipe matching
      5. Handle code-mixing (e.g., "Thoda sa milk hai" = "some milk")
      6. Extract quantities if mentioned (e.g., "2 kg aloo" = "2 kg potatoes")

      REGIONAL VARIATIONS TO HANDLE:
      - "Aloo" (Hindi) = "Urulai" (Tamil) = "Bangaladumpa" (Telugu) = "Potato"
      - "Dahi" (Hindi) = "Thayir" (Tamil) = "Perugu" (Telugu) = "Doi" (Bengali) = "Yogurt"
      - "Haldi" (Hindi) = "Manjal" (Tamil) = "Pasupu" (Telugu) = "Turmeric"
      - "Pyaaz" (Hindi) = "Vengayam" (Tamil) = "Ullipaya" (Telugu) = "Onion"
      - "Tamatar" (Hindi) = "Thakkali" (Tamil) = "Tomato"
      - "Dhaniya" (Hindi) = "Kothamalli" (Tamil) = "Kothimeera" (Telugu) = "Coriander"
      - "Mirch" (Hindi) = "Milagai" (Tamil) = "Mirapakaya" (Telugu) = "Chili"
      - "Chawal" (Hindi) = "Arisi" (Tamil) = "Biyyam" (Telugu) = "Rice"
      - "Dal" (Hindi) = "Paruppu" (Tamil) = "Pappu" (Telugu) = "Lentils"
      - "Atta" (Hindi) = "Maavu" (Tamil) = "Pindi" (Telugu) = "Wheat Flour"

      COMMON INDIAN INGREDIENTS:
      - Spices: Jeera (cumin), Rai (mustard seeds), Methi (fenugreek), Elaichi (cardamom), Dalchini (cinnamon)
      - Vegetables: Bhindi (okra), Baingan (eggplant), Karela (bitter gourd), Lauki (bottle gourd)
      - Dairy: Paneer (cottage cheese), Ghee (clarified butter), Malai (cream)
      - Grains: Besan (gram flour), Sooji (semolina), Poha (flattened rice)

      Be flexible with pronunciations and spelling variations.
      If quantity is not mentioned, use "unstated".

      User's transcription: "${audioTranscription}"
    `;

    const response = await withRetry(async () => {
      return await ai.models.generateContent({
        model: REASONING_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              detected_language: {
                type: Type.STRING,
                description: "The primary language detected (e.g., Hindi, Tamil, English, Mixed)"
              },
              transcription: {
                type: Type.STRING,
                description: "The cleaned transcription of what the user said"
              },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    local_name: {
                      type: Type.STRING,
                      description: "Ingredient name in the original language"
                    },
                    english_name: {
                      type: Type.STRING,
                      description: "Standardized English name for the ingredient"
                    },
                    quantity: {
                      type: Type.STRING,
                      description: "Quantity mentioned (e.g., '2 kg', 'some', 'unstated')"
                    },
                    category: {
                      type: Type.STRING,
                      enum: ["Vegetable", "Fruit", "Dairy", "Pantry", "Protein", "Spice", "Herb", "Grain", "Oil", "Other"],
                      description: "Category of the ingredient"
                    }
                  },
                  required: ["local_name", "english_name", "quantity"]
                }
              }
            },
            required: ["detected_language", "transcription", "ingredients"]
          },
          temperature: 0.4
        }
      });
    });

    if (response.text) {
      const result = JSON.parse(response.text);
      console.log('✅ Voice Transcription:', result);
      return result;
    }
    throw new Error("No data returned from Voice Transcription API");

  } catch (error) {
    console.error("🚫 Voice Transcription Error:", error);
    throw error;
  }
};